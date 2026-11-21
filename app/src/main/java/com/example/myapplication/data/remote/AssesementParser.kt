package com.example.myapplication.data.remote

import com.example.myapplication.ui.scan.Assessment
import com.example.myapplication.ui.scan.CheckDetail
import com.example.myapplication.ui.scan.CheckItem
import com.example.myapplication.ui.scan.CheckStatus
import com.example.myapplication.ui.scan.PageInfo
import org.json.JSONObject

/**
 * 서버 응답의 "assessment" 객체를 화면 모델로 바꿉니다.
 * /api/scan 응답과 /api/scan/<id> 응답 모두 같은 형식이라 이 함수 하나로 처리합니다.
 *
 * {
 *   "verdict": "DETECTED" | "CLEAN" | "FAILED",
 *   "checks": [{"key", "label", "status", "summary", "details": [{"label", "value"}]}],
 *   "page": {"visit", "final_url"}   // 추가 검사에만, 없을 수 있음
 * }
 */
object AssessmentParser {

    fun parse(assessment: JSONObject?): Assessment? {
        if (assessment == null) return null
        val checks = assessment.optJSONArray("checks")
        val items = buildList {
            if (checks != null) {
                for (i in 0 until checks.length()) {
                    val c = checks.optJSONObject(i) ?: continue
                    add(parseCheck(c))
                }
            }
        }
        return Assessment(
            verdict = CheckStatus.fromServer(assessment.optString("verdict")),
            items = items,
            page = assessment.optJSONObject("page")?.let { p ->
                PageInfo(
                    visit = p.textOrNull("visit"),
                    finalUrl = p.textOrNull("final_url"),
                )
            },
        )
    }

    private fun parseCheck(c: JSONObject): CheckItem {
        val details = c.optJSONArray("details")
        return CheckItem(
            id = c.optString("key"),
            name = c.optString("label"),
            summary = c.optString("summary"),
            status = CheckStatus.fromServer(c.optString("status")),
            details = buildList {
                if (details != null) {
                    for (i in 0 until details.length()) {
                        val d = details.optJSONObject(i) ?: continue
                        add(CheckDetail(d.optString("label"), d.optString("value")))
                    }
                }
            },
        )
    }

    private fun JSONObject.textOrNull(key: String): String? =
        if (!has(key) || isNull(key)) null else optString(key).ifBlank { null }
}