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

sealed interface UrlReceipt {
    val url: String
    val message: String

    data class Received(
        override val url: String,
        override val message: String
    ) : UrlReceipt

    data class Scanned(
        override val url: String,
        override val message: String,
        val isMalicious: Boolean,
        val cached: Boolean,
        val checkedAt: String
    ) : UrlReceipt
}

private fun JSONObject.requireText(name: String): String =
    (opt(name) as? String)?.takeIf { it.isNotBlank() }
        ?: throw JSONException("응답에 올바른 $name 값이 없습니다.")

private fun JSONObject.requireBoolean(name: String): Boolean =
    opt(name) as? Boolean
        ?: throw JSONException("응답에 올바른 $name 값이 없습니다.")

internal fun parseUrlReceipt(responseJson: JSONObject): UrlReceipt {
    try {
        val url = responseJson.requireText("url")
        val message = responseJson.requireText("message")

        return when (responseJson.optString("status")) {
            "RECEIVED" -> UrlReceipt.Received(url, message)
            "SCANNED" -> UrlReceipt.Scanned(
                url = url,
                message = message,
                isMalicious = responseJson.requireBoolean("is_malicious"),
                cached = responseJson.requireBoolean("cached"),
                checkedAt = responseJson.requireText("checked_at")
            )
            else -> throw IOException("서버의 응답 상태를 읽지 못했습니다.")
        }
    } catch (error: JSONException) {
        throw IOException("서버의 응답 형식이 올바르지 않습니다.", error)
    }
}

suspend fun sendUrlToServer(url: String): UrlReceipt =
    withContext(Dispatchers.IO) {
        val endpoint = URL("$SERVER_BASE_URL/api/v1/scans")
        val connection = endpoint.openConnection() as HttpURLConnection

        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 5_000
            connection.readTimeout = 5_000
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

            val responseJson = try {
                JSONObject(responseText)
            } catch (e: JSONException) {
                null
            }

            if (statusCode !in 200..299) {
                val errorMessage = responseJson
                    ?.optString("message")
                    ?.takeIf { it.isNotBlank() }
                    ?: "서버 오류가 발생했습니다. HTTP $statusCode"

                throw IOException(errorMessage)
            }

            if (responseJson == null) {
                throw IOException("서버의 응답을 읽지 못했습니다.")
            }

            parseUrlReceipt(responseJson)
        } finally {
            connection.disconnect()
        }
    }
