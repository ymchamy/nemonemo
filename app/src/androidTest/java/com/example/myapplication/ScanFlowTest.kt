package com.example.myapplication

import android.os.Build
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.test.platform.app.InstrumentationRegistry
import com.example.myapplication.data.remote.FirstScanResult
import com.example.myapplication.ui.scan.Assessment
import com.example.myapplication.ui.scan.CheckItem
import com.example.myapplication.ui.scan.CheckStatus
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

    private val url = "https://example.com/"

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
    fun firstVerdictShowsBeforeUserStartsAdditionalScan() {
        val firstResponse = CompletableDeferred<FirstScanResult>()
        val additionalResponse = CompletableDeferred<Assessment>()
        val cloakingResponse = CompletableDeferred<Assessment>()
        var submittedUrl: String? = null
        var additionalCalls = 0
        var cloakingCalls = 0
        compose.setContent {
            MyApplicationTheme {
                MainScreen(sendUrl = { submitted ->
                    submittedUrl = submitted
                    firstResponse.await()
                }, scanAdditional = { submitted ->
                    assertEquals(url, submitted)
                    additionalCalls++
                    additionalResponse.await()
                }, scanCloaking = { submitted ->
                    assertEquals(url, submitted)
                    cloakingCalls++
                    cloakingResponse.await()
                })
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithText("1차 검사 중…").assertExists()
        compose.runOnIdle {
            assertEquals(url, submittedUrl)
            firstResponse.complete(FirstScanResult(url, cleanFirst))
        }
        compose.onNodeWithTag("verdict-title").assertTextContains("위험 신호 없음")
        compose.runOnIdle { assertEquals(0, additionalCalls) }

        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("추가 검사 중…").assertExists()
        compose.runOnIdle {
            assertEquals(1, additionalCalls)
            assertEquals(1, cloakingCalls)
            additionalResponse.complete(cleanExtra)
        }
        // URL·JS가 먼저 끝나도 클로킹 결과 전에는 최종 완료로 표시하지 않습니다.
        compose.onNodeWithTag("extra-progress-url_model").assertTextContains("완료")
        compose.onNodeWithTag("extra-progress-cloaking").assertTextContains("분석 중")
        compose.onNodeWithText("모든 검사 완료").assertDoesNotExist()
        compose.runOnIdle { cloakingResponse.complete(detectedCloaking) }
        compose.onNodeWithText("모든 검사 완료").assertExists()
        // 추가 검사에서 하나라도 탐지되면 최종 판정은 피싱 의심입니다.
        compose.onNodeWithTag("verdict-title").performScrollTo().assertTextContains("피싱 의심")
        compose.onNodeWithTag("details-toggle").performScrollTo().performClick()
        compose.onNodeWithTag("check-static_js").performScrollTo()
            .assertTextContains("위험 신호 없음", substring = true)
        compose.onNodeWithTag("check-webrisk").performScrollTo()
            .assertTextContains("위험 신호 없음", substring = true)
        compose.onNodeWithTag("check-cloaking").performScrollTo()
            .assertTextContains("피싱 의심", substring = true)
    }

    @Test
    fun detectedFirstVerdictStaysDetectedAfterCleanAdditionalScan() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { FirstScanResult(it, detectedFirst) },
                    scanAdditional = { cleanExtra },
                    scanCloaking = { cleanCloaking },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithTag("verdict-title").assertTextContains("피싱 의심")
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("모든 검사 완료").assertExists()
        compose.onNodeWithTag("verdict-title").performScrollTo().assertTextContains("피싱 의심")
    }

    @Test
    fun cleanFirstAndFailedExtraStaysClean() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { FirstScanResult(it, cleanFirst) },
                    scanAdditional = { failedExtra },
                    scanCloaking = { cleanCloaking },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("모든 검사 완료").assertExists()
        compose.onNodeWithTag("verdict-title").performScrollTo().assertTextContains("위험 신호 없음")
    }

    @Test
    fun additionalScanFailureKeepsFirstResultAndAllowsRetry() {
        var calls = 0
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { FirstScanResult(it, cleanFirst) },
                    scanAdditional = {
                        calls++
                        if (calls == 1) throw IOException("서버 오류") else cleanExtra
                    },
                    scanCloaking = { cleanCloaking },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("additional-scan-error").performScrollTo()
            .assertTextContains("확인 불가", substring = true)
        compose.onNodeWithTag("verdict-title").performScrollTo().assertTextContains("위험 신호 없음")
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithText("모든 검사 완료").assertExists()
        compose.runOnIdle { assertEquals(2, calls) }
    }

    @Test
    fun firstScanErrorStaysOnInputScreen() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(sendUrl = { throw IOException("서버와 통신하지 못했습니다.") })
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithTag("scan-notice").assertTextContains("서버와 통신하지 못했습니다.")
        compose.onNodeWithTag("verdict-title").assertDoesNotExist()
    }

    @Test
    fun newScanReturnsToInputAndClearsResults() {
        compose.setContent {
            MyApplicationTheme {
                MainScreen(
                    sendUrl = { FirstScanResult(it, cleanFirst) },
                    scanAdditional = { detectedExtra },
                    scanCloaking = { cleanCloaking },
                )
            }
        }
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithTag("additional-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("verdict-title").performScrollTo().assertTextContains("피싱 의심")
        compose.onNodeWithTag("new-scan-button").performScrollTo().performClick()
        compose.onNodeWithTag("verdict-title").assertDoesNotExist()
        compose.onNodeWithTag("url-input").assertIsDisplayed()
        compose.onNodeWithTag("url-input").performTextInput(url)
        compose.onNodeWithTag("scan-button").performClick()
        // 새 검사는 추가 검사 결과 없이 1차 결과부터 다시 보여 줍니다.
        compose.onNodeWithTag("verdict-title").assertTextContains("위험 신호 없음")
        compose.onNodeWithTag("additional-scan-button").performScrollTo().assertIsDisplayed()
    }

    @Test
    fun invalidUrlIsRejectedWithoutCallingServer() {
        var calls = 0
        compose.setContent {
            MyApplicationTheme {
                MainScreen(sendUrl = { calls++; FirstScanResult(it, cleanFirst) })
            }
        }
        compose.onNodeWithTag("url-input").performTextInput("example.com")
        compose.onNodeWithTag("scan-button").performClick()
        compose.onNodeWithText("http:// 또는 https://로 시작하는 주소를 입력하세요.").assertExists()
        compose.runOnIdle { assertEquals(0, calls) }
    }

    private fun item(id: String, name: String, status: CheckStatus) =
        CheckItem(id = id, name = name, summary = "$name 요약", status = status)

    private val cleanFirst = Assessment(
        verdict = CheckStatus.CLEAN,
        items = listOf(
            item("linkshield", "LinkShield", CheckStatus.CLEAN),
            item("webrisk", "Google Web Risk", CheckStatus.CLEAN),
            item("apivoid", "APIVoid", CheckStatus.CLEAN),
        ),
    )

    private val detectedFirst = cleanFirst.copy(
        verdict = CheckStatus.DETECTED,
        items = cleanFirst.items.map {
            if (it.id == "apivoid") it.copy(status = CheckStatus.DETECTED) else it
        },
    )

    private val cleanExtra = Assessment(
        verdict = CheckStatus.CLEAN,
        items = listOf(
            item("url_model", "URL 모델", CheckStatus.CLEAN),
            item("static_js", "JS 정적 분석", CheckStatus.CLEAN),
        ),
    )

    private val detectedExtra = cleanExtra.copy(
        verdict = CheckStatus.DETECTED,
        items = cleanExtra.items.map {
            if (it.id == "static_js") it.copy(status = CheckStatus.DETECTED) else it
        },
    )

    private val cleanCloaking = Assessment(
        verdict = CheckStatus.CLEAN,
        items = listOf(item("cloaking", "클로킹 검사", CheckStatus.CLEAN)),
    )

    private val detectedCloaking = Assessment(
        verdict = CheckStatus.DETECTED,
        items = listOf(item("cloaking", "클로킹 검사", CheckStatus.DETECTED)),
    )

    private val failedExtra = Assessment(
        verdict = CheckStatus.FAILED,
        items = cleanExtra.items.map { it.copy(status = CheckStatus.FAILED) },
    )
}
