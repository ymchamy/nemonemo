package com.example.myapplication

import android.Manifest
import android.net.Uri
import android.os.Build
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.rule.GrantPermissionRule
import com.example.myapplication.data.remote.awaitUrlModelResult
import com.example.myapplication.data.remote.sendUrlToServer
import com.example.myapplication.data.remote.startUrlModelScan
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.Rule
import org.junit.runner.RunWith
import java.io.File

@RunWith(AndroidJUnit4::class)
class QrUrlPipelineTest {
    @get:Rule val permissions: GrantPermissionRule = GrantPermissionRule.grant(
        *if (Build.VERSION.SDK_INT >= 37) arrayOf(Manifest.permission.ACCESS_LOCAL_NETWORK) else emptyArray()
    )
    private fun extractExampleQr(): String = runBlocking {
        val instrumentation = InstrumentationRegistry.getInstrumentation()
        val context = instrumentation.targetContext
        val image = File(context.cacheDir, "qr_example.png")
        instrumentation.context.assets.open("qr_example.png").use { input ->
            image.outputStream().use { input.copyTo(it) }
        }
        try { extractQrValue(context, Uri.fromFile(image)) } finally { image.delete() }
    }

    @Test fun qrImageReturnsTheSameUrlAsManualInput() {
        assertEquals("https://example.com/", extractExampleQr())
    }

    // Opt-in: calls configured external providers and uses credits.
    @Test fun qrToApiToUrlModelReturnsAResult() = runBlocking {
        assumeTrue(InstrumentationRegistry.getArguments().getString("liveBackend") == "true")
        val extracted = extractExampleQr()
        val first = sendUrlToServer(extracted)
        assertEquals(extracted, first.url)
        val id = startUrlModelScan(first.url)
        val result = awaitUrlModelResult(id, first.url)
        assertEquals(first.url, result.url)
        assertTrue(result.message.contains("추가 검사 완료"))
    }
}
