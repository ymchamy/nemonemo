from server.verdict import (
    CLEAN,
    DETECTED,
    FAILED,
    assess_additional_scan,
    assess_first_scan,
    decide,
)


def ok(data):
    return {"status": "OK", "data": data}


ERROR = {"status": "ERROR", "message": "검사 결과 확인 불가"}

LS_CLEAN = ok({"risk_score": 0, "domain_flagged": False, "url_flagged": False,
               "ai_flagged": False, "reason": "Well-known brand"})
WR_CLEAN = ok({"threat_detected": False, "threat_types": []})
AV_CLEAN = ok({"risk_score": 10, "detections": 0, "is_phishing_heuristic": False,
               "is_url_accessible": True})


def by_key(assessment):
    return {c["key"]: c for c in assessment["checks"]}


# ---------- 공통 규칙 ----------

def test_no_checks_is_failed():
    assert decide([])["verdict"] == FAILED


# ---------- 1차 검사 ----------

def test_first_all_clean():
    a = assess_first_scan({"linkshield": LS_CLEAN, "webrisk": WR_CLEAN, "apivoid": AV_CLEAN})
    assert a["verdict"] == CLEAN
    assert (a["detected_count"], a["clean_count"], a["failed_count"]) == (0, 3, 0)
    assert [c["key"] for c in a["checks"]] == ["linkshield", "webrisk", "apivoid"]


def test_first_one_detection_wins():
    wr = ok({"threat_detected": True, "threat_types": ["SOCIAL_ENGINEERING"]})
    a = assess_first_scan({"linkshield": LS_CLEAN, "webrisk": wr, "apivoid": ERROR})
    assert a["verdict"] == DETECTED
    assert by_key(a)["webrisk"]["summary"] == "위협 탐지: 피싱·사회공학"


def test_first_all_failed():
    a = assess_first_scan({"linkshield": ERROR, "webrisk": ERROR, "apivoid": ERROR})
    assert a["verdict"] == FAILED
    assert a["failed_count"] == 3


def test_first_one_clean_rest_failed_is_clean():
    a = assess_first_scan({"linkshield": LS_CLEAN, "webrisk": ERROR, "apivoid": ERROR})
    assert a["verdict"] == CLEAN


def test_missing_provider_is_failed():
    a = assess_first_scan({"linkshield": LS_CLEAN})
    assert by_key(a)["webrisk"]["status"] == FAILED
    assert by_key(a)["apivoid"]["status"] == FAILED


def test_linkshield_details_include_reason():
    details = {d["label"]: d["value"] for d in by_key(
        assess_first_scan({"linkshield": LS_CLEAN, "webrisk": WR_CLEAN, "apivoid": AV_CLEAN})
    )["linkshield"]["details"]}
    assert details["위험 점수"] == "0"
    assert details["근거"] == "Well-known brand"


def test_apivoid_engine_hit_is_detected():
    av = ok({"risk_score": 60, "detections": 2, "is_phishing_heuristic": False})
    a = assess_first_scan({"linkshield": LS_CLEAN, "webrisk": WR_CLEAN, "apivoid": av})
    assert by_key(a)["apivoid"]["status"] == DETECTED


def test_webrisk_unknown_flag_is_failed():
    a = assess_first_scan({"linkshield": LS_CLEAN, "webrisk": ok({}), "apivoid": AV_CLEAN})
    assert by_key(a)["webrisk"]["status"] == FAILED


# ---------- 추가 검사 ----------

def model(score, phishing, threshold=0.5):
    return {"status": "ok", "score": score, "phishing": phishing, "threshold": threshold}


STATIC_CLEAN = {"status": "ok", "suspicious": False, "files": 35,
                "score_max": 0.363, "threshold": 0.66}


def test_additional_url_model_uses_input_url_only():
    # 예전 worker 결과에 url_model_final(최종 URL 문자열 검사)이 있어도 판정·표시하지 않는다
    a = assess_additional_scan({
        "url_model": model(0.0566, False),
        "url_model_final": model(0.7983, True),
        "static_js": STATIC_CLEAN,
        "collect": {},
        "dynamic_js": None,
        "cloaking": None,
    })
    checks = by_key(a)
    assert a["verdict"] == CLEAN
    assert checks["url_model"]["status"] == CLEAN
    assert checks["url_model"]["summary"] == "피싱 점수 5.66% · 기준 50%"
    assert [d["label"] for d in checks["url_model"]["details"]] == ["입력 URL"]
    assert "url_model_final" not in checks


def test_additional_url_model_phishing_is_detected():
    a = assess_additional_scan({"url_model": model(0.91, True), "static_js": STATIC_CLEAN})
    assert by_key(a)["url_model"]["status"] == DETECTED
    assert a["verdict"] == DETECTED


def test_additional_skips_not_implemented():
    a = assess_additional_scan({
        "url_model": model(0.1, False),
        "static_js": STATIC_CLEAN,
        "dynamic_js": None,
        "cloaking": None,
    })
    assert [c["key"] for c in a["checks"]] == ["url_model", "static_js"]
    assert a["verdict"] == CLEAN


def test_additional_static_without_scripts_is_failed():
    a = assess_additional_scan({
        "url_model": model(0.1, False),
        "static_js": {"status": "no_scorable_js"},
    })
    assert by_key(a)["static_js"]["status"] == FAILED
    assert a["verdict"] == CLEAN


def test_additional_pending_feature_detected():
    a = assess_additional_scan({
        "url_model": model(0.1, False),
        "cloaking": {"detected": True, "summary": "방문 환경별 응답 차이 발견",
                     "details": [{"label": "의심 신호", "value": "봇 접속 시 403"}]},
    })
    cloaking = by_key(a)["cloaking"]
    assert a["verdict"] == DETECTED
    assert cloaking["summary"] == "방문 환경별 응답 차이 발견"
    assert cloaking["details"] == [{"label": "의심 신호", "value": "봇 접속 시 403"}]


def test_additional_error_result_is_failed():
    a = assess_additional_scan({"error": "blocked"})
    assert a["verdict"] == FAILED


def test_additional_page_info():
    a = assess_additional_scan({
        "url_model": model(0.1, False),
        # worker_browser/collect.py 형식: redirect_chain = [처음 URL, ..., 최종 URL]
        "collect": {"status": 200, "final_url": "https://m.naver.com/", "js_files": 3, "error": None,
                    "redirect_chain": ["http://naver.com/", "https://naver.com/", "https://www.naver.com/",
                                       "https://m.naver.com/"]},
    })
    assert a["page"] == {
        "visit": "페이지 방문 완료 (HTTP 200) · 리다이렉트 3회",
        "final_url": "https://m.naver.com/",
    }

def test_additional_page_info_without_redirect():
    a = assess_additional_scan({
        "url_model": model(0.1, False),
        "collect": {"status": 200, "final_url": "https://a.example/", "redirect_chain": ["https://a.example/"]},
    })
    assert a["page"]["visit"] == "페이지 방문 완료 (HTTP 200)"


# ---------- sandbox.dynamic_scan (deep 결과의 dynamic_js) ----------

def dynamic_ok(score, phishing, **extra):
    return {"status": "ok", "js_files": 3, "js_found": 4, "load_timeout": False, "exec_time_ms": 3500,
            "features": {}, "destinations": {"cdn.example": 2},
            "model": {"status": "ok", "score": score, "threshold": 0.5, "phishing": phishing}, **extra}


def deep(dynamic, collect=None):
    return {"url_model": model(0.1, False), "static_js": STATIC_CLEAN, "cloaking": None,
            "collect": collect or {"status": 200, "redirect_chain": ["https://a.example/"], "error": None},
            "dynamic_js": dynamic}


def test_dynamic_phishing_is_detected():
    a = assess_additional_scan(deep(dynamic_ok(0.81, True)))
    dynamic = by_key(a)["dynamic_js"]
    assert a["verdict"] == DETECTED
    assert dynamic["status"] == DETECTED
    assert dynamic["summary"] == "피싱 점수 81% · 기준 50%"
    assert {"label": "실행한 스크립트", "value": "4개 중 3개"} in dynamic["details"]
    assert {"label": "외부 요청 도메인", "value": "1곳"} in dynamic["details"]


def test_dynamic_clean():
    a = assess_additional_scan(deep(dynamic_ok(0.12, False, load_timeout=True)))
    dynamic = by_key(a)["dynamic_js"]
    assert dynamic["status"] == CLEAN
    assert a["verdict"] == CLEAN
    assert {"label": "참고", "value": "실행 시간 제한에 걸려 일부만 분석했어요"} in dynamic["details"]


def test_dynamic_failures():
    cases = {
        "no_js": {"status": "no_js"},
        "browser error": {"status": "error", "error": "TimeoutError"},
        "sandbox wait error": {"status": "error:TimeoutError"},
        "model missing": {"status": "ok", "js_files": 1, "model": {"status": "model_missing"}},
        "bad model": {"status": "ok", "model": {"status": "ok", "score": "x", "phishing": True}},
        "not a dict": "oops",
    }
    for name, dynamic in cases.items():
        assert by_key(assess_additional_scan(deep(dynamic)))["dynamic_js"]["status"] == FAILED, name


def test_dynamic_page_error_is_failed():
    a = assess_additional_scan(deep(dynamic_ok(0.9, True), collect={"error": "timeout"}))
    assert by_key(a)["dynamic_js"]["status"] == FAILED


# ---------- android.cloaking_scan ----------

def cloaking_result(verdict, completion="complete"):
    return {"kind": "android_cloaking", "scan_id": "x", "url": "https://a.example/",
            "visits": [{"status": "ok"}, {"status": "ok"}, {"status": "unavailable"}],
            "comparison": {"verdict": verdict, "completion": completion},
            "completion": completion}


def test_android_cloaking_difference_is_detected():
    a = assess_additional_scan(cloaking_result("difference"))
    assert a["verdict"] == DETECTED
    assert list(by_key(a)) == ["cloaking"]
    assert {"label": "방문 성공", "value": "3회 중 2회"} in by_key(a)["cloaking"]["details"]


def test_android_cloaking_no_signal_and_inconclusive_are_clean():
    assert assess_additional_scan(cloaking_result("no_signal"))["verdict"] == CLEAN
    assert assess_additional_scan(cloaking_result("inconclusive", "partial"))["verdict"] == CLEAN


def test_android_cloaking_failed_collection_is_failed():
    assert assess_additional_scan(cloaking_result("inconclusive", "failed"))["verdict"] == FAILED
