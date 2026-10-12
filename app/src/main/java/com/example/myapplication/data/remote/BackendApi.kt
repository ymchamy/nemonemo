package com.example.myapplication.data.remote

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

// Android 에뮬레이터에서 개발 PC의 Flask 서버에 접근하는 주소입니다.
private const val SERVER_BASE_URL = "http://10.0.2.2:5000"

data class UrlReceipt(
    val url: String,
    val message: String
)

suspend fun sendUrlToServer(url: String): UrlReceipt =
    withContext(Dispatchers.IO) {
        val endpoint = URL("$SERVER_BASE_URL/api/v1/scans")
        val connection = endpoint.openConnection() as HttpURLConnection

        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 10_000
            connection.readTimeout = 120_000
            connection.doOutput = true
            connection.instanceFollowRedirects = false

            connection.setRequestProperty(
                "Content-Type",
                "application/json; charset=UTF-8"
            )
            connection.setRequestProperty("Accept", "application/json")

            val requestBody = JSONObject()
                .put("url", url)
                .toString()
                .toByteArray(Charsets.UTF_8)

            connection.setFixedLengthStreamingMode(requestBody.size)

            connection.outputStream.use { output ->
                output.write(requestBody)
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

            parseScanResponse(
                responseText = responseText,
                statusCode = statusCode,
                contentType = connection.contentType,
            )
        } finally {
            connection.disconnect()
        }
    }

internal fun parseScanResponse(
    responseText: String,
    statusCode: Int,
    contentType: String?,
): UrlReceipt {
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
