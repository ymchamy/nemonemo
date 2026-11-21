package com.example.myapplication

import android.os.Build
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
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
import com.example.myapplication.data.remote.CloakingCompletion
import com.example.myapplication.data.remote.CloakingResult
import com.example.myapplication.data.remote.CloakingVerdict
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
import java.io.IOException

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

    private val deepSample = DeepScanResult(
        visit = PageVisit("https://example.com/", 200, 0, 3, null),
        urlModel = UrlModelResult.Detection(0.4389, false, 0.5),
        finalUrlModel = null,
        staticJs = StaticJsResult.Detection(0.7, 0.4, 0.66, true, 3, 0),
        dynamicJs = DynamicJsResult.NotConnected,
    )

    private val cloakingSample = CloakingResult(
        verdict = CloakingVerdict.NO_SIGNAL,
        completion = CloakingCompletion.COMPLETE,
        comparableVisits = 6,
        totalVisits = 6,
        calibrated = true,
        ruleVersion = "test-v1",
    )

    @Test
    fun oneAdditionalButtonRunsDeepAndCloakingTogether() {
        val firstResponse = CompletableDeferred<UrlReceipt>()
        val deepResponse = CompletableDeferred<DeepScanResult>()
        val cloakingResponse = CompletableDeferred<CloakingResult>()
        var deepCalls = 0
        var cloakingCalls = 0
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { firstResponse.await() },
                    scanDeep = { url ->
                        assertEquals("https://example.com/", url)
                        deepCalls++
                        deepResponse.await()
                    },
                    scanCloaking = { url ->
                        assertEquals("https://example.com/", url)
                        cloakingCalls++
                        cloakingResponse.await()
                    },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithText("1차 검사 중…").assertIsDisplayed()
        compose.onNodeWithTag("additional-scan-button").assertDoesNotExist()
        compose.runOnIdle { firstResponse.complete(UrlReceipt("https://example.com/", "외부 API 검사 완료")) }
        compose.onNodeWithTag("scan-result").performScrollTo()
            .assertTextContains("외부 API 검사 완료", substring = true)
        // 예전 버튼은 없다
        compose.onNodeWithTag("deep-scan-button").assertDoesNotExist()
        compose.onNodeWithTag("cloaking-scan-button").assertDoesNotExist()
        compose.runOnIdle { assertEquals(0, deepCalls + cloakingCalls) }

        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("추가 검사 중…").assertIsDisplayed()
        compose.onNodeWithTag("additional-scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("deep-scan-progress").performScrollTo().assertIsDisplayed()
        compose.onNodeWithTag("cloaking-scan-progress").performScrollTo().assertIsDisplayed()
        compose.runOnIdle {
            assertEquals(1, deepCalls)
            assertEquals(1, cloakingCalls)
            deepResponse.complete(deepSample)
        }
        // URL·JS 결과가 먼저 표시되고, 클로킹만 진행 중이면 입력·1차 검사는 다시 가능하다
        compose.onNodeWithTag("deep-scan-result").performScrollTo()
            .assertTextContains("의심 스크립트 있음", substring = true)
            .assertTextContains("URL 모델 (입력 URL)", substring = true)
        compose.onNodeWithTag("additional-scan-button").assertIsNotEnabled()
        compose.onNodeWithTag("scan-button").assertIsEnabled()

        compose.runOnIdle { cloakingResponse.complete(cloakingSample) }
        compose.onNodeWithTag("cloaking-scan-result").performScrollTo()
            .assertTextContains("차이 신호가 관찰되지 않음", substring = true)
        compose.onNodeWithTag("additional-scan-button").assertIsEnabled()
    }

    @Test
    fun failedPartsAreShownAsUnavailableAndKeepFirstResult() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { url -> UrlReceipt(url, "외부 API 검사 완료") },
                    scanDeep = { throw IOException("서버 오류") },
                    scanCloaking = { throw IOException("작업 만료") },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("scan-result").performScrollTo()
            .assertTextContains("외부 API 검사 완료", substring = true)
        compose.onNodeWithTag("deep-scan-result").performScrollTo()
            .assertTextContains("URL·JS 검사 확인 불가", substring = true)
        compose.onNodeWithTag("cloaking-scan-result").performScrollTo()
            .assertTextContains("클로킹 검사 확인 불가", substring = true)
    }

    @Test
    fun changingUrlCancelsRunningCloakingAndClearsResults() {
        val cloakingResponse = CompletableDeferred<CloakingResult>()
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { UrlReceipt(it, "외부 API 검사 완료") },
                    scanDeep = { deepSample },
                    scanCloaking = { cloakingResponse.await() },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("https://example.com/")
        compose.onNodeWithTag("scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("deep-scan-result").performScrollTo()
            .assertTextContains("의심 스크립트 있음", substring = true)
        compose.onNodeWithTag("cloaking-scan-progress").assertExists()

        compose.onNodeWithTag("url-input").performScrollTo().performTextReplacement("https://example.org/")
        compose.onNodeWithTag("scan-result").assertDoesNotExist()
        compose.onNodeWithTag("deep-scan-result").assertDoesNotExist()
        compose.onNodeWithTag("cloaking-scan-progress").assertDoesNotExist()
        compose.onNodeWithTag("additional-scan-button").assertDoesNotExist()
        // 취소된 클로킹이 늦게 끝나도 결과가 나타나지 않는다
        compose.runOnIdle { cloakingResponse.complete(cloakingSample) }
        compose.onNodeWithTag("cloaking-scan-result").assertDoesNotExist()
    }
}
