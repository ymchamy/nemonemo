package com.example.myapplication.ui.scan

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.myapplication.R

// 시안 색상. 피싱 의심은 빨강, 위험 신호 없음은 파랑, 검사 실패는 회색.
internal object Palette {
    val Background = Color(0xFFF6F7F9)
    val Surface = Color.White
    val Border = Color(0xFFE3E5E9)
    val ButtonBorder = Color(0xFFC9CCD2)
    val Divider = Color(0xFFEEF0F2)
    val Text = Color(0xFF1B1C1F)
    val TextSub = Color(0xFF5B5F66)
    val TextMid = Color(0xFF44474E)
    val Dashed = Color(0xFFB9C0CB)

    val Blue = Color(0xFF174EA6)
    val BlueDark = Color(0xFF0B3A82)
    val BlueText = Color(0xFF0A2A5E)
    val BlueBg = Color(0xFFE8F0FC)
    val BlueBorder = Color(0xFFB9CDF0)
    val BlueLine = Color(0xFF9DB8E6)
    val BluePill = Color(0xFFE3ECFA)
    val BlueSubtitle = Color(0xFFDCE6F8)
    val BlueDisabled = Color(0xFFC8D3E6)
    val BlueDisabledText = Color(0xFF3A4252)

    val Red = Color(0xFFB3261E)
    val RedDark = Color(0xFF8C1D18)
    val RedText = Color(0xFF410E0B)
    val RedBg = Color(0xFFFCEAE8)
    val RedBorder = Color(0xFFF2B8B5)
    val RedLine = Color(0xFFE0A39E)
    val RedRow = Color(0xFFFDF3F2)

    val Gray = Color(0xFF5B5F66)
    val GrayBg = Color(0xFFECEDEF)
    val GrayBorder = Color(0xFFD5D8DD)
    val GrayDark = Color(0xFF2F3237)
}

internal const val DISCLAIMER =
    "위험 신호 미탐지는 안전을 보장하지 않습니다. 일부 검사가 실패하면 검사 실패로 표시됩니다."

@Composable
fun AppLogo(modifier: Modifier = Modifier) {
    Image(
        painter = painterResource(R.drawable.logo_full),
        contentDescription = "네모든",
        modifier = modifier.height(34.dp),
    )
}

@Composable
internal fun PrimaryButton(
    title: String,
    subtitle: String?,
    enabled: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(
            containerColor = Palette.Blue,
            contentColor = Color.White,
            disabledContainerColor = Palette.BlueDisabled,
            disabledContentColor = Palette.BlueDisabledText,
        ),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp),
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(title, fontSize = 16.sp, fontWeight = FontWeight.Bold)
            if (subtitle != null) {
                Text(
                    text = subtitle,
                    fontSize = 12.sp,
                    color = if (enabled) Palette.BlueSubtitle else Palette.BlueDisabledText,
                )
            }
        }
    }
}

@Composable
internal fun SurfaceCard(
    modifier: Modifier = Modifier,
    spacing: Dp = 10.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .background(Palette.Surface, RoundedCornerShape(16.dp))
            .border(1.dp, Palette.Border, RoundedCornerShape(16.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(spacing),
        content = content,
    )
}

@Composable
internal fun StatusPill(status: CheckStatus) {
    val (background, foreground) = when (status) {
        CheckStatus.DETECTED -> Palette.Red to Color.White
        CheckStatus.CLEAN -> Palette.BluePill to Palette.Blue
        CheckStatus.FAILED -> Palette.GrayBg to Palette.TextMid
    }
    Text(
        text = status.label,
        fontSize = 13.sp,
        fontWeight = FontWeight.Bold,
        color = foreground,
        maxLines = 1,
        modifier = Modifier
            .background(background, RoundedCornerShape(50))
            .padding(horizontal = 10.dp, vertical = 4.dp),
    )
}

// QR 선택 영역의 점선 테두리
internal fun Modifier.dashedBorder(color: Color, cornerRadius: Dp, strokeWidth: Dp = 2.dp) =
    drawWithContent {
        drawContent()
        val w = strokeWidth.toPx()
        drawRoundRect(
            color = color,
            topLeft = Offset(w / 2, w / 2),
            size = Size(size.width - w, size.height - w),
            cornerRadius = CornerRadius(cornerRadius.toPx()),
            style = Stroke(
                width = w,
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(10.dp.toPx(), 8.dp.toPx())),
            ),
        )
    }
