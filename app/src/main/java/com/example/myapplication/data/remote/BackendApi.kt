package com.example.myapplication.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import com.example.myapplication.BuildConfig

// Android 에뮬레이터에서 개발 PC의 Flask 서버에 접근하는 주소입니다.
private val SERVER_BASE_URL = BuildConfig.BACKEND_BASE_URL.trimEnd('/')

data class UrlReceipt(
    val url: String,
    val message: String
)

suspend fun sendUrlToServer(url: String): UrlReceipt =
    request("/api/scan", url, readTimeout = 120_000) { text, code, type ->
        parseScanResponse(text, code, type)
    }

private suspend fun <T> request(
    path: String,
    url: String? = null,
    readTimeout: Int = 15_000,
    parse: (String, Int, String?) -> T,
): T =
    withContext(Dispatchers.IO) {
        val endpoint = URL("$SERVER_BASE_URL$path")
        val connection = endpoint.openConnection() as HttpURLConnection

        try {
            connection.requestMethod = if (url == null) "GET" else "POST"
            connection.connectTimeout = 10_000
            connection.readTimeout = readTimeout
            connection.doOutput = url != null
            connection.instanceFollowRedirects = false

            connection.setRequestProperty(
                "Content-Type",
                "application/json; charset=UTF-8"
            )
            connection.setRequestProperty("Accept", "application/json")
            if (BuildConfig.BACKEND_API_KEY.isNotBlank()) {
                connection.setRequestProperty("X-API-Key", BuildConfig.BACKEND_API_KEY)
            }

            if (url != null) {
                val requestBody = JSONObject().put("url", url).toString().toByteArray(Charsets.UTF_8)
                connection.setFixedLengthStreamingMode(requestBody.size)
                connection.outputStream.use { output -> output.write(requestBody) }
            }

            val statusCode = connection.responseCode
            val responseStream = if (statusCode in 200..299) {
                connection.inputStream
            } else {
                connection.errorStream
            }

            val responseText = responseStream
                ?.bufferedReader(Charsets.UTF_8)
                ?.use { it.readText() }
                .orEmpty()

            parse(responseText, statusCode, connection.contentType)
        } finally {
            connection.disconnect()
        }
    }

internal fun parseScanResponse(
    responseText: String,
    statusCode: Int,
    contentType: String?,
): UrlReceipt {
    val responseJson = parseResponseJson(responseText, statusCode, contentType)
    if (responseJson.optString("status") !in setOf("COMPLETED", "PARTIAL")) {
        throw IOException("알 수 없는 검사 상태를 받았습니다.")
    }
    val checkedUrl = responseJson.opt("url") as? String
    val resultMessage = responseJson.opt("message") as? String
    if (checkedUrl.isNullOrBlank() || resultMessage.isNullOrBlank()) {
        throw IOException("검사 결과에 필요한 정보가 없습니다.")
    }
    return UrlReceipt(url = checkedUrl, message = resultMessage)
}

private fun parseResponseJson(
    responseText: String,
    statusCode: Int,
    contentType: String?,
): JSONObject {
    val responseJson = try {
        JSONObject(responseText)
    } catch (error: JSONException) {
        val text = responseText.trimStart().removePrefix("\uFEFF").trimStart()
        val reason = when {
            text.isEmpty() -> "EMPTY"
            text.startsWith("<") -> "HTML"
            !text.startsWith("{") -> "NOT_OBJECT"
            error.message?.startsWith("Forbidden numeric value:") == true ->
                "NON_FINITE_NUMBER"
            else -> "INVALID_JSON"
        }
        val mediaType = contentType?.substringBefore(';')?.trim()?.lowercase()
        val contentKind = when (mediaType) {
            "application/json" -> "json"
            "text/html" -> "html"
            else -> "other"
        }

        // JSON 예외에는 응답 원문이 포함될 수 있어 원인 예외를 전달하지 않습니다.
        throw IOException(
            "응답 해석 실패: JSON_$reason " +
                "/ HTTP $statusCode " +
                "/ 형식 $contentKind " +
                "/ 길이 ${responseText.length}"
        )
    }

    if (statusCode !in 200..299) {
        val errorMessage = (responseJson.opt("message") as? String)
            ?.takeIf { it.isNotBlank() }
            ?: "서버 오류가 발생했습니다. HTTP $statusCode"
        throw IOException(errorMessage)
    }

    return responseJson
}

private val scanIdPattern = Regex("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")

suspend fun startUrlModelScan(url: String): String =
    request("/api/scan/url-model", url) { text, code, type ->
        parseModelScanTicket(text, code, type, url)
    }

internal fun parseModelScanTicket(text: String, code: Int, type: String?, url: String): String {
    val json = parseResponseJson(text, code, type)
    val id = json.optString("scan_id")
    if (json.optString("status") != "queued" || !scanIdPattern.matches(id) || json.opt("url") != url) {
        throw IOException("추가 검사 접수 정보를 확인하지 못했습니다.")
    }
    return id
}

suspend fun awaitUrlModelResult(scanId: String, url: String): UrlReceipt {
    if (!scanIdPattern.matches(scanId)) throw IOException("올바른 검사 ID가 아닙니다.")
    return withTimeoutOrNull(120_000) {
        var result: UrlReceipt? = null
        while (result == null) {
            result = request("/api/scan/$scanId") { text, code, type ->
                parseModelScanResult(text, code, type, scanId, url)
            }
            if (result == null) delay(1_000)
        }
        result
    } ?: throw IOException("추가 검사 대기 시간이 초과되었습니다. 결과는 확인되지 않았습니다.")
}

internal fun parseModelScanResult(
    text: String, code: Int, type: String?, scanId: String, url: String,
): UrlReceipt? {
    val json = parseResponseJson(text, code, type)
    if (json.opt("scan_id") != scanId) throw IOException("요청한 검사와 결과가 일치하지 않습니다.")
    when (json.optString("status")) {
        "queued", "pending", "started", "retry" -> return null
        "done" -> Unit
        else -> throw IOException("추가 검사가 실패하거나 만료되었습니다.")
    }
    val result = json.optJSONObject("result")
    if (result == null || result.opt("url") != url || result.has("error")) {
        throw IOException("추가 검사 결과를 확인하지 못했습니다.")
    }
    val model = result.optJSONObject("url_model")
    if (model == null || model.optString("status") != "ok") {
        throw IOException("URL 문자열 모델을 사용할 수 없어 판정할 수 없습니다.")
    }
    val score = (model.opt("score") as? Number)?.toDouble()
    val threshold = (model.opt("threshold") as? Number)?.toDouble()
    val phishing = model.opt("phishing") as? Boolean
    if (score == null || !score.isFinite() || score !in 0.0..1.0 ||
        threshold == null || !threshold.isFinite() || threshold !in 0.0..1.0 ||
        phishing == null || phishing != (score >= threshold)
    ) throw IOException("URL 문자열 모델의 판정 정보가 올바르지 않습니다.")
    val verdict = if (phishing) "피싱 의심" else "피싱 신호 미탐지"
    val scoreText = String.format(Locale.KOREAN, "%.1f", score * 100)
    val thresholdText = String.format(Locale.KOREAN, "%.1f", threshold * 100)
    return UrlReceipt(url, "추가 검사 완료: $verdict\n모델 피싱 점수: $scoreText% (판정 기준: $thresholdText%)")
}
