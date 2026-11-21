"""종합 판정 규칙.

판정 기준을 바꿀 때는 이 파일만 수정한다. 앱은 여기서 만든 assessment를 그대로 표시한다.

상태는 세 가지뿐이고, 검사 한 개의 상태와 종합 판정에 같은 값을 쓴다.
- DETECTED : 피싱 의심 (빨강)
- CLEAN    : 위험 신호 없음 (파랑, 안전을 보장하지 않음)
- FAILED   : 검사 실패 (회색)

종합 판정
- 검사 중 하나라도 DETECTED면 DETECTED
- DETECTED가 없고 하나라도 CLEAN이면 CLEAN
- 모두 FAILED이거나 검사가 하나도 없으면 FAILED

아직 구현되지 않은 검사(결과가 None)는 목록에 넣지 않는다.

assessment 형식
{
  "verdict": "DETECTED" | "CLEAN" | "FAILED",
  "detected_count": int, "clean_count": int, "failed_count": int,
  "checks": [
    {"key": "linkshield", "label": "LinkShield", "status": "CLEAN",
     "summary": "위험 점수 0",
     "details": [{"label": "위험 점수", "value": "0"}, ...]}
  ],
  "page": {"visit": "페이지 방문 완료 (HTTP 200) · 리다이렉트 3회",
           "final_url": "https://m.naver.com/"}        # 추가 검사에만, 정보가 있을 때만
}
"""

DETECTED = "DETECTED"
CLEAN = "CLEAN"
FAILED = "FAILED"


# ---------- 공통 ----------

def _check(key, label, status, summary, details=()):
    return {
        "key": key,
        "label": label,
        "status": status,
        "summary": summary,
        "details": [{"label": k, "value": v} for k, v in details],
    }


def _failed(key, label, summary="검사 결과를 확인하지 못했어요"):
    return _check(key, label, FAILED, summary, [("상태", "검사 실패")])


def decide(checks, page=None):
    statuses = [c["status"] for c in checks]
    if DETECTED in statuses:
        verdict = DETECTED
    elif CLEAN in statuses:
        verdict = CLEAN
    else:
        verdict = FAILED

    assessment = {
        "verdict": verdict,
        "detected_count": statuses.count(DETECTED),
        "clean_count": statuses.count(CLEAN),
        "failed_count": statuses.count(FAILED),
        "checks": checks,
    }
    if page:
        assessment["page"] = page
    return assessment


def _flag(value):
    if value is True:
        return "탐지"
    if value is False:
        return "미탐지"
    return "미확인"


def _is_number(value):
    return type(value) in (int, float)


def _pct(value):
    """0.7983 → '79.83%', 0.5 → '50%'"""
    p = value * 100
    if abs(p - round(p)) < 0.005:
        return f"{round(p)}%"
    return f"{p:.2f}%"


def _text(value):
    return "미확인" if value is None else str(value)


# ---------- 1차 검사: 외부 평판 API ----------

def _linkshield(result):
    key, label = "linkshield", "LinkShield"
    if result.get("status") != "OK":
        return _failed(key, label, "응답을 받지 못했어요")
    data = result.get("data") or {}
    domain, url, ai = data.get("domain_flagged"), data.get("url_flagged"), data.get("ai_flagged")
    flags = (domain, url, ai)
    if all(flag is None for flag in flags):
        return _failed(key, label)

    status = DETECTED if any(flag is True for flag in flags) else CLEAN
    score = _text(data.get("risk_score"))
    details = [
        ("위험 점수", score),
        ("도메인", _flag(domain)),
        ("URL", _flag(url)),
        ("AI 판단", _flag(ai)),
    ]
    reason = data.get("reason")
    if isinstance(reason, str) and reason.strip():
        details.append(("근거", reason.strip()))
    return _check(key, label, status, f"위험 점수 {score}", details)


WEB_RISK_LABELS = {
    "MALWARE": "악성코드",
    "SOCIAL_ENGINEERING": "피싱·사회공학",
    "UNWANTED_SOFTWARE": "원치 않는 소프트웨어",
}


def _webrisk(result):
    key, label = "webrisk", "Google Web Risk"
    if result.get("status") != "OK":
        return _failed(key, label, "응답을 받지 못했어요")
    data = result.get("data") or {}
    detected = data.get("threat_detected")
    lists = ("조회 목록", "악성코드, 피싱·사회공학, 원치 않는 소프트웨어")

    if detected is True:
        threats = ", ".join(WEB_RISK_LABELS.get(t, t) for t in data.get("threat_types") or [])
        return _check(key, label, DETECTED, f"위협 탐지: {threats}",
                      [lists, ("결과", f"위협 목록에서 탐지 ({threats})")])
    if detected is False:
        return _check(key, label, CLEAN, "위협 목록에서 미탐지", [
            lists,
            ("결과", "어느 목록에도 없음"),
            ("참고", "목록에 아직 오르지 않은 새 사이트는 탐지하지 못할 수 있어요."),
        ])
    return _failed(key, label)


def _apivoid(result):
    key, label = "apivoid", "APIVoid"
    if result.get("status") != "OK":
        return _failed(key, label, "응답을 받지 못했어요")
    data = result.get("data") or {}
    detections = data.get("detections")
    heuristic = data.get("is_phishing_heuristic")
    engine_hit = type(detections) is int and detections > 0

    status = DETECTED if engine_hit or heuristic is True else CLEAN
    score = _text(data.get("risk_score"))
    detections_text = f"{detections}개" if type(detections) is int else "미확인"
    return _check(key, label, status, f"위험 점수 {score} · 탐지 엔진 {detections_text}", [
        ("위험 점수", score),
        ("탐지 엔진 수", detections_text),
        ("피싱 규칙", _flag(heuristic)),
        ("페이지 접근", "확인됨" if data.get("is_url_accessible") is True else "확인하지 못함"),
    ])


def assess_first_scan(results):
    """/api/scan 의 results(provider별 {"status", "data"})로 1차 판정을 만든다."""
    return decide([
        _linkshield(results.get("linkshield", {})),
        _webrisk(results.get("webrisk", {})),
        _apivoid(results.get("apivoid", {})),
    ])


# ---------- 추가 검사: 페이지 분석 ----------

def _model_eval(model):
    """URL 모델 결과 → (score, threshold, phishing) 또는 None"""
    if not isinstance(model, dict) or model.get("status") != "ok":
        return None
    score, phishing = model.get("score"), model.get("phishing")
    if not _is_number(score) or type(phishing) is not bool:
        return None
    threshold = model.get("threshold", 0.5)
    return score, threshold if _is_number(threshold) else 0.5, phishing


def _model_line(evaluated):
    if evaluated is None:
        return "확인 불가"
    score, threshold, phishing = evaluated
    return f"피싱 점수 {_pct(score)} · {'위험' if phishing else '미탐지'} (기준 {_pct(threshold)})"


def _url_model(result):
    """입력 URL과 최종 이동 URL의 모델 결과를 한 항목으로 합친다. 둘 중 하나라도 피싱이면 DETECTED."""
    key, label = "url_model", "URL 모델"
    has_final = "url_model_final" in result
    first = _model_eval(result.get("url_model"))
    final = _model_eval(result.get("url_model_final")) if has_final else None
    if first is None and final is None:
        return _failed(key, label, "모델 결과를 확인하지 못했어요")

    status = DETECTED if any(e is not None and e[2] for e in (first, final)) else CLEAN
    shown, name = (first, "입력 URL") if first is not None else (final, "최종 URL")
    summary = f"{name} {_pct(shown[0])} · 기준 {_pct(shown[1])}"
    details = [("입력 URL", _model_line(first))]
    if has_final:
        details.append(("최종 URL", _model_line(final)))
    return _check(key, label, status, summary, details)


def _static_js(static, collect):
    key, label = "static_js", "JS 정적 분석"
    if isinstance(collect, dict) and collect.get("error"):
        return _failed(key, label, "페이지에 접속하지 못했어요")
    if not isinstance(static, dict):
        return _failed(key, label)
    if static.get("status") == "no_scorable_js":
        return _failed(key, label, "분석할 수 있는 스크립트가 없어요")
    if static.get("status") != "ok" or type(static.get("suspicious")) is not bool:
        return _failed(key, label)

    suspicious = static["suspicious"]
    score_max = static.get("score_max")
    threshold = static.get("threshold")
    status = DETECTED if suspicious else CLEAN
    verdict_text = "의심 스크립트 탐지" if suspicious else "의심 스크립트 미탐지"

    if _is_number(score_max) and _is_number(threshold):
        summary = f"최고 {_pct(score_max)} · 기준 {_pct(threshold)}"
        details = [("최고 점수", f"{_pct(score_max)} · {verdict_text} (기준 {_pct(threshold)})")]
    else:
        summary = verdict_text
        details = [("판정", verdict_text)]
    if _is_number(static.get("score_mean")):
        details.append(("평균 점수", _pct(static["score_mean"])))
    files = static.get("files")
    if type(files) is int:
        failed = static.get("failed")
        details.append(("스크립트", f"{files}개 중 분석 실패 {failed}개" if type(failed) is int and failed > 0
        else f"{files}개"))
    return _check(key, label, status, summary, details)


def _dynamic_js(dynamic, collect):
    """sandbox.dynamic_scan 결과. 판정 기준은 scan_cache.deep_flags와 같다.

    형식: {"status": "ok", "js_files", "js_found", "load_timeout", "exec_time_ms", "features", "destinations",
           "model": {"status": "ok", "score", "threshold", "phishing"}}
    그 밖의 status: "no_js"(수집된 스크립트 없음), "error"/"error:<예외>"(실행 실패)
    model.status가 "model_missing"이면 모델 파일이 없는 것
    """
    key, label = "dynamic_js", "JS 동적 분석"
    if isinstance(collect, dict) and collect.get("error"):
        return _failed(key, label, "페이지에 접속하지 못했어요")
    if not isinstance(dynamic, dict):
        return _failed(key, label)
    status = dynamic.get("status")
    if status == "no_js":
        return _failed(key, label, "분석할 수 있는 스크립트가 없어요")
    if status != "ok":
        return _failed(key, label, "스크립트 실행 분석에 실패했어요")

    model = dynamic.get("model")
    if isinstance(model, dict) and model.get("status") == "model_missing":
        return _failed(key, label, "동적 분석 모델이 준비되지 않았어요")
    evaluated = _model_eval(model)
    if evaluated is None:
        return _failed(key, label, "모델 결과를 확인하지 못했어요")

    score, threshold, phishing = evaluated
    details = [("피싱 점수", _model_line(evaluated))]
    js_files, js_found = dynamic.get("js_files"), dynamic.get("js_found")
    if type(js_files) is int:
        details.append(("실행한 스크립트", f"{js_found}개 중 {js_files}개" if type(js_found) is int else f"{js_files}개"))
    if dynamic.get("load_timeout") is True:
        details.append(("참고", "실행 시간 제한에 걸려 일부만 분석했어요"))
    destinations = dynamic.get("destinations")
    if isinstance(destinations, dict) and destinations:
        details.append(("외부 요청 도메인", f"{len(destinations)}곳"))
    return _check(key, label, DETECTED if phishing else CLEAN,
                  f"피싱 점수 {_pct(score)} · 기준 {_pct(threshold)}", details)


def _pending_feature(key, label, value):
    """deep 결과 안의 클로킹(아직 미구현, 지금은 항상 None). Android 클로킹은 _android_cloaking.

    구현되면 {"detected": bool, "summary": str, "details": [{"label": str, "value": str}, ...]}를
    반환하도록 맞춘다. (예전 형식인 "detail" 문자열도 받아 준다.)
    """
    if not isinstance(value, dict) or type(value.get("detected")) is not bool:
        return _failed(key, label)
    detected = value["detected"]
    status = DETECTED if detected else CLEAN
    summary = value.get("summary") or value.get("detail") or ("탐지" if detected else "미탐지")
    details = [
        (d.get("label", ""), str(d.get("value", "")))
        for d in value.get("details") or []
        if isinstance(d, dict)
    ]
    return _check(key, label, status, summary, details)


def _page_info(collect):
    """페이지 방문 정보. collect 형식(worker_browser/collect.py):
    {"final_url", "status": HTTP 코드, "redirect_chain": [처음 URL, ..., 최종 URL], "js_files", "error"}
    """
    if not isinstance(collect, dict):
        return None
    if collect.get("error"):
        return {"visit": "페이지 방문 실패"}
    visit = "페이지 방문 완료"
    status_code = collect.get("status")
    if type(status_code) is int:
        visit += f" (HTTP {status_code})"
    chain = collect.get("redirect_chain")
    redirects = len(chain) - 1 if isinstance(chain, list) else 0
    if redirects > 0:
        visit += f" · 리다이렉트 {redirects}회"
    page = {"visit": visit}
    if isinstance(collect.get("final_url"), str):
        page["final_url"] = collect["final_url"]
    return page


_CLOAKING_COMPLETION = {"complete": "완료", "partial": "일부 방문만 성공", "failed": "방문 실패"}


def _android_cloaking(result):
    """android.cloaking_scan 결과. 판정 기준은 scan_cache.cloaking_flag와 같다.

    difference → DETECTED, no_signal·inconclusive → CLEAN, completion=failed → FAILED
    """
    completion = result.get("completion")
    verdict = (result.get("comparison") or {}).get("verdict")
    if completion == "failed" or verdict not in ("difference", "no_signal", "inconclusive"):
        return _failed("cloaking", "클로킹 검사")
    visits = [v for v in result.get("visits") or [] if isinstance(v, dict)]
    ok = sum(v.get("status") == "ok" for v in visits)
    details = [
        ("수집", _CLOAKING_COMPLETION.get(completion, "알 수 없음")),
        ("방문 성공", f"{len(visits)}회 중 {ok}회"),
    ]
    if verdict == "difference":
        return _check("cloaking", "클로킹 검사", DETECTED, "방문 환경에 따라 다른 페이지를 보여줘요", details)
    if verdict == "no_signal":
        return _check("cloaking", "클로킹 검사", CLEAN, "환경별 차이가 보이지 않아요", details)
    return _check("cloaking", "클로킹 검사", CLEAN, "뚜렷한 차이를 찾지 못했어요 (판단 근거 부족)", details)


def assess_additional_scan(result):
    """Celery 작업 결과(browser.deep_scan, browser.url_scan, android.cloaking_scan)로 추가 검사 판정을 만든다.

    결과에 있는 항목만 검사로 센다. url_scan 결과에는 url_model만 있다.
    android.cloaking_scan 결과(kind="android_cloaking")는 클로킹 항목 하나만 만든다.
    deep 결과의 클로킹·동적 분석은 값이 None(미구현)이면 목록에 넣지 않는다.
    """
    if not isinstance(result, dict):
        return decide([])
    if result.get("kind") == "android_cloaking":
        return decide([_android_cloaking(result)])
    if result.get("error"):
        return decide([_failed("url_model", "URL 모델", "검사할 수 없는 주소예요")])

    checks = [_url_model(result)]
    if "static_js" in result:
        checks.append(_static_js(result["static_js"], result.get("collect")))
    if result.get("dynamic_js") is not None:
        checks.append(_dynamic_js(result["dynamic_js"], result.get("collect")))
    if result.get("cloaking") is not None:
        checks.append(_pending_feature("cloaking", "클로킹 검사", result["cloaking"]))
    return decide(checks, page=_page_info(result.get("collect")))