package com.example.myapplication.data.remote

import com.example.myapplication.ui.scan.Assessment
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL

/**
 * 새 화면용 서버 호출. 응답의 assessment만 꺼내서 AssessmentParser로 바꿉니다.
 * BackendApi.kt는 건드리지 않아도 됩니다 (더 이상 쓰지 않음).
 */
object ScanClient {
    // 에뮬레이터에서 개발 PC의 서버 주소입니다. 실제 폰으로 테스트하면 PC의 IP로 바꾸고
    // debug_network_security_config.xml에도 그 IP를 추가해야 합니다.
    var baseUrl: String = "http://10.0.2.2:5000"
    var apiKey: String = ""

    private const val POLL_INTERVAL_MS = 1_500L
    private const val POLL_TIMEOUT_MS = 200_000L   // deep_scan은 최대 180초

    // 클로킹은 Android 에뮬레이터 대기열(최대 30분) + 실행 시간까지 기다립니다. (서버 문서: 최대 46분)
    private const val CLOAKING_POLL_INTERVAL_MS = 5_000L
    private const val CLOAKING_POLL_TIMEOUT_MS = 46 * 60_000L

    data class FirstResult(val url: String, val assessment: Assessment)

    // POST /api/scan
    suspend fun firstScan(url: String): FirstResult {
        // 서버가 외부 API 3곳을 기다리므로 (API당 최대 90초) 넉넉히 기다립니다.
        val (code, json) = request("POST", "/api/scan", JSONObject().put("url", url), readTimeoutMs = 120_000)
        if (code == 401) throw IOException("서버 인증에 실패했습니다. API 키를 확인하세요.")
        val assessment = AssessmentParser.parse(json.optJSONObject("assessment"))
            ?: throw IOException(json.optString("message").ifBlank { "서버와 통신하지 못했습니다." })
        return FirstResult(url = json.optString("url").ifBlank { url }, assessment = assessment)
    }

    // POST /api/scan/deep → scan_id → GET /api/scan/<scan_id>를 결과가 나올 때까지 조회
    suspend fun deepScan(url: String): Assessment =
        submitAndPoll("/api/scan/deep", url, POLL_INTERVAL_MS, POLL_TIMEOUT_MS)

    // POST /api/scan/cloaking → 같은 방식으로 조회. 결과 assessment에는 "클로킹 검사" 항목 하나만 있습니다.
    suspend fun cloakingScan(url: String): Assessment =
        submitAndPoll("/api/scan/cloaking", url, CLOAKING_POLL_INTERVAL_MS, CLOAKING_POLL_TIMEOUT_MS)

    private suspend fun submitAndPoll(
        path: String,
        url: String,
        intervalMs: Long,
        timeoutMs: Long,
    ): Assessment {
        val (code, json) = request("POST", path, JSONObject().put("url", url))
        if (code == 401) throw IOException("서버 인증에 실패했습니다. API 키를 확인하세요.")
        val scanId = json.optString("scan_id")
        if (code != 202 || scanId.isBlank()) {
            throw IOException(json.optString("message").ifBlank { "추가 검사를 등록하지 못했습니다." })
        }

        val deadline = System.currentTimeMillis() + timeoutMs
        while (System.currentTimeMillis() < deadline) {
            delay(intervalMs)
            val (_, res) = request("GET", "/api/scan/$scanId", null)
            when (res.optString("status")) {
                "done" -> return AssessmentParser.parse(res.optJSONObject("assessment"))
                    ?: throw IOException("추가 검사 결과에 판정이 없습니다.")
                "failed", "ERROR" -> throw IOException(
                    res.optString("message").ifBlank { "추가 검사가 실패했습니다." }
                )
            }
        }
        throw SocketTimeoutException("추가 검사 시간이 초과되었습니다.")
    }

    private suspend fun request(
        method: String,
        path: String,
        body: JSONObject?,
        readTimeoutMs: Int = 30_000,
    ): Pair<Int, JSONObject> = withContext(Dispatchers.IO) {
        val conn = (URL(baseUrl.trimEnd('/') + path).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10_000
            readTimeout = readTimeoutMs
            setRequestProperty("Accept", "application/json")
            if (apiKey.isNotEmpty()) setRequestProperty("X-API-Key", apiKey)
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        try {
            if (body != null) {
                conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }.orEmpty()
            val json = try {
                JSONObject(text)
            } catch (e: JSONException) {
                throw IOException("서버 응답 형식이 올바르지 않습니다. (HTTP $code)")
            }
            code to json
        } finally {
            conn.disconnect()
        }
    }
}