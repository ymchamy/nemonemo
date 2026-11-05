package com.example.myapplication.data.remote

import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.IOException

@RunWith(AndroidJUnit4::class)
class ModelScanResponseTest {
    private val id = "c5da2b73-a253-4c4c-92b6-5d16b8a22063"
    private val url = "https://example.com/"

    @Test fun pendingStatesDoNotProduceAVerdict() {
        for (state in listOf("queued", "pending", "started", "retry")) {
            assertNull(parse("""{"scan_id":"$id","status":"$state"}"""))
        }
    }

    @Test fun modelResultsUseTheStoredThresholdIncludingEquality() {
        for (score in listOf(0.4, 0.79999, 0.8, 0.95)) {
            val result = parse(done("""{"status":"ok","score":$score,"threshold":0.8,"phishing":${score >= 0.8}}"""))!!
            assertEquals(url, result.url)
            assertTrue(result.message.contains(if (score >= 0.8) "피싱 의심" else "미탐지"))
        }
    }

    @Test fun unavailableMalformedOrMismatchedModelsNeverBecomeBenign() {
        val models = listOf(
            """{"status":"model_missing","score":null}""",
            """{"status":"error:ValueError","score":null}""",
            """{"status":"ok","score":0.9,"threshold":0.8,"phishing":false}""",
            """{"status":"ok","score":1.1,"threshold":0.8,"phishing":true}""",
            """{"status":"ok","score":"0.1","threshold":0.8,"phishing":false}""",
            """{"status":"ok","score":0.1,"phishing":false}""",
        )
        for (model in models) assertRejected { parse(done(model)) }
        assertRejected { parse("""{"status":"done","scan_id":"different"}""") }
        assertRejected { parse(done("{}", "https://different.example/")) }
    }

    @Test fun ticketMustReferToTheSubmittedUrlAndAValidId() {
        val text = """{"status":"queued","scan_id":"$id","url":"$url"}"""
        assertEquals(id, parseModelScanTicket(text, 202, "application/json", url))
        assertRejected { parseModelScanTicket(text, 202, "application/json", "https://other.example/") }
        assertRejected { parseModelScanTicket(text.replace(id, "../health"), 202, "application/json", url) }
    }

    private fun done(model: String, resultUrl: String = url) =
        """{"scan_id":"$id","status":"done","result":{"url":"$resultUrl","url_model":$model}}"""

    private fun parse(text: String) = parseModelScanResult(text, 200, "application/json", id, url)

    private fun assertRejected(block: () -> Unit) {
        try { block() } catch (expected: IOException) { return }
        fail("Expected an unconfirmed result, never a benign verdict")
    }
}
