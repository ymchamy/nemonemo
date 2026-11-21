package com.example.myapplication.ui.scan

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.QuestionMark
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// 추가 검사에서 실행하는 검사 이름. 버튼 설명과 진행 상황 카드에 쓰입니다.
private val EXTRA_CHECK_NAMES = listOf("URL 모델", "JS 정적 분석", "JS 동적 분석", "클로킹 검사")

/**
 * 결과 화면: 1차 결과 → 추가 검사 중 → 최종 결과
 *
 * @param url         검사한 주소
 * @param verdict     종합 판정. 추가 검사 전에는 1차 assessment의 verdict,
 *                    추가 검사 후에는 combineVerdict(1차 verdict, 추가 verdict)를 넘깁니다.
 * @param firstItems  1차 검사 항목 (LinkShield, Google Web Risk, APIVoid)
 * @param extraItems  추가 검사 항목 (URL 모델, JS 정적·동적, 클로킹). 아직 없으면 null
 * @param pageInfo    추가 검사의 페이지 방문 정보. 없으면 null
 * @param extraState  추가 검사 진행 상태
 * @param extraProgress URL 모델·JS 정적·동적 분석·클로킹 검사의 개별 진행 상태
 * @param extraError  추가 검사 실패 문구 (extraState가 FAILED일 때)
 */
@Composable
fun ResultScreen(
    url: String,
    verdict: CheckStatus,
    firstItems: List<CheckItem>,
    extraItems: List<CheckItem>?,
    pageInfo: PageInfo?,
    extraState: ExtraState,
    extraProgress: List<ExtraProgressItem> = emptyList(),
    extraError: String?,
    onNewScan: () -> Unit,
    onStartExtra: () -> Unit,
) {
    // 더보기 상태는 화면 안에서 관리합니다. 검사 주소가 바뀌면 초기화돼요.
    var showDetails by rememberSaveable(url) { mutableStateOf(false) }
    var expandedIds by rememberSaveable(url) { mutableStateOf(listOf<String>()) }

    val allItems = firstItems + extraItems.orEmpty()
    val counts = allItems.counts()
    val running = extraState == ExtraState.RUNNING

    Scaffold(containerColor = Palette.Background) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .consumeWindowInsets(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(start = 16.dp, end = 16.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            AppLogo(Modifier.padding(start = 4.dp, top = 20.dp))

            UrlSummaryCard(url = url, enabled = !running, onNewScan = onNewScan)

            VerdictCard(verdict = verdict, counts = counts, extraState = extraState)

            when (extraState) {
                ExtraState.IDLE -> PrimaryButton(
                    title = "추가 검사 실행",
                    subtitle = EXTRA_CHECK_NAMES.joinToString(" · "),
                    enabled = true,
                    onClick = onStartExtra,
                    modifier = Modifier.testTag("additional-scan-button"),
                )

                ExtraState.RUNNING -> {
                    ExtraProgressCard(extraProgress)
                    PrimaryButton(title = "추가 검사 중…", subtitle = null, enabled = false, onClick = {})
                }

                ExtraState.FAILED -> {
                    Text(
                        text = extraError ?: "추가 검사를 완료하지 못했습니다.",
                        fontSize = 14.sp,
                        lineHeight = 21.sp,
                        color = Palette.RedDark,
                        modifier = Modifier
                            .padding(horizontal = 4.dp)
                            .testTag("additional-scan-error"),
                    )
                    PrimaryButton(
                        title = "추가 검사 다시 실행",
                        subtitle = EXTRA_CHECK_NAMES.joinToString(" · "),
                        enabled = true,
                        onClick = onStartExtra,
                        modifier = Modifier.testTag("additional-scan-button"),
                    )
                }

                ExtraState.DONE -> Unit
            }

            if (!running) {
                DetailsToggle(
                    label = when {
                        showDetails -> "접기"
                        verdict == CheckStatus.DETECTED -> "어디서 탐지됐는지 보기"
                        else -> "검사별 결과 보기"
                    },
                    expanded = showDetails,
                    onClick = { showDetails = !showDetails },
                )

                AnimatedVisibility(visible = showDetails) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "검사 항목을 누르면 세부 결과를 볼 수 있어요.",
                            fontSize = 12.sp,
                            color = Palette.TextSub,
                            modifier = Modifier.padding(horizontal = 4.dp),
                        )
                        val toggle: (String) -> Unit = { id ->
                            expandedIds = if (id in expandedIds) expandedIds - id else expandedIds + id
                        }
                        SectionTitle("1차 검사 · 외부 평판 조회")
                        CheckList(firstItems, null, expandedIds, toggle)
                        if (extraItems != null) {
                            SectionTitle("추가 검사 · 모델·페이지·클로킹 분석")
                            CheckList(extraItems, pageInfo, expandedIds, toggle)
                        }
                    }
                }
            }

            Text(
                text = DISCLAIMER,
                fontSize = 12.sp,
                lineHeight = 18.sp,
                color = Palette.TextSub,
                modifier = Modifier.padding(horizontal = 4.dp, vertical = 4.dp),
            )
        }
    }
}

// ---------- 판정 카드 ----------

private data class Tone(
    val background: Color,
    val border: Color,
    val accent: Color,
    val title: Color,
    val body: Color,
    val line: Color,
    val icon: ImageVector,
)

private fun toneOf(verdict: CheckStatus) = when (verdict) {
    CheckStatus.DETECTED -> Tone(
        Palette.RedBg, Palette.RedBorder, Palette.Red, Palette.RedDark,
        Palette.RedText, Palette.RedLine, Icons.Rounded.Warning,
    )
    CheckStatus.CLEAN -> Tone(
        Palette.BlueBg, Palette.BlueBorder, Palette.Blue, Palette.BlueDark,
        Palette.BlueText, Palette.BlueLine, Icons.Rounded.VerifiedUser,
    )
    CheckStatus.FAILED -> Tone(
        Palette.GrayBg, Palette.GrayBorder, Palette.Gray, Palette.GrayDark,
        Palette.GrayDark, Palette.GrayBorder, Icons.Rounded.QuestionMark,
    )
}

@Composable
private fun VerdictCard(verdict: CheckStatus, counts: StatusCounts, extraState: ExtraState) {
    val tone = toneOf(verdict)
    val running = extraState == ExtraState.RUNNING
    val done = extraState == ExtraState.DONE

    val title = verdict.label
    val label = when {
        done -> "최종 결과"
        running -> "1차 결과 (확정 전)"
        else -> "1차 검사 결과"
    }
    val description = when {
        running -> "추가 검사 결과가 나오면 판정이 바뀔 수 있어요."
        verdict == CheckStatus.DETECTED ->
            "검사 ${counts.total}개 중 ${counts.detected}개에서 위험 신호가 나왔어요. 링크를 열지 않는 것을 권장해요."
        verdict == CheckStatus.FAILED ->
            "검사를 완료하지 못했어요. 잠시 후 다시 시도해 주세요."
        done ->
            "확인한 검사 ${counts.clean}개 모두에서 위험 신호가 나오지 않았어요. 다만 안전을 보장하지는 않으니 개인정보 입력은 조심하세요."
        else ->
            "외부 평판 조회에서는 위험 신호가 없었어요. 새로 만든 피싱 사이트는 아직 목록에 없을 수 있으니 추가 검사를 권장해요."
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(tone.background, RoundedCornerShape(20.dp))
            .border(1.dp, tone.border, RoundedCornerShape(20.dp))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        StageIndicator(extraState, tone)

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .background(tone.accent, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(tone.icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(30.dp))
            }
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(label, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = tone.title)
                Text(
                    text = title,
                    fontSize = 30.sp,
                    lineHeight = 35.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = tone.title,
                    modifier = Modifier.testTag("verdict-title"),
                )
            }
        }

        Text(description, fontSize = 15.sp, lineHeight = 23.sp, color = tone.body)

        if (!running) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                CountBox(CheckStatus.DETECTED.label, counts.detected, Palette.Red, Modifier.weight(1f))
                CountBox(CheckStatus.CLEAN.label, counts.clean, Palette.Blue, Modifier.weight(1f))
                CountBox(CheckStatus.FAILED.label, counts.failed, Palette.Gray, Modifier.weight(1f))
            }
        }
    }
}

private enum class StepIcon { DONE, RUNNING, PENDING }

@Composable
private fun StageIndicator(extraState: ExtraState, tone: Tone) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        StepLabel("1차 검사", StepIcon.DONE, tone)
        Box(
            Modifier
                .width(16.dp)
                .height(2.dp)
                .background(tone.line),
        )
        when (extraState) {
            ExtraState.IDLE -> StepLabel("추가 검사 전", StepIcon.PENDING, tone)
            ExtraState.RUNNING -> StepLabel("추가 검사 중", StepIcon.RUNNING, tone)
            ExtraState.FAILED -> StepLabel("추가 검사 실패", StepIcon.PENDING, tone)
            ExtraState.DONE -> StepLabel("추가 검사", StepIcon.DONE, tone)
        }
        if (extraState == ExtraState.DONE) {
            Spacer(Modifier.weight(1f))
            Text("모든 검사 완료", fontSize = 12.sp, color = tone.body)
        }
    }
}

@Composable
private fun StepLabel(text: String, icon: StepIcon, tone: Tone) {
    val active = icon != StepIcon.PENDING
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        when (icon) {
            StepIcon.DONE -> Icon(
                Icons.Rounded.Check, contentDescription = null,
                tint = tone.title, modifier = Modifier.size(14.dp),
            )
            StepIcon.RUNNING -> CircularProgressIndicator(
                modifier = Modifier.size(12.dp), strokeWidth = 2.dp, color = tone.title,
            )
            StepIcon.PENDING -> Icon(
                Icons.Rounded.RadioButtonUnchecked, contentDescription = null,
                tint = Palette.TextSub, modifier = Modifier.size(14.dp),
            )
        }
        Text(
            text = text,
            fontSize = 12.sp,
            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
            color = if (active) tone.title else Palette.TextMid,
        )
    }
}

@Composable
private fun CountBox(label: String, count: Int, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .background(Palette.Surface, RoundedCornerShape(12.dp))
            .border(1.dp, Palette.Divider, RoundedCornerShape(12.dp))
            .padding(horizontal = 8.dp, vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        Text("$count", fontSize = 22.sp, fontWeight = FontWeight.ExtraBold, color = color)
        Text(label, fontSize = 12.sp, color = Palette.TextMid)
    }
}

// ---------- 결과 화면 부품 ----------

@Composable
private fun UrlSummaryCard(url: String, enabled: Boolean, onNewScan: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Palette.Surface, RoundedCornerShape(16.dp))
            .border(1.dp, Palette.Border, RoundedCornerShape(16.dp))
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("검사한 URL", fontSize = 12.sp, color = Palette.TextSub)
            Text(
                text = url,
                fontSize = 16.sp,
                fontWeight = FontWeight.Medium,
                color = Palette.Text,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        OutlinedButton(
            onClick = onNewScan,
            enabled = enabled,
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, Palette.ButtonBorder),
            contentPadding = PaddingValues(horizontal = 14.dp),
            modifier = Modifier
                .heightIn(min = 44.dp)
                .testTag("new-scan-button"),
        ) {
            Text("새 검사", fontSize = 14.sp, color = Palette.Text)
        }
    }
}

@Composable
private fun ExtraProgressCard(progress: List<ExtraProgressItem>) {
    val rows = progress.ifEmpty {
        EXTRA_CHECK_NAMES.mapIndexed { index, name ->
            ExtraProgressItem("extra-$index", name, ExtraState.RUNNING)
        }
    }
    SurfaceCard(spacing = 0.dp) {
        Text(
            "추가 검사 진행 상황",
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            color = Palette.TextMid,
            modifier = Modifier.padding(bottom = 4.dp),
        )
        rows.forEach { item ->
            Row(
                modifier = Modifier
                    .heightIn(min = 44.dp)
                    .semantics(mergeDescendants = true) {}
                    .testTag("extra-progress-${item.id}"),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                when (item.state) {
                    ExtraState.RUNNING -> CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        strokeWidth = 2.dp,
                        color = Palette.Blue,
                    )
                    ExtraState.DONE -> Icon(
                        Icons.Rounded.Check,
                        contentDescription = null,
                        tint = Palette.Blue,
                        modifier = Modifier.size(18.dp),
                    )
                    ExtraState.FAILED -> Icon(
                        Icons.Rounded.Warning,
                        contentDescription = null,
                        tint = Palette.Gray,
                        modifier = Modifier.size(18.dp),
                    )
                    ExtraState.IDLE -> Icon(
                        Icons.Rounded.RadioButtonUnchecked,
                        contentDescription = null,
                        tint = Palette.TextSub,
                        modifier = Modifier.size(18.dp),
                    )
                }
                Text(
                    item.name,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium,
                    color = Palette.Text,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = when (item.state) {
                        ExtraState.IDLE -> "대기"
                        ExtraState.RUNNING -> "분석 중"
                        ExtraState.DONE -> "완료"
                        ExtraState.FAILED -> "확인 불가"
                    },
                    fontSize = 13.sp,
                    color = Palette.TextMid,
                )
            }
        }
    }
}

@Composable
private fun DetailsToggle(label: String, expanded: Boolean, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, Palette.ButtonBorder),
        colors = ButtonDefaults.outlinedButtonColors(containerColor = Palette.Surface),
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 52.dp)
            .testTag("details-toggle"),
    ) {
        Text(label, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
        Spacer(Modifier.width(6.dp))
        Icon(
            Icons.Rounded.ExpandMore,
            contentDescription = null,
            tint = Palette.Text,
            modifier = Modifier
                .size(20.dp)
                .rotate(if (expanded) 180f else 0f),
        )
    }
}

@Composable
private fun SectionTitle(text: String) {
    Text(
        text = text,
        fontSize = 13.sp,
        fontWeight = FontWeight.Bold,
        color = Palette.TextMid,
        modifier = Modifier.padding(start = 4.dp, top = 4.dp),
    )
}

@Composable
private fun CheckList(
    items: List<CheckItem>,
    pageInfo: PageInfo?,
    expandedIds: List<String>,
    onToggle: (String) -> Unit,
) {
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Palette.Surface)
            .border(1.dp, Palette.Border, shape),
    ) {
        if (pageInfo != null) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Palette.Background)
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                pageInfo.visit?.let { Text(it, fontSize = 13.sp, color = Palette.TextMid) }
                pageInfo.finalUrl?.let { Text("최종 URL: $it", fontSize = 13.sp, color = Palette.TextMid) }
            }
        }
        items.forEachIndexed { index, item ->
            if (index > 0 || pageInfo != null) HorizontalDivider(color = Palette.Divider)
            CheckRow(
                item = item,
                expanded = item.id in expandedIds,
                onToggle = { onToggle(item.id) },
            )
        }
    }
}

@Composable
private fun CheckRow(item: CheckItem, expanded: Boolean, onToggle: () -> Unit) {
    val danger = item.status == CheckStatus.DETECTED
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(if (danger) Palette.RedRow else Color.Transparent),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(
                    onClickLabel = if (expanded) "세부 결과 접기" else "세부 결과 보기",
                    role = Role.Button,
                    onClick = onToggle,
                )
                .heightIn(min = 64.dp)
                .padding(start = 16.dp, end = 12.dp, top = 12.dp, bottom = 12.dp)
                .testTag("check-${item.id}"),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(item.name, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Palette.Text)
                Text(item.summary, fontSize = 13.sp, color = Palette.TextSub)
            }
            StatusPill(item.status)
            Icon(
                Icons.Rounded.ExpandMore,
                contentDescription = null,
                tint = Palette.TextSub,
                modifier = Modifier
                    .size(20.dp)
                    .rotate(if (expanded) 180f else 0f),
            )
        }
        AnimatedVisibility(visible = expanded) {
            Column(
                modifier = Modifier
                    .padding(start = 16.dp, end = 16.dp, bottom = 14.dp)
                    .fillMaxWidth()
                    .background(
                        if (danger) Palette.Surface else Palette.Background,
                        RoundedCornerShape(12.dp),
                    )
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                item.details.forEach { detail ->
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = detail.label,
                            fontSize = 13.sp,
                            lineHeight = 19.sp,
                            color = Palette.TextSub,
                            modifier = Modifier.width(84.dp),
                        )
                        Text(
                            text = detail.value,
                            fontSize = 13.sp,
                            lineHeight = 19.sp,
                            color = Palette.Text,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }
        }
    }
}

// ---------- 미리보기 ----------

@Preview(showBackground = true, heightDp = 1400)
@Composable
private fun ResultScreenPreview() {
    ResultScreen(
        url = "https://naver.com",
        verdict = CheckStatus.DETECTED,
        firstItems = listOf(
            CheckItem("linkshield", "LinkShield", "위험 점수 0", CheckStatus.CLEAN,
                listOf(CheckDetail("위험 점수", "0"), CheckDetail("도메인", "미탐지"))),
            CheckItem("webrisk", "Google Web Risk", "위협 목록에서 미탐지", CheckStatus.CLEAN),
            CheckItem("apivoid", "APIVoid", "응답을 받지 못했어요", CheckStatus.FAILED),
        ),
        extraItems = listOf(
            CheckItem("url_model", "URL 모델", "입력 URL 79.83% · 기준 50%", CheckStatus.DETECTED,
                listOf(CheckDetail("입력 URL", "피싱 점수 79.83% · 위험 (기준 50%)"))),
            CheckItem("static_js", "JS 정적 분석", "최고 36.30% · 기준 66%", CheckStatus.CLEAN),
        ),
        pageInfo = PageInfo("페이지 방문 완료 (HTTP 200) · 리다이렉트 3회", "https://m.naver.com/"),
        extraState = ExtraState.DONE,
        extraError = null,
        onNewScan = {},
        onStartExtra = {},
    )
}
