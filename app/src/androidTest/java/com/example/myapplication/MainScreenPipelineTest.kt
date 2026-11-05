package com.example.myapplication

import android.Manifest
import android.os.Build
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import androidx.compose.ui.test.performTextReplacement
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.rule.GrantPermissionRule
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class MainScreenPipelineTest {
    @get:Rule(order = 0) val permissions: GrantPermissionRule = GrantPermissionRule.grant(
        *if (Build.VERSION.SDK_INT >= 37) arrayOf(Manifest.permission.ACCESS_LOCAL_NETWORK) else emptyArray()
    )
    @get:Rule(order = 1) val compose = createAndroidComposeRule<MainActivity>()

    @Test fun manualUrlToAdditionalResultAndInputReset() {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveBackend") == "true")
        compose.onNodeWithText("URL 입력").performTextInput("https://example.com/")
        compose.onNode(hasText("URL 검사") and hasClickAction()).performScrollTo().performClick()
        compose.waitUntil(120_000) {
            compose.onAllNodes(hasText("추가 검사: URL 문자열 모델") and hasClickAction())
                .fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithText("추가 검사: URL 문자열 모델").performScrollTo().performClick()
        compose.waitUntil(120_000) {
            compose.onAllNodes(hasText("추가 검사 완료", substring = true))
                .fetchSemanticsNodes().isNotEmpty()
        }
        compose.onNodeWithText("URL 입력").performScrollTo()
            .performTextReplacement("https://www.google.com/")
        compose.onNodeWithText("추가 검사: URL 문자열 모델").assertDoesNotExist()
        compose.onNode(hasText("추가 검사 완료", substring = true)).assertDoesNotExist()
    }
}
