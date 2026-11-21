package com.example.myapplication.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.SocketTimeoutException
import java.net.URL
import java.util.UUID
import com.example.myapplication.ui.scan.Assessment

// Android 에뮬레이터에서 개발 PC의 Flask 서버에 접근하는 주소입니다.
private const val SERVER_BASE_URL = "http://10.0.2.2:5000"

// 서버 browser.deep_scan 제한(180초) + 대기열 만료(30초)보다 조금 길게 기다립니다.
private const val ADDITIONAL_SCAN_TIMEOUT_MS = 215_000L

// ---------- 화면에 전달하는 결과 ----------
// 판정 모델은 ui/scan/ScanModels.kt, 해석은 AssesementParser.kt 에 있습니다.

data class FirstScanResult(
    val url: String,
    val assessment: Assessment,
)

// ---------- 서버 호출 ----------

internal data class BackendResponse(val text: String, val code: Int, val contentType: String?)

internal sealed interface AdditionalScanState {
    data object Pending : AdditionalScanState
    data class Complete(val assessment: Assessment) : AdditionalScanState
}

suspend fun sendUrlToServer(url: String): FirstScanResult {
    val response = requestBackend("POST", "/api/scan", url, readTimeout = 120_000)
    val result = parseScanResponse(response.text, response.code, response.contentType)
    if (result.url != url) throw IOException("요청한 URL과 검사 결과가 일치하지 않습니다.")
    return result
}

/** 추가 검사(URL 모델 + 페이지 수집 + JS 정적 분석 + 클로킹 + 동적 분석)를 등록하고 끝날 때까지 기다립니다. */
suspend fun requestAdditionalScan(url: String): Assessment =
    withTimeoutOrNull(ADDITIONAL_SCAN_TIMEOUT_MS) {
        awaitAdditionalScan(
            url,
            request = { method, path, bodyUrl -> requestBackend(method, path, bodyUrl, readTimeout = 10_000) },
            pause = { delay(1_500) },
        )
    } ?: throw SocketTimeoutException("추가 검사 대기 시간이 초과되었습니다.")

internal suspend fun awaitAdditionalScan(
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
): Assessment {
    val submission = request("POST", "/api/scan/deep", url)
    val scanId = parseScanSubmission(submission, url)
    while (true) {
        val response = request("GET", "/api/scan/$scanId", null)
        when (val state = parseAdditionalScanState(response, scanId, url)) {
            is AdditionalScanState.Complete -> return state.assessment
            AdditionalScanState.Pending -> pause()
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

// ---------- 응답 해석 ----------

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

internal fun parseScanResponse(responseText: String, statusCode: Int, contentType: String?): FirstScanResult {
    val responseJson = parseResponseObject(responseText, statusCode, contentType)
    // 외부 API 전체 실패도 유효한 URL의 1차 결과(판정 불가)로 표시하고 추가 검사를 허용합니다.
    val completedFailure = statusCode == 502 && responseJson.optString("status") == "ERROR" &&
        (responseJson.opt("url") as? String)?.isNotBlank() == true
    if (!completedFailure) requireSuccess(BackendResponse(responseText, statusCode, contentType), responseJson)
    if (!completedFailure && responseJson.optString("status") !in setOf("COMPLETED", "PARTIAL")) {
        throw IOException("알 수 없는 검사 상태를 받았습니다.")
    }

    val checkedUrl = responseJson.opt("url") as? String
    if (checkedUrl.isNullOrBlank()) {
        throw IOException("검사 결과에 필요한 정보가 없습니다.")
    }

    return FirstScanResult(
        url = checkedUrl,
        assessment = requireAssessment(responseJson.optJSONObject("assessment")),
    )
}

internal fun parseScanSubmission(response: BackendResponse, expectedUrl: String): String {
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

internal fun parseAdditionalScanState(
    response: BackendResponse,
    scanId: String,
    expectedUrl: String,
): AdditionalScanState {
    val json = parseResponseObject(response.text, response.code, response.contentType)
    requireSuccess(response, json)
    if (json.opt("scan_id") != scanId) throw IOException("추가 검사 ID가 일치하지 않습니다.")
    return when (json.optString("status")) {
        "queued", "pending", "started", "retry" -> AdditionalScanState.Pending
        "done" -> {
            val result = json.optJSONObject("result")
            if (result?.opt("url") != expectedUrl) throw IOException("추가 검사 URL이 일치하지 않습니다.")
            AdditionalScanState.Complete(requireAssessment(json.optJSONObject("assessment")))
        }
        "failed" -> throw IOException("추가 검사가 실패했습니다. 다시 시도해주세요.")
        else -> throw IOException("알 수 없는 추가 검사 상태를 받았습니다.")
    }
}

/** assessment가 없으면 판정을 추측하지 않고 오류로 처리합니다. 모르는 상태 값은 파서가 FAILED로 바꿉니다. */
internal fun requireAssessment(json: JSONObject?): Assessment =
    AssessmentParser.parse(json) ?: throw IOException("판정 결과 형식이 올바르지 않습니다.")

/** 화면 회전 등으로 상태를 저장할 때 쓰는 직렬화입니다. 서버 응답과 같은 형식이라 같은 파서로 복원합니다. */
internal fun Assessment.toJson(): String = JSONObject()
    .put("verdict", verdict.name)
    .put("checks", JSONArray(items.map { item ->
        JSONObject()
            .put("key", item.id)
            .put("label", item.name)
            .put("status", item.status.name)
            .put("summary", item.summary)
            .put("details", JSONArray(item.details.map { detail ->
                JSONObject().put("label", detail.label).put("value", detail.value)
            }))
    }))
    .apply {
        page?.let { info ->
            put("page", JSONObject()
                .put("visit", info.visit ?: JSONObject.NULL)
                .put("final_url", info.finalUrl ?: JSONObject.NULL))
        }
    }
    .toString()

internal fun assessmentFromJson(text: String): Assessment? =
    runCatching { AssessmentParser.parse(JSONObject(text)) }.getOrNull()
