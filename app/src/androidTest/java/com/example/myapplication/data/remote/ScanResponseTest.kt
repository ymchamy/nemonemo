package com.example.myapplication.data.remote

import androidx.test.ext.junit.runners.AndroidJUnit4
import com.example.myapplication.ui.scan.CheckDetail
import com.example.myapplication.ui.scan.CheckItem
import com.example.myapplication.ui.scan.CheckStatus
import com.example.myapplication.ui.scan.PageInfo
import com.example.myapplication.ui.scan.combineVerdict
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.IOException
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.CancellationException

/** Uses in-memory responses only; no network requests or API keys. */
@RunWith(AndroidJUnit4::class)
class ScanResponseTest {
    private val scanId = "a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc"
    private val url = "https://example.com/"

    private fun assessmentJson(verdict: String = "CLEAN", status: String = "CLEAN") = JSONObject()
        .put("verdict", verdict)
        .put("detected_count", if (status == "DETECTED") 1 else 0)
        .put("clean_count", if (status == "CLEAN") 1 else 0)
        .put("failed_count", if (status == "FAILED") 1 else 0)
        .put("checks", JSONArray().put(JSONObject()
            .put("key", "webrisk").put("label", "Google Web Risk")
            .put("status", status).put("summary", "위협 목록에서 미탐지")
            .put("details", JSONArray().put(JSONObject().put("label", "결과").put("value", "어느 목록에도 없음")))))

    private fun scanBody(status: String = "COMPLETED", assessment: JSONObject? = assessmentJson()) =
        JSONObject().put("status", status).put("url", url).put("message", "외부 API 검사 완료").also {
            if (assessment != null) it.put("assessment", assessment)
        }

    // ---------- 판정 해석 ----------

    @Test
    fun assessmentIsParsedAsSentByServer() {
        val result = parseScanResponse(scanBody(assessment = assessmentJson("DETECTED", "DETECTED")).toString(), 200, "application/json")
        assertEquals(url, result.url)
        assertEquals(CheckStatus.DETECTED, result.assessment.verdict)
        assertEquals(
            CheckItem(
                id = "webrisk",
                name = "Google Web Risk",
                summary = "위협 목록에서 미탐지",
                status = CheckStatus.DETECTED,
                details = listOf(CheckDetail("결과", "어느 목록에도 없음")),
            ),
            result.assessment.items.single(),
        )
        assertNull(result.assessment.page)
    }

    @Test
    fun pageInfoIsParsedWhenPresent() {
        val json = assessmentJson().put("page", JSONObject()
            .put("visit", "페이지 방문 완료 (HTTP 200)").put("final_url", "https://m.example.com/"))
        assertEquals(
            PageInfo("페이지 방문 완료 (HTTP 200)", "https://m.example.com/"),
            requireAssessment(json).page,
        )
    }

    @Test
    fun missingAssessmentIsRejectedInsteadOfGuessed() {
        val error = failure(scanBody(assessment = null).toString())
        assertEquals("판정 결과 형식이 올바르지 않습니다.", error.message)
    }

    @Test
    fun unknownOrMissingStatusIsShownAsFailedNeverClean() {
        for (value in listOf("SAFE", "PHISHING", "", null)) {
            val json = assessmentJson()
            if (value == null) json.remove("verdict") else json.put("verdict", value)
            json.getJSONArray("checks").getJSONObject(0).put("status", value ?: JSONObject.NULL)
            val assessment = requireAssessment(json)
            assertEquals(CheckStatus.FAILED, assessment.verdict)
            assertEquals(CheckStatus.FAILED, assessment.items.single().status)
        }
    }

    @Test
    fun assessmentSurvivesSaveAndRestore() {
        val json = assessmentJson("DETECTED", "DETECTED").put("page", JSONObject()
            .put("visit", "페이지 방문 완료").put("final_url", "https://m.example.com/"))
        val original = requireAssessment(json)
        assertEquals(original, assessmentFromJson(original.toJson()))
        val withoutPage = requireAssessment(assessmentJson())
        assertEquals(withoutPage, assessmentFromJson(withoutPage.toJson()))
        assertNull(assessmentFromJson("not json"))
    }

    @Test
    fun combinedVerdictPrefersDetectedThenClean() {
        assertEquals(CheckStatus.DETECTED, combineVerdict(CheckStatus.CLEAN, CheckStatus.DETECTED))
        assertEquals(CheckStatus.DETECTED, combineVerdict(CheckStatus.DETECTED, CheckStatus.FAILED))
        assertEquals(CheckStatus.CLEAN, combineVerdict(CheckStatus.CLEAN, CheckStatus.FAILED))
        assertEquals(CheckStatus.CLEAN, combineVerdict(CheckStatus.CLEAN, null))
        assertEquals(CheckStatus.FAILED, combineVerdict(CheckStatus.FAILED, null))
        assertEquals(CheckStatus.FAILED, combineVerdict(null, null))
    }

    // ---------- 추가 검사 ----------

    @Test
    fun additionalScanSubmitsDeepScanOnceAndPollsUntilDone() = runBlocking {
        val calls = mutableListOf<String>()
        var pauses = 0
        val done = JSONObject()
            .put("status", "done").put("scan_id", scanId)
            .put("result", JSONObject().put("url", url))
            .put("assessment", assessmentJson("DETECTED", "DETECTED"))
        val replies = ArrayDeque(listOf(
            BackendResponse("""{"status":"queued","scan_id":"$scanId","url":"$url"}""", 202, "application/json"),
            BackendResponse("""{"status":"pending","scan_id":"$scanId"}""", 200, "application/json"),
            BackendResponse("""{"status":"started","scan_id":"$scanId"}""", 200, "application/json"),
            BackendResponse(done.toString(), 200, "application/json"),
        ))
        val result = awaitAdditionalScan(url, request = { method, path, bodyUrl ->
            calls += "$method $path"
            assertEquals(if (method == "POST") url else null, bodyUrl)
            replies.removeFirst()
        }, pause = { pauses++ })
        assertEquals(CheckStatus.DETECTED, result.verdict)
        assertEquals(listOf("POST /api/scan/deep") + List(3) { "GET /api/scan/$scanId" }, calls)
        assertEquals(2, pauses)
    }

    @Test
    fun cancellingPollingDoesNotResubmitOrHideCancellation() = runBlocking {
        var calls = 0
        try {
            awaitAdditionalScan(url, request = { method, _, _ ->
                calls++
                if (method == "POST") {
                    BackendResponse("""{"status":"queued","scan_id":"$scanId","url":"$url"}""", 202, "application/json")
                } else {
                    BackendResponse("""{"status":"pending","scan_id":"$scanId"}""", 200, "application/json")
                }
            }, pause = { throw CancellationException("cancelled") })
            throw AssertionError("Expected cancellation")
        } catch (expected: CancellationException) {
            assertEquals(2, calls)
        }
    }

    @Test
    fun unexpectedJobIdUrlAndFailureAreRejected() {
        val badSubmissions = listOf(
            """{"status":"queued","scan_id":"../health","url":"$url"}""",
            """{"status":"queued","scan_id":"$scanId","url":"https://different.example/"}""",
        )
        for (body in badSubmissions) {
            try {
                parseScanSubmission(BackendResponse(body, 202, "application/json"), url)
                throw AssertionError("Expected invalid submission")
            } catch (expected: IOException) { /* expected */ }
        }
        val badResults = listOf(
            BackendResponse("""{"status":"done","scan_id":"wrong","result":{"url":"$url"}}""", 200, "application/json"),
            BackendResponse("""{"status":"done","scan_id":"$scanId","result":{"url":"https://different.example/"}}""", 200, "application/json"),
            BackendResponse("""{"status":"done","scan_id":"$scanId","result":{"url":"$url"}}""", 200, "application/json"),
            BackendResponse("""{"status":"failed","message":"추가 검사 실패"}""", 500, "application/json"),
        )
        for (response in badResults) {
            try {
                parseAdditionalScanState(response, scanId, url)
                throw AssertionError("Expected invalid result")
            } catch (expected: IOException) { /* expected */ }
        }
    }

    // ---------- 1차 검사 응답 ----------

    @Test
    fun allProvidersFailedStillReturnsFirstStageResultForAdditionalScan() {
        val body = scanBody(status = "ERROR", assessment = assessmentJson("FAILED", "FAILED"))
        val result = parseScanResponse(body.toString(), 502, "application/json")
        assertEquals(url, result.url)
        assertEquals(CheckStatus.FAILED, result.assessment.verdict)
    }

    @Test
    fun completedAndPartialResponsesKeepTheirResults() {
        for (status in listOf("COMPLETED", "PARTIAL")) {
            val result = parseScanResponse(scanBody(status).toString(), 200, "application/json; charset=UTF-8")
            assertEquals(url, result.url)
            assertEquals(CheckStatus.CLEAN, result.assessment.verdict)
        }
    }

    @Test
    fun malformedResponsesExposeOnlyFixedDiagnosticMetadata() {
        val samples = listOf(
            "   " to "EMPTY",
            "<html>private-test-marker</html>" to "HTML",
            "[\"private-test-marker\"]" to "NOT_OBJECT",
            "{\"private-test-marker\":" to "INVALID_JSON",
        )

        for ((body, code) in samples) {
            val error = failure(body, contentType = "private-test-marker")
            val message = error.message.orEmpty()

            assertTrue(message.contains("JSON_$code"))
            assertTrue(message.contains("HTTP 200"))
            assertTrue(message.contains("형식 other"))
            assertTrue(message.contains("길이 ${body.length}"))
            assertFalse(message.contains("private-test-marker"))
            assertNull(error.cause)
        }
    }

    @Test
    fun nonFiniteNumbersInNestedResultsAreIdentifiedWithoutLeakingBody() {
        for (number in listOf("NaN", "Infinity", "-Infinity")) {
            val body = """{"results":{"private-test-marker":{"risk_score":$number}}}"""
            val error = failure(body)

            assertTrue(error.message.orEmpty().contains("JSON_NON_FINITE_NUMBER"))
            assertFalse(error.message.orEmpty().contains("private-test-marker"))
            assertNull(error.cause)
        }
    }

    @Test
    fun serverErrorAndInvalidContractNeverBecomeSuccessfulScans() {
        val serverError = failure(
            """{"status":"ERROR","message":"검사 결과 확인 불가"}""",
            statusCode = 502,
        )
        assertEquals("검사 결과 확인 불가", serverError.message)

        val invalidStatus = failure(scanBody(status = "RECEIVED").toString())
        assertEquals("알 수 없는 검사 상태를 받았습니다.", invalidStatus.message)
    }

    @Test
    fun requiredUrlRejectsMissingBlankAndNonStringValues() {
        val invalidValues = listOf(null, JSONObject.NULL, "", "   ", 123, true, JSONArray(), JSONObject())
        for (value in invalidValues) {
            val body = scanBody()
            if (value == null) body.remove("url") else body.put("url", value)
            assertEquals("검사 결과에 필요한 정보가 없습니다.", failure(body.toString()).message)
        }
    }

    @Test
    fun nonStringErrorMessagesUseHttpFallback() {
        for (value in listOf(JSONObject.NULL, 123, true, JSONArray(), JSONObject())) {
            val body = JSONObject().put("status", "ERROR").put("message", value)
            assertEquals(
                "서버 오류가 발생했습니다. HTTP 502",
                failure(body.toString(), statusCode = 502).message,
            )
        }
    }

    private fun failure(
        body: String,
        statusCode: Int = 200,
        contentType: String? = "application/json",
    ): IOException {
        try {
            parseScanResponse(body, statusCode, contentType)
        } catch (error: IOException) {
            return error
        }
        throw AssertionError("Expected the response to be rejected")
    }
}
