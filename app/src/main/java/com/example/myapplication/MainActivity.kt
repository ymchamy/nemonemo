package com.example.myapplication

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build

import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia

import android.os.Bundle

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll

import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope

import androidx.compose.ui.Modifier
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat

import com.example.myapplication.ui.theme.MyApplicationTheme
import com.example.myapplication.data.remote.sendUrlToServer
import com.example.myapplication.data.remote.formatUrlModelResult
import com.example.myapplication.data.remote.UrlReceipt
import com.example.myapplication.data.remote.UrlModelResult
import com.example.myapplication.data.remote.requestUrlModelScan
import com.example.myapplication.data.remote.DeepScanResult
import com.example.myapplication.data.remote.formatDeepScanResult
import com.example.myapplication.data.remote.requestDeepScan
import com.example.myapplication.data.remote.CloakingResult
import com.example.myapplication.data.remote.formatCloakingResult
import com.example.myapplication.data.remote.requestCloakingScan

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

import java.io.IOException

import java.net.SocketTimeoutException
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        // 앱을 실행했을때 MainScreen이 나오도록 연결
        setContent {
            MyApplicationTheme {
                MainScreen()
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
fun MainScreenPreview() {
    MyApplicationTheme {
        MainScreen()
    }
}

//입력 경로 구분값
enum class InputSource {
    MANUAL,
    QR
}

@Composable
fun MainScreen(
    sendUrl: suspend (String) -> UrlReceipt = ::sendUrlToServer,
    scanAdditional: suspend (String) -> UrlModelResult = ::requestUrlModelScan,
    scanDeep: suspend (String) -> DeepScanResult = ::requestDeepScan,
    scanCloaking: suspend (String) -> CloakingResult = ::requestCloakingScan,
) {
    // 1. 화면에서 기억할 값
    var urlInput by rememberSaveable {
        mutableStateOf("")
    }

    var selectedImageUri by rememberSaveable {
        mutableStateOf<String?>(null)
    }

    var urlError by rememberSaveable {
        mutableStateOf<String?>(null)
    }

    var message by rememberSaveable {
        mutableStateOf<String?>(null)
    }
    var checkedUrl by rememberSaveable { mutableStateOf<String?>(null) }
    var additionalMessage by rememberSaveable { mutableStateOf<String?>(null) }
    var isAdditionalChecking by remember { mutableStateOf(false) }
    var deepMessage by rememberSaveable { mutableStateOf<String?>(null) }
    var isDeepChecking by remember { mutableStateOf(false) }
    var cloakingMessage by rememberSaveable {
        mutableStateOf<String?>(null)
    }
    var isCloakingChecking by remember {
        mutableStateOf(false)
    }
    var inputSource by rememberSaveable {
        mutableStateOf(InputSource.MANUAL)
    }

    var qrDecodedValue by rememberSaveable {
        mutableStateOf<String?>(null)
    }

    var isExtracting by remember {
        mutableStateOf(false)
    }

    var isChecking by remember {
        mutableStateOf(false)
    }
    val isBusy = isChecking || isAdditionalChecking || isDeepChecking || isCloakingChecking

    // 같은 이미지를 다시 선택해도 새로 추출하기 위한 번호
    var qrScanRequestId by rememberSaveable {
        mutableStateOf(0)
    }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    val localNetworkPermissionLauncher =
        rememberLauncherForActivityResult(
            contract = ActivityResultContracts.RequestPermission()
        ) { granted ->
            message = if (granted) {
                "권한이 허용되었습니다. 1차 검사를 다시 눌러주세요."
            } else {
                "PC 서버에 연결하려면 로컬 네트워크 권한이 필요합니다."
            }
        }

    //직접 입력한 URL과 QR에서 읽은 URL 중 검사할 대상을 선택
    val urlToCheck = when (inputSource) {
        InputSource.MANUAL -> urlInput
        InputSource.QR -> qrDecodedValue.orEmpty()
    }.trim()


    val focusManager = LocalFocusManager.current

    // 2. 이미지 선택 결과를 받는 기능 등록
    val imagePicker = rememberLauncherForActivityResult(
        contract = PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            inputSource = InputSource.QR
            selectedImageUri = uri.toString()

            urlInput = ""
            qrDecodedValue = null
            urlError = null
            message = null
            checkedUrl = null
            additionalMessage = null
            deepMessage = null
            cloakingMessage = null

            isExtracting = true
            qrScanRequestId += 1
            //여기서 선택한 uri를 ML Kit 추출 함수에 전달
        }
        // 취소하여 uri가 null이면 기존 상태 유지
    }

    // 이미지가 선택되거나 입력 방식이 바뀌면 실행됩니다.
    LaunchedEffect(inputSource, selectedImageUri, qrScanRequestId) {
        val imageUri = selectedImageUri
        val requestId = qrScanRequestId

        // 직접 입력 중이거나 선택한 이미지가 없으면 추출하지 않습니다.
        if (inputSource != InputSource.QR || imageUri == null) {
            isExtracting = false
            return@LaunchedEffect
        }

        // 화면이 다시 만들어져도 이미 추출한 값이 있으면 재사용합니다.
        if (qrDecodedValue != null) {
            isExtracting = false
            return@LaunchedEffect
        }

        // 이전 이미지의 결과가 현재 입력을 덮어쓰지 않도록 확인합니다.
        fun isCurrentRequest(): Boolean {
            return isActive &&
                    inputSource == InputSource.QR &&
                    selectedImageUri == imageUri &&
                    qrScanRequestId == requestId
        }

        isExtracting = true

        try {
            val decodedValue = extractQrValue(
                context = context,
                imageUri = Uri.parse(imageUri)
            )

            if (isCurrentRequest()) {
                qrDecodedValue = decodedValue
                urlError = null
            }
        } catch (e: CancellationException) {
            // 다른 이미지 선택이나 화면 종료에 따른 취소는 오류로 표시하지 않습니다.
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

    // 4. 화면 구성
    Scaffold(
        modifier = Modifier.fillMaxSize()
    ) { innerPadding ->

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .consumeWindowInsets(innerPadding)
                .imePadding()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Text(
                text = "URL 검사",
                style = MaterialTheme.typography.headlineMedium
            )

            Text(
                text = "URL 또는 QR 이미지로 1차 검사 후, 필요하면 추가 검사를 실행하세요.",
                style = MaterialTheme.typography.bodyMedium
            )

            // URL 입력란
            OutlinedTextField(
                value = urlInput,
                enabled = !isBusy,
                onValueChange = { newValue ->
                    inputSource = InputSource.MANUAL
                    urlInput = newValue

                    selectedImageUri = null
                    qrDecodedValue = null
                    urlError = null
                    message = null
                    checkedUrl = null
                    additionalMessage = null
                    deepMessage = null
                    cloakingMessage = null
                },
                modifier = Modifier.fillMaxWidth().testTag("url-input"),
                label = {
                    Text("URL 입력")
                },
                placeholder = {
                    Text("https://example.com")
                },
                singleLine = true,
                isError = urlError != null,
                supportingText = {
                    urlError?.let { error ->
                        Text(error)
                    }
                },
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Uri,
                    imeAction = ImeAction.Done
                ),
                keyboardActions = KeyboardActions(
                    onDone = {
                        focusManager.clearFocus()
                    }
                )
            )

            // 이미지 선택 버튼
            OutlinedButton(
                onClick = {
                    focusManager.clearFocus()

                    imagePicker.launch(
                        PickVisualMediaRequest(
                            PickVisualMedia.ImageOnly
                        )
                    )
                },
                enabled = !isBusy,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = if (selectedImageUri == null) {
                        "QR 스크린샷 선택"
                    } else {
                        "다른 이미지 선택"
                    }
                )
            }

            // 이미지 선택 상태
            Text(
                text = if (selectedImageUri == null) {
                    "선택된 이미지가 없습니다."
                } else {
                    "QR 스크린샷 1장이 선택되었습니다."
                },
                style = MaterialTheme.typography.bodyMedium
            )

            OutlinedTextField(
                value = urlToCheck,
                onValueChange = {},
                readOnly = true,
                label = { Text("검사할 URL") },
                placeholder = { Text("URL을 입력하거나 QR 이미지를 선택하세요.") },
                modifier = Modifier.fillMaxWidth(),
            )

            if (isExtracting) {
                Text("QR에서 주소를 읽고 있습니다.")
            }

            // URL 검사 버튼
            Button(
                onClick = sendClick@{
                    // 버튼 상태가 화면에 반영되기 전의 연속 클릭도 방지합니다.
                    if (isBusy || isExtracting) {
                        return@sendClick
                    }

                    focusManager.clearFocus()
                    urlError = null
                    message = null
                    checkedUrl = null
                    additionalMessage = null
                    deepMessage = null
                    cloakingMessage = null

                    // 이번 요청으로 전송할 URL을 확정합니다.
                    val candidate = urlToCheck

                    when {
                        candidate.isBlank() -> {
                            urlError = "전송할 URL을 입력하거나 QR 이미지를 선택하세요."
                        }

                        !isBasicHttpUrl(candidate) -> {
                            urlError = "http:// 또는 https://로 시작하는 주소를 입력하세요."
                        }

                        Build.VERSION.SDK_INT >= 37 &&
                            ContextCompat.checkSelfPermission(
                                context,
                                Manifest.permission.ACCESS_LOCAL_NETWORK
                            ) != PackageManager.PERMISSION_GRANTED -> {
                            localNetworkPermissionLauncher.launch(
                                Manifest.permission.ACCESS_LOCAL_NETWORK
                            )
                        }

                        else -> {
                            isChecking = true

                            scope.launch {
                                try {
                                    val receipt = sendUrl(candidate)
                                    checkedUrl = receipt.url
                                    message = "${receipt.message}\n검사 URL: ${receipt.url}"

                                } catch (e: CancellationException) {
                                    // 화면 종료 등에 따른 취소는 오류로 표시하지 않습니다.
                                    throw e

                                } catch (e: SocketTimeoutException) {
                                    message = "서버 응답 시간이 초과되었습니다. 결과는 확인되지 않았습니다."

                                } catch (e: IOException) {
                                    message = e.message
                                        ?: "서버와 통신하지 못했습니다."

                                } catch (e: Exception) {
                                    message = "서버 응답을 처리하지 못했습니다."

                                } finally {
                                    isChecking = false
                                }
                            }
                        }
                    }
                },
                enabled = !isExtracting && !isBusy,
                modifier = Modifier.fillMaxWidth().testTag("scan-button")
            ) {
                Text(
                    text = if (isChecking) {
                        "1차 검사 중…"
                    } else {
                        "1차 검사"
                    }
                )
            }

            // 입력 확인 메시지
            message?.let { currentMessage ->
                if (checkedUrl != null) {
                    Text("1차 검사 결과", style = MaterialTheme.typography.titleMedium)
                }
                Text(
                    text = currentMessage,
                    modifier = Modifier.testTag("scan-result"),
                    style = MaterialTheme.typography.bodyMedium
                )
            }

            checkedUrl?.takeIf { it == urlToCheck }?.let { firstCheckedUrl ->
                OutlinedButton(
                    onClick = {
                        if (!isBusy && !isExtracting) {
                            isAdditionalChecking = true
                            additionalMessage = null
                            scope.launch {
                                try {
                                    additionalMessage = formatUrlModelResult(scanAdditional(firstCheckedUrl))
                                } catch (error: CancellationException) {
                                    throw error
                                } catch (error: SocketTimeoutException) {
                                    additionalMessage = "추가 검사 시간이 초과되었습니다. 추가 검사를 다시 눌러주세요."
                                } catch (error: IOException) {
                                    additionalMessage = "추가 검사 확인 불가: ${error.message ?: "서버와 통신하지 못했습니다."}"
                                } catch (error: Exception) {
                                    additionalMessage = "추가 검사 결과를 처리하지 못했습니다. 다시 시도해주세요."
                                } finally {
                                    isAdditionalChecking = false
                                }
                            }
                        }
                    },
                    enabled = !isBusy && !isExtracting,
                    modifier = Modifier.fillMaxWidth().testTag("additional-scan-button"),
                ) {
                    Text(if (isAdditionalChecking) "추가 검사 중…" else "추가 검사")
                }
                if (additionalMessage == null && !isAdditionalChecking) {
                    Text("추가 검사를 누르면 URL 문자열 모델로 분석합니다.", style = MaterialTheme.typography.bodySmall)
                }

                OutlinedButton(
                    onClick = {
                        if (!isBusy && !isExtracting) {
                            isDeepChecking = true
                            deepMessage = null
                            scope.launch {
                                try {
                                    deepMessage = formatDeepScanResult(scanDeep(firstCheckedUrl))
                                } catch (error: CancellationException) {
                                    throw error
                                } catch (error: SocketTimeoutException) {
                                    deepMessage = "정밀 검사 시간이 초과되었습니다. 정밀 검사를 다시 눌러주세요."
                                } catch (error: IOException) {
                                    deepMessage = "정밀 검사 확인 불가: ${error.message ?: "서버와 통신하지 못했습니다."}"
                                } catch (error: Exception) {
                                    deepMessage = "정밀 검사 결과를 처리하지 못했습니다. 다시 시도해주세요."
                                } finally {
                                    isDeepChecking = false
                                }
                            }
                        }
                    },
                    enabled = !isBusy && !isExtracting,
                    modifier = Modifier.fillMaxWidth().testTag("deep-scan-button"),
                ) {
                    Text(if (isDeepChecking) "정밀 검사 중… (최대 3분)" else "정밀 검사")
                }
                if (deepMessage == null && !isDeepChecking) {
                    Text(
                        "정밀 검사는 서버가 페이지를 직접 방문해 스크립트를 분석합니다. 1~3분 걸릴 수 있습니다.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }

                OutlinedButton(
                    onClick = cloakingClick@{
                        if (isBusy || isExtracting) {
                            return@cloakingClick
                        }

                        isCloakingChecking = true
                        cloakingMessage = null

                        scope.launch {
                            try {
                                val result = scanCloaking(firstCheckedUrl)
                                cloakingMessage = formatCloakingResult(result)
                            } catch (error: CancellationException) {
                                throw error
                            } catch (error: SocketTimeoutException) {
                                cloakingMessage =
                                    "클로킹 검사 시간이 초과되었습니다."
                            } catch (error: IOException) {
                                cloakingMessage =
                                    "클로킹 검사 확인 불가: " +
                                        (error.message ?: "서버와 통신하지 못했습니다.")
                            } catch (error: Exception) {
                                cloakingMessage =
                                    "클로킹 검사 결과를 처리하지 못했습니다."
                            } finally {
                                isCloakingChecking = false
                            }
                        }
                    },
                    enabled = !isBusy && !isExtracting,
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("cloaking-scan-button"),
                ) {
                    Text(
                        if (isCloakingChecking) {
                            "클로킹 검사 중…"
                        } else {
                            "Android 클로킹 검사"
                        }
                    )
                }

                if (cloakingMessage == null && !isCloakingChecking) {
                    Text(
                        text = "Android Chrome·WebView·검색 프로필을 반복 비교합니다.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }

            additionalMessage?.let { result ->
                Text(
                    text = result,
                    modifier = Modifier.testTag("additional-scan-result"),
                    style = MaterialTheme.typography.bodyMedium,
                )
            }

            deepMessage?.let { result ->
                Text(
                    text = result,
                    modifier = Modifier.testTag("deep-scan-result"),
                    style = MaterialTheme.typography.bodyMedium,
                )
            }

            cloakingMessage?.let { result ->
                Text(
                    text = result,
                    modifier = Modifier.testTag("cloaking-scan-result"),
                    style = MaterialTheme.typography.bodyMedium,
                )
            }

            Text(
                text = "위험 신호 미탐지는 안전을 보장하지 않습니다. 일부 검사가 실패하면 확인 불가로 표시됩니다.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

private fun isBasicHttpUrl(value: String): Boolean {
    if (value.isBlank()) {
        return false
    }

    // 주소 중간의 공백·줄바꿈 등은 허용하지 않음
    if (value.any { it.isWhitespace() || it.isISOControl() }) {
        return false
    }

    return runCatching {
        val uri = Uri.parse(value)

        val hasSupportedScheme =
            uri.scheme.equals("http", ignoreCase = true) ||
            uri.scheme.equals("https", ignoreCase = true)

        val hasHost = !uri.host.isNullOrBlank()

        hasSupportedScheme && hasHost
    }.getOrDefault(false)
}
