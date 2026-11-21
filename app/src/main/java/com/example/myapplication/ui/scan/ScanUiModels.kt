package com.example.myapplication.ui.scan

/*
 * 화면에서만 쓰는 데이터 모델입니다.
 * 서버 verdict.py의 assessment를 AssessmentParser로 이 모델로 바꿔서 화면에 넘깁니다.
 */

/**
 * 검사 한 개의 상태이자 종합 판정. 서버 verdict.py와 같은 세 값입니다.
 * - DETECTED : 피싱 의심 (빨강)
 * - CLEAN    : 위험 신호 없음 (파랑)
 * - FAILED   : 검사 실패 (회색)
 */
enum class CheckStatus(val label: String) {
    DETECTED("피싱 의심"),
    CLEAN("위험 신호 없음"),
    FAILED("검사 실패");

    companion object {
        // 서버 값 → 상태. 모르는 값이 오면 검사 실패로 취급합니다.
        fun fromServer(value: String?): CheckStatus = when (value?.trim()?.uppercase()) {
            "DETECTED" -> DETECTED
            "CLEAN" -> CLEAN
            else -> FAILED
        }
    }
}

// 더보기에서 보이는 "항목명 / 값" 한 줄
data class CheckDetail(val label: String, val value: String)

// 검사 한 개 (LinkShield, URL 모델 등)
data class CheckItem(
    val id: String,
    val name: String,
    val summary: String,
    val status: CheckStatus,
    val details: List<CheckDetail> = emptyList(),
)

// 추가 검사에서 페이지를 방문한 결과
data class PageInfo(val visit: String?, val finalUrl: String?)

// 서버 assessment 하나 (1차 검사 또는 추가 검사)
data class Assessment(
    val verdict: CheckStatus,
    val items: List<CheckItem>,
    val page: PageInfo? = null,
)

// 추가 검사 진행 상태
enum class ExtraState { IDLE, RUNNING, DONE, FAILED }

data class StatusCounts(val detected: Int, val clean: Int, val failed: Int) {
    val total: Int get() = detected + clean + failed
}

fun List<CheckItem>.counts() = StatusCounts(
    detected = count { it.status == CheckStatus.DETECTED },
    clean = count { it.status == CheckStatus.CLEAN },
    failed = count { it.status == CheckStatus.FAILED },
)

/**
 * 1차 판정과 추가 검사 판정을 합친 최종 판정. verdict.py의 decide()와 같은 규칙입니다.
 * 하나라도 DETECTED → DETECTED, 아니면 하나라도 CLEAN → CLEAN, 모두 FAILED → FAILED
 */
fun combineVerdict(vararg verdicts: CheckStatus?): CheckStatus {
    val known = verdicts.filterNotNull()
    return when {
        CheckStatus.DETECTED in known -> CheckStatus.DETECTED
        CheckStatus.CLEAN in known -> CheckStatus.CLEAN
        else -> CheckStatus.FAILED
    }
}
