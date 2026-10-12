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

/** Uses in-memory responses only; no network requests or API keys. */
@RunWith(AndroidJUnit4::class)
class ScanResponseTest {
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
