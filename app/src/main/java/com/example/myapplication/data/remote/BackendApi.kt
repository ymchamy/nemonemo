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

/** Celery 작업 조회 상태. URL 모델 검사와 정밀 검사가 함께 사용합니다. */
internal sealed interface JobState<out T> {
    data object Pending : JobState<Nothing>
    data class Complete<T>(val result: T) : JobState<T>
}

/** 정밀 검사(/api/scan/deep) 결과. 각 항목은 확인 불가일 수 있습니다. */
data class DeepScanResult(
    val visit: PageVisit,
    val urlModel: UrlModelResult,
    // 최종 URL이 입력 URL과 다를 때만 서버가 한 번 더 검사합니다.
    val finalUrlModel: UrlModelResult?,
    val staticJs: StaticJsResult,
    val dynamicJs: DynamicJsResult,
)

data class PageVisit(
    val finalUrl: String?,
    val httpStatus: Int?,
    val redirectCount: Int,
    val jsFiles: Int,
    val error: String?,
)

sealed interface StaticJsResult {
    data class Detection(
        val scoreMax: Double,
        val scoreMean: Double,
        val threshold: Double,
        val suspicious: Boolean,
        val files: Int,
        val failed: Int,
    ) : StaticJsResult

    /** 수집한 스크립트가 없거나 모두 분석할 수 없는 경우 */
    data class NoScripts(val files: Int) : StaticJsResult
    data object Unavailable : StaticJsResult
}

sealed interface DynamicJsResult {
    data class Detection(val score: Double, val threshold: Double, val phishing: Boolean) : DynamicJsResult
    /** 서버에서 동적 분석을 아직 연결하지 않은 경우(dynamic_js = null) */
    data object NotConnected : DynamicJsResult
    /** 페이지에서 수집한 스크립트가 없어 동적 분석을 하지 않은 경우(status = no_js) */
    data object NoScripts : DynamicJsResult
    data object Unavailable : DynamicJsResult
}

sealed interface UrlModelResult {
    data class Detection(
        val score: Double,
        val phishing: Boolean,
        val threshold: Double,
    ) : UrlModelResult

    data object Unavailable : UrlModelResult
}

enum class CloakingVerdict {
    DIFFERENCE,
    NO_SIGNAL,
    INCONCLUSIVE,
}

enum class CloakingCompletion {
    COMPLETE,
    PARTIAL,
    FAILED,
}

data class CloakingResult(
    val verdict: CloakingVerdict,
    val completion: CloakingCompletion,
    val comparableVisits: Int,
    val totalVisits: Int,
    val calibrated: Boolean,
    val ruleVersion: String,
    val isolationMode: String? = null,
    val isolationVerified: Boolean = false,
    val errorCode: String? = null,
)

internal sealed interface CloakingScanState {
    data object Pending : CloakingScanState

    data class Complete(
        val result: CloakingResult,
    ) : CloakingScanState
}

fun formatCloakingResult(result: CloakingResult): String {
    val verdictText = when (result.verdict) {
        CloakingVerdict.DIFFERENCE ->
            "프로필 간 반복되는 화면 또는 탐색 차이 신호 감지"

        CloakingVerdict.NO_SIGNAL ->
            "비교 가능한 조건에서 차이 신호가 관찰되지 않음"

        CloakingVerdict.INCONCLUSIVE ->
            "같은 환경의 반복 결과가 불안정해 프로필 간 차이를 판단할 수 없음"
    }

    val completionText = when (result.completion) {
        CloakingCompletion.COMPLETE -> "완료"
        CloakingCompletion.PARTIAL -> "일부 완료"
        CloakingCompletion.FAILED -> "실패"
    }

    val calibrationText =
        if (result.calibrated) "보정됨" else "미보정"

    val lines = mutableListOf(
        "클로킹 검사 결과 · Android 프로필 비교",
        "판정: $verdictText",
        "비교 가능 방문: ${result.comparableVisits}/${result.totalVisits}",
        "수집 상태: $completionText",
        "비교 규칙: ${result.ruleVersion} ($calibrationText)",
    )
    if (result.isolationMode == "external-test" && !result.isolationVerified) {
        lines += "실행 환경: 격리 미검증 개발용 검사"
    }
    if (result.errorCode == "runner_target_policy") {
        lines += "실패 원인: external-test 허용 목록에 없는 origin입니다."
    }
    lines += ""
    lines += "주의: 이 결과는 피싱 확정 판정이 아니며, 차이 미탐지는 안전을 보장하지 않습니다."
    return lines.joinToString("\n")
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

suspend fun requestCloakingScan(url: String): CloakingResult =
    withTimeoutOrNull(2_760_000L) {
        awaitCloakingScan(
            url = url,
            request = { method, path, bodyUrl ->
                requestBackend(
                    method = method,
                    path = path,
                    url = bodyUrl,
                    readTimeout = 15_000,
                )
            },
            pause = { delay(5_000) },
        )
    } ?: throw SocketTimeoutException(
        "클로킹 검사 대기 시간이 초과되었습니다."
    )

internal suspend fun awaitCloakingScan(
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
): CloakingResult {
    val submission =
        request("POST", "/api/scan/cloaking", url)

    // /api/scan/url-model과 동일한 202 queued 응답 계약을 사용합니다.
    val scanId = parseModelSubmission(submission, url)

    while (true) {
        val response =
            request("GET", "/api/scan/$scanId", null)

        when (
            val state = parseCloakingScanState(
                response = response,
                scanId = scanId,
                expectedUrl = url,
            )
        ) {
            is CloakingScanState.Complete ->
                return state.result

            CloakingScanState.Pending ->
                pause()
        }
    }
}

internal suspend fun awaitUrlModelScan(
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
): UrlModelResult = awaitScanJob("/api/scan/url-model", url, request, pause) { result ->
    parseUrlModelResult(result.optJSONObject("url_model"))
}

// 서버 작업 제한 180초 + 큐 대기를 고려한 앱 대기 시간입니다.
private const val DEEP_SCAN_TIMEOUT_MS = 200_000L

suspend fun requestDeepScan(url: String): DeepScanResult =
    withTimeoutOrNull(DEEP_SCAN_TIMEOUT_MS) {
        awaitDeepScan(
            url,
            request = { method, path, bodyUrl -> requestBackend(method, path, bodyUrl, readTimeout = 10_000) },
            pause = { delay(1_500) },
        )
    } ?: throw SocketTimeoutException("정밀 검사 대기 시간이 초과되었습니다.")

internal suspend fun awaitDeepScan(
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
): DeepScanResult = awaitScanJob("/api/scan/deep", url, request, pause, ::parseDeepScanResult)

/** 작업을 한 번 등록하고 완료될 때까지 조회합니다. 조회 중 재등록하지 않습니다. */
private suspend fun <T> awaitScanJob(
    submitPath: String,
    url: String,
    request: suspend (String, String, String?) -> BackendResponse,
    pause: suspend () -> Unit,
    parseResult: (JSONObject) -> T,
): T {
    val submission = request("POST", submitPath, url)
    val scanId = parseModelSubmission(submission, url)
    while (true) {
        val response = request("GET", "/api/scan/$scanId", null)
        when (val state = parseJobState(response, scanId, url, parseResult)) {
            is JobState.Complete -> return state.result
            JobState.Pending -> pause()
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

internal fun parseModelScanState(response: BackendResponse, scanId: String, expectedUrl: String): ModelScanState =
    when (val state = parseJobState(response, scanId, expectedUrl) { parseUrlModelResult(it.optJSONObject("url_model")) }) {
        is JobState.Complete -> ModelScanState.Complete(state.result)
        JobState.Pending -> ModelScanState.Pending
    }

internal fun <T> parseJobState(
    response: BackendResponse,
    scanId: String,
    expectedUrl: String,
    parseResult: (JSONObject) -> T,
): JobState<T> {
    val json = parseResponseObject(response.text, response.code, response.contentType)
    requireSuccess(response, json)
    if (json.opt("scan_id") != scanId) throw IOException("추가 검사 ID가 일치하지 않습니다.")
    return when (json.optString("status")) {
        "queued", "pending", "started", "retry" -> JobState.Pending
        "done" -> {
            val result = json.optJSONObject("result")
            if (result?.opt("url") != expectedUrl) throw IOException("추가 검사 URL이 일치하지 않습니다.")
            JobState.Complete(parseResult(result))
        }
        "failed" -> throw IOException("추가 검사가 실패했습니다. 다시 시도해주세요.")
        else -> throw IOException("알 수 없는 추가 검사 상태를 받았습니다.")
    }
}

internal fun parseDeepScanResult(result: JSONObject): DeepScanResult {
    // 워커가 URL을 다시 검사해 차단한 경우 결과 항목 없이 error만 옵니다.
    if (result.has("error")) {
        throw IOException(
            if (result.opt("error") == "blocked_non_public_url") {
                "내부망·로컬 주소라 정밀 검사를 하지 않았습니다."
            } else {
                "정밀 검사를 완료하지 못했습니다."
            }
        )
    }
    return DeepScanResult(
        visit = parsePageVisit(result.optJSONObject("collect")),
        urlModel = parseUrlModelResult(result.optJSONObject("url_model")),
        finalUrlModel = result.optJSONObject("url_model_final")?.let(::parseUrlModelResult),
        staticJs = parseStaticJsResult(result.optJSONObject("static_js")),
        dynamicJs = parseDynamicJsResult(result, "dynamic_js"),
    )
}

private fun JSONObject.optCount(name: String): Int =
    (opt(name) as? Number)?.toInt()?.takeIf { it >= 0 } ?: 0

private fun JSONObject.optProbability(name: String): Double? =
    (opt(name) as? Number)?.toDouble()?.takeIf { it.isFinite() && it in 0.0..1.0 }

internal fun parsePageVisit(collect: JSONObject?): PageVisit {
    if (collect == null) return PageVisit(null, null, 0, 0, "missing")
    val finalUrl = (collect.opt("final_url") as? String)?.takeIf { it.isNotBlank() }
    return PageVisit(
        finalUrl = finalUrl,
        httpStatus = (collect.opt("status") as? Number)?.toInt()?.takeIf { it in 100..599 },
        redirectCount = collect.optJSONArray("redirect_chain")?.length() ?: 0,
        jsFiles = collect.optCount("js_files"),
        error = (collect.opt("error") as? String)?.takeIf { it.isNotBlank() }
            ?: if (finalUrl == null) "unknown" else null,
    )
}

internal fun parseStaticJsResult(js: JSONObject?): StaticJsResult {
    return when (js?.optString("status")) {
        "ok" -> {
            val scoreMax = js.optProbability("score_max") ?: return StaticJsResult.Unavailable
            val scoreMean = js.optProbability("score_mean") ?: return StaticJsResult.Unavailable
            val threshold = js.optProbability("threshold") ?: return StaticJsResult.Unavailable
            val suspicious = js.opt("suspicious") as? Boolean ?: return StaticJsResult.Unavailable
            StaticJsResult.Detection(
                scoreMax, scoreMean, threshold, suspicious,
                files = js.optCount("files"),
                failed = js.optCount("failed"),
            )
        }
        "no_scorable_js" -> StaticJsResult.NoScripts(js.optCount("files"))
        else -> StaticJsResult.Unavailable
    }
}

internal fun parseDynamicJsResult(result: JSONObject, key: String): DynamicJsResult {
    if (!result.has(key) || result.isNull(key)) return DynamicJsResult.NotConnected
    // sandbox.dynamic_scan 형식: {"status":"ok", "model":{"status":"ok","score","threshold","phishing"}}
    val dynamic = result.optJSONObject(key) ?: return DynamicJsResult.Unavailable
    when (dynamic.optString("status")) {
        "ok" -> Unit
        "no_js" -> return DynamicJsResult.NoScripts
        else -> return DynamicJsResult.Unavailable   // error:TimeoutError 등
    }
    val model = dynamic.optJSONObject("model") ?: return DynamicJsResult.Unavailable
    if (model.optString("status") != "ok") return DynamicJsResult.Unavailable
    val score = model.optProbability("score") ?: return DynamicJsResult.Unavailable
    val threshold = model.optProbability("threshold") ?: return DynamicJsResult.Unavailable
    val phishing = model.opt("phishing") as? Boolean ?: return DynamicJsResult.Unavailable
    return DynamicJsResult.Detection(score, threshold, phishing)
}

private fun percent(value: Double, digits: Int = 2): String =
    String.format(Locale.KOREA, "%.${digits}f%%", value * 100)

private fun visitErrorText(error: String): String = when (error) {
    "timeout" -> "시간 초과"
    "missing", "unknown" -> "결과 없음"
    else -> "접속 오류"
}

private fun urlModelLine(label: String, result: UrlModelResult): String = when (result) {
    is UrlModelResult.Detection ->
        "$label: ${percent(result.score)} · ${if (result.phishing) "피싱 의심" else "피싱 미탐지"} " +
            "(기준 ${percent(result.threshold, 0)})"
    UrlModelResult.Unavailable -> "$label: 확인 불가"
}

fun formatDeepScanResult(result: DeepScanResult): String {
    val lines = mutableListOf<String>()
    val visit = result.visit

    val risky = listOfNotNull(
        (result.urlModel as? UrlModelResult.Detection)?.phishing,
        (result.finalUrlModel as? UrlModelResult.Detection)?.phishing,
        (result.staticJs as? StaticJsResult.Detection)?.suspicious,
        (result.dynamicJs as? DynamicJsResult.Detection)?.phishing,
    ).any { it }
    val allChecked = result.urlModel is UrlModelResult.Detection &&
        (result.finalUrlModel == null || result.finalUrlModel is UrlModelResult.Detection) &&
        result.staticJs is StaticJsResult.Detection &&
        result.dynamicJs !is DynamicJsResult.Unavailable
    lines += when {
        risky -> "종합: 위험 신호가 발견되었습니다. 접속에 주의하세요."
        allChecked -> "종합: 정밀 검사에서 위험 신호 미탐지 (안전을 보장하지 않음)"
        else -> "종합: 위험 신호는 없었지만 일부 항목을 확인하지 못했습니다."
    }

    lines += if (visit.error == null) {
        val status = visit.httpStatus?.let { " (HTTP $it)" }.orEmpty()
        "페이지 방문: 완료$status"
    } else if (visit.finalUrl != null) {
        // 로딩 시간 초과여도 그때까지 받은 스크립트는 분석합니다.
        "페이지 방문: 일부 완료 (${visitErrorText(visit.error)})"
    } else {
        "페이지 방문: 실패 (${visitErrorText(visit.error)})"
    }
    visit.finalUrl?.let { finalUrl ->
        if (result.finalUrlModel != null || visit.redirectCount > 0) {
            lines += "최종 URL: $finalUrl (리다이렉트 ${visit.redirectCount}회)"
        }
    }

    lines += urlModelLine("URL 모델 (입력 URL)", result.urlModel)
    result.finalUrlModel?.let { lines += urlModelLine("URL 모델 (최종 URL)", it) }

    lines += when (val js = result.staticJs) {
        is StaticJsResult.Detection -> {
            val verdict = if (js.suspicious) "의심 스크립트 있음" else "의심 스크립트 미탐지"
            val failed = if (js.failed > 0) ", 분석 실패 ${js.failed}개" else ""
            "JS 정적 분석: 최고 ${percent(js.scoreMax)} · $verdict (기준 ${percent(js.threshold, 0)})\n" +
                "  스크립트 ${js.files}개$failed, 평균 ${percent(js.scoreMean)}"
        }
        is StaticJsResult.NoScripts -> "JS 정적 분석: 분석할 스크립트 없음 (수집 ${js.files}개)"
        StaticJsResult.Unavailable -> "JS 정적 분석: 확인 불가"
    }

    lines += when (val dynamic = result.dynamicJs) {
        is DynamicJsResult.Detection ->
            "JS 동적 분석: ${percent(dynamic.score)} · ${if (dynamic.phishing) "피싱 의심" else "피싱 미탐지"} " +
                "(기준 ${percent(dynamic.threshold, 0)})"
        DynamicJsResult.NotConnected -> "JS 동적 분석: 준비 중"
        DynamicJsResult.NoScripts -> "JS 동적 분석: 분석할 스크립트 없음"
        DynamicJsResult.Unavailable -> "JS 동적 분석: 확인 불가"
    }

    return "정밀 검사 결과\n" + lines.joinToString("\n")
}
internal fun parseCloakingScanState(
    response: BackendResponse,
    scanId: String,
    expectedUrl: String,
): CloakingScanState {
    val json = parseResponseObject(
        response.text,
        response.code,
        response.contentType,
    )

    requireSuccess(response, json)

    if (json.opt("scan_id") != scanId) {
        throw IOException("클로킹 검사 ID가 일치하지 않습니다.")
    }

    return when (json.optString("status")) {
        "queued", "pending", "started", "retry" ->
            CloakingScanState.Pending

        "done" -> CloakingScanState.Complete(
            parseCloakingResult(
                result = json.optJSONObject("result"),
                expectedUrl = expectedUrl,
            )
        )

        "failed" ->
            throw IOException("클로킹 검사가 실패했습니다.")

        else ->
            throw IOException("알 수 없는 클로킹 검사 상태를 받았습니다.")
    }
}

private fun parseCloakingResult(
    result: JSONObject?,
    expectedUrl: String,
): CloakingResult {
    val value = result
        ?: throw IOException("클로킹 검사 결과가 없습니다.")

    if (value.opt("url") != expectedUrl) {
        throw IOException("클로킹 검사 URL이 일치하지 않습니다.")
    }

    if (value.opt("kind") != "android_cloaking") {
        throw IOException("클로킹 검사 결과 형식이 올바르지 않습니다.")
    }

    val comparison = value.optJSONObject("comparison")
        ?: throw IOException("클로킹 비교 결과가 없습니다.")

    val rawCompletion = value.opt("completion") as? String
        ?: throw IOException("클로킹 검사 완료 상태가 없습니다.")

    if (comparison.opt("completion") != rawCompletion) {
        throw IOException("클로킹 검사 완료 상태가 일치하지 않습니다.")
    }

    val completion = when (rawCompletion) {
        "complete" -> CloakingCompletion.COMPLETE
        "partial" -> CloakingCompletion.PARTIAL
        "failed" -> CloakingCompletion.FAILED
        else -> throw IOException("알 수 없는 클로킹 완료 상태입니다.")
    }

    val verdict = when (comparison.opt("verdict") as? String) {
        "difference" -> CloakingVerdict.DIFFERENCE
        "no_signal" -> CloakingVerdict.NO_SIGNAL
        "inconclusive" -> CloakingVerdict.INCONCLUSIVE
        else -> throw IOException("알 수 없는 클로킹 판정입니다.")
    }

    // 클라이언트가 이 결과를 피싱 확정으로 오해하지 않도록 계약을 확인합니다.
    if (comparison.opt("is_phishing_verdict") != false) {
        throw IOException("클로킹 판정 유형이 올바르지 않습니다.")
    }

    val calibrated = comparison.opt("calibrated") as? Boolean
        ?: throw IOException("클로킹 보정 정보가 없습니다.")

    val ruleVersion = (comparison.opt("rule_version") as? String)
        ?.takeIf { it.isNotBlank() }
        ?: throw IOException("클로킹 비교 규칙 정보가 없습니다.")

    val isolation = value.optJSONObject("isolation")
    val isolationMode = (isolation?.opt("mode") as? String)
        ?.takeIf { it in setOf("development", "external-test", "production") }
    val isolationVerified = isolation?.opt("verified") as? Boolean ?: false
    val errorCode = (value.opt("error_code") as? String)
        ?.takeIf { it == "runner_target_policy" }

    val visits = value.optJSONArray("visits")
        ?: throw IOException("클로킹 방문 결과가 없습니다.")

    if (visits.length() != 6) {
        throw IOException("클로킹 방문 결과 개수가 올바르지 않습니다.")
    }

    val comparableVisits = (0 until visits.length()).count { index ->
        val visit = visits.optJSONObject(index)
        val incompleteReasons =
            visit?.optJSONArray("incomplete_reasons")

        visit?.optString("status") == "ok" &&
                visit.optBoolean("capture_consistent", false) &&
                incompleteReasons != null &&
                incompleteReasons.length() == 0
    }

    return CloakingResult(
        verdict = verdict,
        completion = completion,
        comparableVisits = comparableVisits,
        totalVisits = visits.length(),
        calibrated = calibrated,
        ruleVersion = ruleVersion,
        isolationMode = isolationMode,
        isolationVerified = isolationVerified,
        errorCode = errorCode,
    )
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
