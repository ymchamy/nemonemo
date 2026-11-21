package com.example.myapplication.ui.scan

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * 입력 화면: URL 직접 입력 또는 QR 스크린샷 선택 → 1차 검사
 *
 * @param urlInput      입력란에 보이는 값
 * @param urlToCheck    실제로 검사할 주소 (직접 입력값 또는 QR에서 읽은 값)
 * @param isQrInput     지금 QR 이미지로 입력 중인지
 * @param hasSelectedImage QR 이미지를 한 장이라도 골랐는지 (버튼 문구용)
 * @param urlError      입력 오류 또는 QR 인식 오류
 * @param notice        서버 오류, 권한 안내 등
 */
@Composable
fun InputScreen(
    urlInput: String,
    urlToCheck: String,
    isQrInput: Boolean,
    hasSelectedImage: Boolean,
    isExtracting: Boolean,
    isChecking: Boolean,
    urlError: String?,
    notice: String?,
    onUrlChange: (String) -> Unit,
    onClearUrl: () -> Unit,
    onPickImage: () -> Unit,
    onStartScan: () -> Unit,
) {
    val focusManager = LocalFocusManager.current
    val busy = isChecking || isExtracting

    Scaffold(
        containerColor = Palette.Background,
        bottomBar = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Palette.Background)
                    .navigationBarsPadding()
                    .imePadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                PrimaryButton(
                    title = if (isChecking) "1차 검사 중…" else "1차 검사",
                    subtitle = "LinkShield · Google Web Risk · APIVoid",
                    enabled = !busy,
                    onClick = {
                        focusManager.clearFocus()
                        onStartScan()
                    },
                    modifier = Modifier.testTag("scan-button"),
                )
                Text(
                    text = "입력한 주소는 검사 서버로 전송돼요. 링크는 검사가 끝날 때까지 열지 마세요.",
                    fontSize = 12.sp,
                    lineHeight = 18.sp,
                    color = Palette.TextSub,
                    modifier = Modifier.padding(horizontal = 4.dp),
                )
            }
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .consumeWindowInsets(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Column(
                modifier = Modifier.padding(start = 4.dp, top = 20.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                AppLogo()
                Text(
                    text = "링크를 직접 입력하거나 QR 코드가 담긴 스크린샷을 골라주세요.",
                    fontSize = 14.sp,
                    lineHeight = 21.sp,
                    color = Palette.TextMid,
                )
            }

            // URL 직접 입력
            SurfaceCard {
                Text("URL 직접 입력", fontSize = 14.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
                val manualError = urlError.takeIf { !isQrInput }
                OutlinedTextField(
                    value = urlInput,
                    onValueChange = onUrlChange,
                    enabled = !isChecking,
                    singleLine = true,
                    placeholder = { Text("https://example.com") },
                    leadingIcon = { Icon(Icons.Rounded.Link, contentDescription = null) },
                    trailingIcon = {
                        if (urlInput.isNotEmpty()) {
                            IconButton(onClick = onClearUrl) {
                                Icon(Icons.Rounded.Close, contentDescription = "입력 지우기")
                            }
                        }
                    },
                    isError = manualError != null,
                    supportingText = { Text(manualError ?: "http:// 또는 https://로 시작하는 주소") },
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Uri,
                        imeAction = ImeAction.Done,
                    ),
                    keyboardActions = KeyboardActions(onDone = { focusManager.clearFocus() }),
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Palette.Blue,
                        focusedContainerColor = Palette.Surface,
                        unfocusedContainerColor = Palette.Surface,
                    ),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("url-input"),
                )
            }

            // "또는" 구분선
            Row(
                modifier = Modifier.padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                HorizontalDivider(Modifier.weight(1f), color = Palette.GrayBorder)
                Text("또는", fontSize = 13.sp, color = Palette.TextSub)
                HorizontalDivider(Modifier.weight(1f), color = Palette.GrayBorder)
            }

            // QR 스크린샷 선택
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(16.dp))
                    .background(Palette.Surface)
                    .dashedBorder(Palette.Dashed, cornerRadius = 16.dp)
                    .clickable(enabled = !isChecking, role = Role.Button) {
                        focusManager.clearFocus()
                        onPickImage()
                    }
                    .padding(horizontal = 16.dp, vertical = 22.dp)
                    .testTag("qr-button"),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(52.dp)
                        .background(Palette.BlueBg, RoundedCornerShape(14.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Rounded.QrCode2,
                        contentDescription = null,
                        tint = Palette.Blue,
                        modifier = Modifier.size(28.dp),
                    )
                }
                Text(
                    text = if (hasSelectedImage) "다른 이미지 선택" else "QR 스크린샷 선택",
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = Palette.Text,
                )
                Text("갤러리에서 고르면 주소를 자동으로 읽어요", fontSize = 13.sp, color = Palette.TextSub)
            }

            // 검사할 URL 미리보기
            SurfaceCard(spacing = 4.dp) {
                Text("검사할 URL", fontSize = 12.sp, color = Palette.TextSub)
                Text(
                    text = urlToCheck.ifBlank { "URL을 입력하거나 QR 이미지를 선택하세요." },
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (urlToCheck.isBlank()) Palette.TextSub else Palette.Text,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.testTag("url-to-check"),
                )
                val qrError = urlError.takeIf { isQrInput }
                val source = when {
                    isExtracting -> "QR에서 주소를 읽고 있어요…"
                    qrError != null -> qrError
                    isQrInput && urlToCheck.isNotBlank() -> "QR에서 읽은 주소"
                    !isQrInput && urlToCheck.isNotBlank() -> "직접 입력한 주소"
                    else -> null
                }
                source?.let {
                    Text(
                        text = it,
                        fontSize = 12.sp,
                        color = if (qrError != null) Palette.Red else Palette.TextSub,
                    )
                }
            }

            // 서버 오류, 권한 안내 등
            notice?.let {
                Text(
                    text = it,
                    fontSize = 14.sp,
                    lineHeight = 21.sp,
                    color = Palette.GrayDark,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Palette.GrayBg, RoundedCornerShape(12.dp))
                        .padding(14.dp)
                        .testTag("scan-notice"),
                )
            }

            Spacer(Modifier.height(8.dp))
        }
    }
}

@Preview(showBackground = true, heightDp = 844)
@Composable
private fun InputScreenPreview() {
    InputScreen(
        urlInput = "https://naver.com",
        urlToCheck = "https://naver.com",
        isQrInput = false,
        hasSelectedImage = false,
        isExtracting = false,
        isChecking = false,
        urlError = null,
        notice = null,
        onUrlChange = {},
        onClearUrl = {},
        onPickImage = {},
        onStartScan = {},
    )
}
