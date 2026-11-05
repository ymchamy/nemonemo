package com.example.myapplication.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.SocketTimeoutException
import java.util.Locale
import java.util.UUID

// Android 에뮬레이터에서 개발 PC의 Flask 서버에 접근하는 주소입니다.
private const val SERVER_BASE_URL = "http://10.0.2.2:5000"

data class UrlReceipt(
    val url: String,
    val message: String,
)

internal data class BackendResponse(val text: String, val code: Int, val contentType: String?)

internal sealed interface ModelScanState {
    data object Pending : ModelScanState
    data class Complete(val result: UrlModelResult) : ModelScanState
}

sealed interface UrlModelResult {
    data class Detection(
        val score: Double,
        val phishing: Boolean,
        val threshold: Double,
    ) : UrlModelResult

    data object Unavailable : UrlModelResult
}

fun formatUrlModelResult(result: UrlModelResult): String = when (result) {
    is UrlModelResult.Detection -> {
        val score = String.format(Locale.KOREA, "%.2f", result.score * 100)
        val threshold = String.format(Locale.KOREA, "%.0f", result.threshold * 100)
        val verdict = if (result.phishing) "피싱 의심" else "피싱 미탐지"
        "추가 검사 결과 · URL 문자열 모델\n피싱 점수: $score%\n판정: $verdict\n판정 기준: $threshold%"
    }
    UrlModelResult.Unavailable ->
        "추가 검사 확인 불가: 모델 검사 결과를 받지 못했습니다. 추가 검사를 다시 눌러주세요."
}

suspend fun sendUrlToServer(url: String): UrlReceipt {
    val response = requestBackend("POST", "/api/scan", url, readTimeout = 120_000)
    val receipt = parseScanResponse(response.text, response.code, response.contentType)
    if (receipt.url != url) throw IOException("요청한 URL과 검사 결과가 일치하지 않습니다.")
    return receipt
}

suspend fun requestUrlModelScan(url: String): UrlModelResult =
    withTimeoutOrNull(45_000) {
        awaitUrlModelScan(
            url,
            request = { method, path, bodyUrl -> requestBackend(method, path, bodyUrl, readTimeout = 5_000) },
            pause = { delay(600) },
        )
    } ?: throw SocketTimeoutException("추가 검사 대기 시간이 초과되었습니다.")

internal suspend fun awaitUrlModelScan(
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
): UrlModelResult {
    val submission = request("POST", "/api/scan/url-model", url)
    val scanId = parseModelSubmission(submission, url)
    while (true) {
        val response = request("GET", "/api/scan/$scanId", null)
        when (val state = parseModelScanState(response, scanId, url)) {
            is ModelScanState.Complete -> return state.result
            ModelScanState.Pending -> pause()
        }
    }
}

private suspend fun requestBackend(
    method: String,
    path: String,
    url: String?,
    readTimeout: Int,
): BackendResponse =
    withContext(Dispatchers.IO) {
        val endpoint = URL("$SERVER_BASE_URL$path")
        val connection = endpoint.openConnection() as HttpURLConnection

        try {
            connection.requestMethod = method
            connection.connectTimeout = minOf(10_000, readTimeout)
            connection.readTimeout = readTimeout
            connection.instanceFollowRedirects = false

            connection.setRequestProperty(
                "Content-Type",
                "application/json; charset=UTF-8"
            )
            connection.setRequestProperty("Accept", "application/json")

            if (method == "POST") {
                connection.doOutput = true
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

            BackendResponse(responseText, statusCode, connection.contentType)
        } finally {
            connection.disconnect()
        }
    }

private fun parseResponseObject(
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

    return responseJson
}

private fun requireSuccess(response: BackendResponse, json: JSONObject) {
    if (response.code !in 200..299) {
        val errorMessage = (json.opt("message") as? String)
            ?.takeIf { it.isNotBlank() }
            ?: "서버 오류가 발생했습니다. HTTP ${response.code}"
        throw IOException(errorMessage)
    }
}

internal fun parseScanResponse(responseText: String, statusCode: Int, contentType: String?): UrlReceipt {
    val responseJson = parseResponseObject(responseText, statusCode, contentType)
    // 외부 API 전체 실패도 유효한 URL의 1차 결과로 표시하고 추가 검사를 허용합니다.
    val completedFailure = statusCode == 502 && responseJson.optString("status") == "ERROR" &&
        (responseJson.opt("url") as? String)?.isNotBlank() == true
    if (!completedFailure) requireSuccess(BackendResponse(responseText, statusCode, contentType), responseJson)
    if (!completedFailure && responseJson.optString("status") !in setOf("COMPLETED", "PARTIAL")) {
        throw IOException("알 수 없는 검사 상태를 받았습니다.")
    }

    val checkedUrl = responseJson.opt("url") as? String
    val resultMessage = responseJson.opt("message") as? String
    if (checkedUrl.isNullOrBlank() || resultMessage.isNullOrBlank()) {
        throw IOException("검사 결과에 필요한 정보가 없습니다.")
    }

    return UrlReceipt(
        url = checkedUrl,
        message = resultMessage,
    )
}

internal fun parseModelSubmission(response: BackendResponse, expectedUrl: String): String {
    val json = parseResponseObject(response.text, response.code, response.contentType)
    requireSuccess(response, json)
    val id = json.opt("scan_id") as? String
    val validId = id != null && runCatching { UUID.fromString(id).toString() == id }.getOrDefault(false)
    if (response.code != 202 || json.optString("status") != "queued" ||
        json.opt("url") != expectedUrl || !validId) {
        throw IOException("추가 검사 접수 결과가 올바르지 않습니다.")
    }
    return id!!
}

internal fun parseModelScanState(response: BackendResponse, scanId: String, expectedUrl: String): ModelScanState {
    val json = parseResponseObject(response.text, response.code, response.contentType)
    requireSuccess(response, json)
    if (json.opt("scan_id") != scanId) throw IOException("추가 검사 ID가 일치하지 않습니다.")
    return when (json.optString("status")) {
        "queued", "pending", "started", "retry" -> ModelScanState.Pending
        "done" -> {
            val result = json.optJSONObject("result")
            if (result?.opt("url") != expectedUrl) throw IOException("추가 검사 URL이 일치하지 않습니다.")
            ModelScanState.Complete(parseUrlModelResult(result.optJSONObject("url_model")))
        }
        "failed" -> throw IOException("추가 검사가 실패했습니다. 다시 시도해주세요.")
        else -> throw IOException("알 수 없는 추가 검사 상태를 받았습니다.")
    }
}

internal fun parseUrlModelResult(model: JSONObject?): UrlModelResult {
    if (model?.optString("status") != "ok") return UrlModelResult.Unavailable
    val score = (model.opt("score") as? Number)?.toDouble()
        ?: return UrlModelResult.Unavailable
    val threshold = (model.opt("threshold") as? Number)?.toDouble()
        ?: return UrlModelResult.Unavailable
    val phishing = model.opt("phishing") as? Boolean
        ?: return UrlModelResult.Unavailable
    if (!score.isFinite() || score !in 0.0..1.0 || threshold != 0.5) {
        return UrlModelResult.Unavailable
    }
    // 판정은 서버의 반올림 전 확률 기준입니다. 표시용 점수로 다시 계산하지 않습니다.
    return UrlModelResult.Detection(score, phishing, threshold)
}
