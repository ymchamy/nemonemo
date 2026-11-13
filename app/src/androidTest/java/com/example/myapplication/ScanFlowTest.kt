package com.example.myapplication

import android.os.Build
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.test.platform.app.InstrumentationRegistry
import com.example.myapplication.data.remote.DeepScanResult
import com.example.myapplication.data.remote.DynamicJsResult
import com.example.myapplication.data.remote.PageVisit
import com.example.myapplication.data.remote.StaticJsResult
import com.example.myapplication.data.remote.UrlModelResult
import com.example.myapplication.data.remote.UrlReceipt
import com.example.myapplication.ui.theme.MyApplicationTheme
import kotlinx.coroutines.CompletableDeferred
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test

class ScanFlowTest {
    @get:Rule
    val compose = createComposeRule()

    @Before
    fun allowDevelopmentServerAccess() {
        if (Build.VERSION.SDK_INT >= 37) {
            val instrumentation = InstrumentationRegistry.getInstrumentation()
            instrumentation.uiAutomation.grantRuntimePermission(
                instrumentation.targetContext.packageName,
                "android.permission.ACCESS_LOCAL_NETWORK",
            )
        }
    }

    @Test
    fun firstResultAppearsBeforeUserStartsAdditionalModelScan() {
        val firstResponse = CompletableDeferred<UrlReceipt>()
        val modelResponse = CompletableDeferred<UrlModelResult>()
        var submittedUrl: String? = null
        var modelCalls = 0
        compose.setContent {
            MyApplicationTheme {
                MainScreen(sendUrl = { url ->
                    submittedUrl = url
                    firstResponse.await()
                }, scanAdditional = { url ->
                    assertEquals("https://example.com/", url)
                    modelCalls++
                    modelResponse.await()
                })
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithText("1차 검사 중…").assertIsDisplayed()
        compose.onNodeWithTag("additional-scan-button").assertDoesNotExist()
        compose.runOnIdle {
            assertEquals("https://example.com/", submittedUrl)
            assertEquals(0, modelCalls)
            firstResponse.complete(UrlReceipt(
                url = submittedUrl!!,
                message = "외부 API 검사 완료",
            ))
        }
        compose.onNodeWithTag("scan-result").performScrollTo()
            .assertTextContains("외부 API 검사 완료", substring = true)
        compose.onNodeWithTag("additional-scan-result").assertDoesNotExist()
        compose.runOnIdle { assertEquals(0, modelCalls) }
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("추가 검사 중…").assertIsDisplayed()
        compose.onNodeWithTag("additional-scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("url-input").assertIsNotEnabled()
        compose.runOnIdle {
            assertEquals(1, modelCalls)
            modelResponse.complete(UrlModelResult.Detection(0.5587, true, 0.5))
        }
        compose.onNodeWithTag("additional-scan-result").performScrollTo()
            .assertTextContains("피싱 점수: 55.87%", substring = true)
            .assertTextContains("판정: 피싱 의심", substring = true)
            .assertTextContains("판정 기준: 50%", substring = true)
    }

    @Test
    fun unavailableModelKeepsApiResultAndDoesNotClaimBenign() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(sendUrl = { url ->
                    UrlReceipt(url, "외부 API 검사 완료")
                }, scanAdditional = { UrlModelResult.Unavailable })
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("scan-result").performScrollTo()
            .assertTextContains("외부 API 검사 완료", substring = true)
        compose.onNodeWithTag("additional-scan-result").performScrollTo()
            .assertTextContains("확인 불가", substring = true)
    }

    @Test
    fun deepScanRunsAfterFirstScanAndKeepsOtherResults() {
        val deepResponse = CompletableDeferred<DeepScanResult>()
        var deepUrl: String? = null
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { UrlReceipt(it, "외부 API 검사 완료") },
                    scanAdditional = { UrlModelResult.Detection(0.4389, false, 0.5) },
                    scanDeep = { url ->
                        deepUrl = url
                        deepResponse.await()
                    },
                )
            }
        }
        compose.onNodeWithTag("deep-scan-button").assertDoesNotExist()
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("deep-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("정밀 검사 중… (최대 3분)").assertIsDisplayed()
        compose.onNodeWithTag("additional-scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("scan-button").assertIsNotEnabled()
        compose.runOnIdle {
            assertEquals("https://example.com/", deepUrl)
            deepResponse.complete(DeepScanResult(
                visit = PageVisit("https://example.com/", 200, 0, 3, null),
                urlModel = UrlModelResult.Detection(0.4389, false, 0.5),
                finalUrlModel = null,
                staticJs = StaticJsResult.Detection(0.7, 0.4, 0.66, true, 3, 0),
                dynamicJs = DynamicJsResult.NotConnected,
            ))
        }
        compose.onNodeWithTag("deep-scan-result").performScrollTo()
            .assertTextContains("의심 스크립트 있음", substring = true)
            .assertTextContains("페이지 방문: 완료 (HTTP 200)", substring = true)
        compose.onNodeWithTag("additional-scan-result").performScrollTo()
            .assertTextContains("피싱 미탐지", substring = true)
        compose.onNodeWithTag("url-input").performScrollTo().performTextReplacement("https://example.org/")
        compose.onNodeWithTag("deep-scan-result").assertDoesNotExist()
        compose.onNodeWithTag("deep-scan-button").assertDoesNotExist()
    }

    @Test
    fun changingUrlClearsBothResultsAndRequiresNewFirstScan() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { UrlReceipt(it, "외부 API 검사 완료") },
                    scanAdditional = { UrlModelResult.Detection(0.4389, false, 0.5) },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-result").performScrollTo()
            .assertTextContains("피싱 미탐지", substring = true)
        compose.onNodeWithTag("url-input").performScrollTo().performTextReplacement("https://example.org/")
        compose.onNodeWithTag("scan-result").assertDoesNotExist()
        compose.onNodeWithTag("additional-scan-result").assertDoesNotExist()
        compose.onNodeWithTag("additional-scan-button").assertDoesNotExist()
    }
}
