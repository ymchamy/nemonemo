package com.example.myapplication.data.remote

import androidx.test.ext.junit.runners.AndroidJUnit4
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
    @Test
    fun modelScoreAndBothVerdictsAppearInTheDisplayMessage() {
        for ((score, phishing, label) in listOf(
            Triple(0.5587, true, "피싱 의심"),
            Triple(0.4389, false, "피싱 미탐지"),
        )) {
            val result = modelResult(JSONObject()
                .put("status", "ok").put("score", score)
                .put("phishing", phishing).put("threshold", 0.5))
            assertEquals(UrlModelResult.Detection(score, phishing, 0.5), result)
            val display = formatUrlModelResult(result)
            assertTrue(display.contains(label))
            assertTrue(display.contains("판정 기준: 50%"))
            assertTrue(display.contains(if (phishing) "55.87%" else "43.89%"))
        }
    }

    @Test
    fun missingFailedAndInvalidModelResultsNeverDisplayAsBenign() {
        val samples = listOf(
            null,
            JSONObject().put("status", "model_missing"),
            JSONObject().put("status", "unavailable"),
            JSONObject().put("status", "error:ValueError"),
            JSONObject().put("status", "ok").put("score", 1.1).put("phishing", false).put("threshold", 0.5),
            JSONObject().put("status", "ok").put("score", "0.2").put("phishing", false).put("threshold", 0.5),
            JSONObject().put("status", "ok").put("score", 0.2).put("phishing", "false").put("threshold", 0.5),
            JSONObject().put("status", "ok").put("score", 0.2).put("phishing", false).put("threshold", 0.8),
        )
        for (model in samples) {
            val result = modelResult(model)
            assertEquals(UrlModelResult.Unavailable, result)
            val display = formatUrlModelResult(result)
            assertTrue(display.contains("확인 불가"))
            assertFalse(display.contains("피싱 미탐지"))
        }
    }

    @Test
    fun roundedScoreDoesNotOverrideServerVerdict() {
        val result = modelResult(JSONObject()
            .put("status", "ok").put("score", 0.5)
            .put("phishing", false).put("threshold", 0.5))
        assertTrue(formatUrlModelResult(result).contains("피싱 미탐지"))
    }

    private val scanId = "a8437ceb-bd5b-4bf5-a5c8-1008bfcfd7dc"
    private val url = "https://example.com/"

    private fun modelResult(model: JSONObject?): UrlModelResult {
        val result = JSONObject().put("url", url)
        if (model != null) result.put("url_model", model)
        val response = JSONObject().put("status", "done").put("scan_id", scanId).put("result", result)
        return (parseModelScanState(BackendResponse(response.toString(), 200, "application/json"), scanId, url)
            as ModelScanState.Complete).result
    }

    @Test
    fun additionalScanSubmitsOnceAndPollsUntilDone() = runBlocking {
        val calls = mutableListOf<String>()
        var pauses = 0
        val replies = ArrayDeque(listOf(
            BackendResponse("""{"status":"queued","scan_id":"$scanId","url":"$url"}""", 202, "application/json"),
            BackendResponse("""{"status":"pending","scan_id":"$scanId"}""", 200, "application/json"),
            BackendResponse("""{"status":"started","scan_id":"$scanId"}""", 200, "application/json"),
            BackendResponse("""{"status":"done","scan_id":"$scanId","result":{"url":"$url","url_model":{"status":"ok","score":0.5587,"phishing":true,"threshold":0.5}}}""", 200, "application/json"),
        ))
        val result = awaitUrlModelScan(url, request = { method, path, bodyUrl ->
            calls += "$method $path"
            assertEquals(if (method == "POST") url else null, bodyUrl)
            replies.removeFirst()
        }, pause = { pauses++ })
        assertEquals(UrlModelResult.Detection(0.5587, true, 0.5), result)
        assertEquals(listOf("POST /api/scan/url-model") + List(3) { "GET /api/scan/$scanId" }, calls)
        assertEquals(2, pauses)
    }

    @Test
    fun cancellingPollingDoesNotResubmitOrHideCancellation() = runBlocking {
        var calls = 0
        try {
            awaitUrlModelScan(url, request = { method, _, _ ->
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
                parseModelSubmission(BackendResponse(body, 202, "application/json"), url)
                throw AssertionError("Expected invalid submission")
            } catch (expected: IOException) { /* expected */ }
        }
        val badResults = listOf(
            BackendResponse("""{"status":"done","scan_id":"wrong","result":{"url":"$url"}}""", 200, "application/json"),
            BackendResponse("""{"status":"done","scan_id":"$scanId","result":{"url":"https://different.example/"}}""", 200, "application/json"),
            BackendResponse("""{"status":"failed","message":"추가 검사 실패"}""", 500, "application/json"),
        )
        for (response in badResults) {
            try {
                parseModelScanState(response, scanId, url)
                throw AssertionError("Expected invalid result")
            } catch (expected: IOException) { /* expected */ }
        }
    }

    @Test
    fun allProvidersFailedStillReturnsFirstStageResultForAdditionalScan() {
        val result = parseScanResponse(
            """{"status":"ERROR","url":"$url","message":"외부 API 확인 불가"}""",
            502, "application/json",
        )
        assertEquals(url, result.url)
        assertEquals("외부 API 확인 불가", result.message)
    }

    @Test
    fun completedAndPartialResponsesKeepTheirResults() {
        for (status in listOf("COMPLETED", "PARTIAL")) {
            val result = parseScanResponse(
                """{"status":"$status","url":"https://example.com/","message":"검사 결과\n위험 점수: 0"}""",
                200,
                "application/json; charset=UTF-8",
            )

            assertEquals("https://example.com/", result.url)
            assertEquals("검사 결과\n위험 점수: 0", result.message)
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

        val invalidStatus = failure(
            """{"status":"RECEIVED","url":"https://example.com/","message":"수신"}""",
        )
        assertEquals("알 수 없는 검사 상태를 받았습니다.", invalidStatus.message)
    }

    @Test
    fun requiredFieldsRejectMissingBlankAndNonStringValues() {
        val invalidValues = listOf(
            null,
            JSONObject.NULL,
            "",
            "   ",
            123,
            true,
            JSONArray(),
            JSONObject(),
        )
        for (field in listOf("url", "message")) {
            for (value in invalidValues) {
                val body = JSONObject()
                    .put("status", "COMPLETED")
                    .put("url", "https://example.com/")
                    .put("message", "검사 완료")
                if (value == null) body.remove(field) else body.put(field, value)

                assertEquals(
                    "검사 결과에 필요한 정보가 없습니다.",
                    failure(body.toString()).message,
                )
            }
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
