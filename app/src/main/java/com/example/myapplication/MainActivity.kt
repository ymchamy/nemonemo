package com.example.myapplication

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.example.myapplication.data.remote.FirstScanResult
import com.example.myapplication.data.remote.ScanClient
import com.example.myapplication.ui.scan.Assessment
import com.example.myapplication.ui.scan.CheckDetail
import com.example.myapplication.ui.scan.CheckItem
import com.example.myapplication.ui.scan.CheckStatus
import com.example.myapplication.ui.scan.ExtraProgressItem
import com.example.myapplication.ui.scan.ExtraState
import com.example.myapplication.ui.scan.InputScreen
import com.example.myapplication.ui.scan.ResultScreen
import com.example.myapplication.ui.scan.combineExtraState
import com.example.myapplication.ui.scan.combineVerdict
import com.example.myapplication.ui.theme.MyApplicationTheme
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.IOException
import java.net.SocketTimeoutException

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        // 앱 실행 시 로고 스플래시 (super.onCreate보다 먼저)
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MyApplicationTheme {
                MainScreen()
            }
        }
    }
}

// 입력 경로 구분값
enum class InputSource { MANUAL, QR }

@Composable
fun MainScreen(
    sendUrl: suspend (String) -> FirstScanResult = { url ->
        ScanClient.firstScan(url).let { FirstScanResult(it.url, it.assessment) }
    },
    scanAdditional: suspend (String) -> Assessment = ScanClient::deepScan,
    scanCloaking: suspend (String) -> Assessment = ScanClient::cloakingScan,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    // ---------- 입력 화면 상태 ----------
    var urlInput by rememberSaveable { mutableStateOf("") }
    var inputSource by rememberSaveable { mutableStateOf(InputSource.MANUAL) }
    var selectedImageUri by rememberSaveable { mutableStateOf<String?>(null) }
    var qrDecodedValue by rememberSaveable { mutableStateOf<String?>(null) }
    var qrScanRequestId by rememberSaveable { mutableStateOf(0) }
    var isExtracting by remember { mutableStateOf(false) }
    var urlError by rememberSaveable { mutableStateOf<String?>(null) }
    var notice by rememberSaveable { mutableStateOf<String?>(null) }
    var isChecking by remember { mutableStateOf(false) }

    // ---------- 결과 화면 상태 ----------
    var checkedUrl by remember { mutableStateOf<String?>(null) }
    var firstAssessment by remember { mutableStateOf<Assessment?>(null) }
    var extraAssessment by remember { mutableStateOf<Assessment?>(null) }
    var deepState by remember { mutableStateOf(ExtraState.IDLE) }
    var deepError by remember { mutableStateOf<String?>(null) }
    var firstJob by remember { mutableStateOf<Job?>(null) }
    var extraJob by remember { mutableStateOf<Job?>(null) }

    // 클로킹 검사는 deep과 별도 작업이며 최대 46분 걸릴 수 있어 진행 상태를 독립적으로 관리합니다.
    var cloakingAssessment by remember { mutableStateOf<Assessment?>(null) }
    var cloakingState by remember { mutableStateOf(ExtraState.IDLE) }
    var cloakingError by remember { mutableStateOf<String?>(null) }
    var cloakingJob by remember { mutableStateOf<Job?>(null) }

    // 직접 입력한 URL과 QR에서 읽은 URL 중 검사할 대상
    val urlToCheck = when (inputSource) {
        InputSource.MANUAL -> urlInput
        InputSource.QR -> qrDecodedValue.orEmpty()
    }.trim()

    fun resetAll() {
        firstJob?.cancel()
        extraJob?.cancel()
        cloakingJob?.cancel()
        cloakingJob = null
        cloakingAssessment = null
        cloakingState = ExtraState.IDLE
        cloakingError = null
        urlInput = ""
        inputSource = InputSource.MANUAL
        selectedImageUri = null
        qrDecodedValue = null
        isExtracting = false
        urlError = null
        notice = null
        isChecking = false
        checkedUrl = null
        firstAssessment = null
        extraAssessment = null
        deepState = ExtraState.IDLE
        deepError = null
    }

    fun startFirstScan() {
        if (isChecking || isExtracting) return
        val candidate = urlToCheck
        isChecking = true
        notice = null
        firstJob = scope.launch {
            try {
                val result = sendUrl(candidate)
                checkedUrl = result.url
                firstAssessment = result.assessment
                extraAssessment = null
                deepState = ExtraState.IDLE
                deepError = null
                cloakingAssessment = null
                cloakingState = ExtraState.IDLE
                cloakingError = null
            } catch (e: CancellationException) {
                throw e
            } catch (e: SocketTimeoutException) {
                notice = "서버 응답 시간이 초과되었습니다. 결과는 확인되지 않았습니다."
            } catch (e: IOException) {
                notice = e.message ?: "서버와 통신하지 못했습니다."
            } catch (e: Exception) {
                notice = "서버 응답을 처리하지 못했습니다."
            } finally {
                isChecking = false
            }
        }
    }

    fun startExtraScan() {
        val url = checkedUrl ?: return
        if (deepState == ExtraState.RUNNING || cloakingState == ExtraState.RUNNING) return

        extraAssessment = null
        cloakingAssessment = null
        deepState = ExtraState.RUNNING
        cloakingState = ExtraState.RUNNING
        deepError = null
        cloakingError = null

        extraJob = scope.launch {
            try {
                extraAssessment = scanAdditional(url)
                deepState = ExtraState.DONE
            } catch (e: CancellationException) {
                throw e
            } catch (e: SocketTimeoutException) {
                deepState = ExtraState.FAILED
                deepError = "URL·JS 검사 시간이 초과되었습니다."
                extraAssessment = failedDeepAssessment(deepError!!)
            } catch (e: IOException) {
                deepState = ExtraState.FAILED
                deepError = "URL·JS 검사 확인 불가: ${e.message ?: "서버와 통신하지 못했습니다."}"
                extraAssessment = failedDeepAssessment(deepError!!)
            } catch (e: Exception) {
                deepState = ExtraState.FAILED
                deepError = "URL·JS 검사 결과를 처리하지 못했습니다."
                extraAssessment = failedDeepAssessment(deepError!!)
            }
        }

        cloakingJob = scope.launch {
            try {
                cloakingAssessment = scanCloaking(url)
                cloakingState = ExtraState.DONE
            } catch (e: CancellationException) {
                throw e
            } catch (e: SocketTimeoutException) {
                cloakingState = ExtraState.FAILED
                cloakingError = "클로킹 검사 시간이 초과되었습니다."
                cloakingAssessment = failedCloakingAssessment(cloakingError!!)
            } catch (e: IOException) {
                cloakingState = ExtraState.FAILED
                cloakingError = "클로킹 검사 확인 불가: ${e.message ?: "서버와 통신하지 못했습니다."}"
                cloakingAssessment = failedCloakingAssessment(cloakingError!!)
            } catch (e: Exception) {
                cloakingState = ExtraState.FAILED
                cloakingError = "클로킹 검사 결과를 처리하지 못했습니다."
                cloakingAssessment = failedCloakingAssessment(cloakingError!!)
            }
        }
    }

    // ---------- 권한, 이미지 선택 ----------
    val localNetworkPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission(),
    ) { granted ->
        if (granted) {
            startFirstScan()
        } else {
            notice = "PC 서버에 연결하려면 로컬 네트워크 권한이 필요합니다."
        }
    }

    val imagePicker = rememberLauncherForActivityResult(
        contract = PickVisualMedia(),
    ) { uri ->
        if (uri != null) {
            inputSource = InputSource.QR
            selectedImageUri = uri.toString()
            urlInput = ""
            qrDecodedValue = null
            urlError = null
            notice = null
            isExtracting = true
            qrScanRequestId += 1
        }
        // 취소하여 uri가 null이면 기존 상태 유지
    }

    // 이미지가 선택되면 QR에서 주소를 읽습니다.
    LaunchedEffect(inputSource, selectedImageUri, qrScanRequestId) {
        val imageUri = selectedImageUri
        val requestId = qrScanRequestId

        if (inputSource != InputSource.QR || imageUri == null) {
            isExtracting = false
            return@LaunchedEffect
        }
        if (qrDecodedValue != null) {
            isExtracting = false
            return@LaunchedEffect
        }

        // 이전 이미지의 결과가 현재 입력을 덮어쓰지 않도록 확인합니다.
        fun isCurrentRequest(): Boolean =
            isActive &&
                    inputSource == InputSource.QR &&
                    selectedImageUri == imageUri &&
                    qrScanRequestId == requestId

        isExtracting = true
        try {
            val decodedValue = extractQrValue(
                context = context,
                imageUri = Uri.parse(imageUri),
            )
            if (isCurrentRequest()) {
                qrDecodedValue = decodedValue
                urlError = null
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: QrExtractionException) {
            if (isCurrentRequest()) {
                qrDecodedValue = null
                urlError = e.message
            }
        } catch (e: Exception) {
            if (isCurrentRequest()) {
                qrDecodedValue = null
                urlError = "이미지를 읽거나 QR 코드를 인식하지 못했습니다."
            }
        } finally {
            if (isCurrentRequest()) {
                isExtracting = false
            }
        }
    }

    // 결과 화면에서 뒤로가기 → 입력 화면
    BackHandler(enabled = firstAssessment != null) { resetAll() }

    // ---------- 화면 ----------
    val first = firstAssessment
    val url = checkedUrl
    if (first == null || url == null) {
        InputScreen(
            urlInput = urlInput,
            urlToCheck = urlToCheck,
            isQrInput = inputSource == InputSource.QR,
            hasSelectedImage = selectedImageUri != null,
            isExtracting = isExtracting,
            isChecking = isChecking,
            urlError = urlError,
            notice = notice,
            onUrlChange = { newValue ->
                inputSource = InputSource.MANUAL
                urlInput = newValue
                selectedImageUri = null
                qrDecodedValue = null
                urlError = null
                notice = null
            },
            onClearUrl = {
                urlInput = ""
                urlError = null
            },
            onPickImage = {
                imagePicker.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly))
            },
            onStartScan = start@{
                if (isChecking || isExtracting) return@start
                urlError = when {
                    urlToCheck.isBlank() -> "검사할 URL을 입력하거나 QR 이미지를 선택하세요."
                    !isBasicHttpUrl(urlToCheck) -> "http:// 또는 https://로 시작하는 주소를 입력하세요."
                    else -> null
                }
                if (urlError != null) return@start

                val needsPermission = Build.VERSION.SDK_INT >= 37 &&
                        ContextCompat.checkSelfPermission(
                            context,
                            Manifest.permission.ACCESS_LOCAL_NETWORK,
                        ) != PackageManager.PERMISSION_GRANTED
                if (needsPermission) {
                    localNetworkPermissionLauncher.launch(Manifest.permission.ACCESS_LOCAL_NETWORK)
                } else {
                    startFirstScan()
                }
            },
        )
    } else {
        val extra = extraAssessment
        val cloaking = cloakingAssessment
        val overallExtraState = combineExtraState(deepState, cloakingState)
        val overallExtraError = listOfNotNull(deepError, cloakingError)
            .joinToString("\n")
            .ifBlank { null }
        ResultScreen(
            url = url,
            verdict = combineVerdict(first.verdict, extra?.verdict, cloaking?.verdict),
            firstItems = first.items,
            // URL·JS 결과와 클로킹 결과는 따로 도착하므로 도착한 것만 합쳐서 보여줍니다.
            extraItems = if (extra == null && cloaking == null) {
                null
            } else {
                extra?.items.orEmpty() + cloaking?.items.orEmpty()
            },
            pageInfo = extra?.page,
            extraState = overallExtraState,
            extraProgress = listOf(
                ExtraProgressItem("url_model", "URL 모델", deepState),
                ExtraProgressItem("static_js", "JS 정적 분석", deepState),
                ExtraProgressItem("dynamic_js", "JS 동적 분석", deepState),
                ExtraProgressItem("cloaking", "클로킹 검사", cloakingState),
            ),
            extraError = overallExtraError,
            onNewScan = { resetAll() },
            onStartExtra = { startExtraScan() },
        )
    }
}

private fun failedDeepAssessment(message: String) = Assessment(
    verdict = CheckStatus.FAILED,
    items = listOf(
        failedCheck("url_model", "URL 모델", message),
        failedCheck("static_js", "JS 정적 분석", message),
        failedCheck("dynamic_js", "JS 동적 분석", message),
    ),
)

private fun failedCloakingAssessment(message: String) = Assessment(
    verdict = CheckStatus.FAILED,
    items = listOf(failedCheck("cloaking", "클로킹 검사", message)),
)

private fun failedCheck(id: String, name: String, message: String) = CheckItem(
    id = id,
    name = name,
    summary = "검사 결과를 확인하지 못했어요",
    status = CheckStatus.FAILED,
    details = listOf(CheckDetail("상태", message)),
)

private fun isBasicHttpUrl(value: String): Boolean {
    if (value.isBlank()) return false
    // 주소 중간의 공백·줄바꿈 등은 허용하지 않음
    if (value.any { it.isWhitespace() || it.isISOControl() }) return false
    return runCatching {
        val uri = Uri.parse(value)
        val hasSupportedScheme = uri.scheme.equals("http", ignoreCase = true) ||
                uri.scheme.equals("https", ignoreCase = true)
        hasSupportedScheme && !uri.host.isNullOrBlank()
    }.getOrDefault(false)
}
