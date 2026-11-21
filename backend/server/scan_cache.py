"""검사 결과 DB 저장 (url_reputation, URL당 1행). origin/db의 backend/reputation.py에서 시작.

저장하는 결과 (한 행에 모두)
- 1차 외부 API      : result_json,    api_malicious
- URL 모델          : url_model_json, url_model_malicious  ← 입력 URL + 리다이렉트 후 최종 URL
- JS 정적·동적(deep): deep_json,      deep_malicious
- 클로킹            : cloaking_json,  cloaking_malicious
악성 여부 칼럼은 NULL = 검사 안 함/판정 불가, 0 = 정상, 1 = 악성.
is_malicious = 4개 중 하나라도 1이면 1.

재검사 정책 (recheck_required: 1 = 재검사, 0 = 저장된 결과 사용)
- DB에 없는 URL          → 검사 후 INSERT
- 정상 판정              → recheck_required = 1 → 요청마다 재검사
- 악성 판정              → recheck_required = 0 → 저장된 결과 제공
- 저장 시각(checked_at)에서 14일 경과한 악성 → 조회 시 recheck_required를 1로 바꿔 재검사
- 재검사 결과는 같은 행을 UPDATE (url_hash UNIQUE)
- 1차 검사가 새로 실행되면 새 회차: 같은 행의 추가검사(URL 모델·deep·클로킹) 칸을 비운다.
  이전 회차의 추가검사 결과가 새 판정에 섞이지 않게 하기 위함. 이후 추가검사가 끝나면 다시 채운다.
"""
import hashlib
import json
from datetime import datetime, timezone

from db import db_cursor

MALICIOUS_RECHECK_DAYS = 14

COLUMNS = """
    url, is_malicious, result_json, checked_at, recheck_required,
    api_malicious, url_model_malicious, deep_malicious, cloaking_malicious,
    url_model_json, deep_json, cloaking_json
"""

SELECT_RESULT = f"""
    SELECT {COLUMNS}
    FROM url_reputation
    WHERE url_hash = %s
"""

SELECT_FOR_UPDATE = SELECT_RESULT + " FOR UPDATE"

# 만료 판단은 DB 시각(CURRENT_TIMESTAMP) 기준으로 해서 서버/DB 시간대 차이를 피한다.
MARK_EXPIRED_MALICIOUS = f"""
    UPDATE url_reputation
    SET recheck_required = 1
    WHERE url_hash = %s
        AND is_malicious = 1
        AND recheck_required = 0
        AND checked_at < CURRENT_TIMESTAMP - INTERVAL {int(MALICIOUS_RECHECK_DAYS)} DAY
"""

# 1차 검사: 새 URL이면 INSERT, 있으면 UPDATE + 추가검사 칸 비우기(새 회차)
UPSERT_FIRST_SCAN = """
    INSERT INTO url_reputation (
        url, url_hash, is_malicious, threat_type, source,
        result_json, checked_at, recheck_required, api_malicious
    )
    VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP, %s, %s)
    ON DUPLICATE KEY UPDATE
        is_malicious = VALUES(is_malicious),
        threat_type = VALUES(threat_type),
        source = VALUES(source),
        result_json = VALUES(result_json),
        checked_at = CURRENT_TIMESTAMP,
        recheck_required = VALUES(recheck_required),
        api_malicious = VALUES(api_malicious),
        url_model_malicious = NULL,
        deep_malicious = NULL,
        cloaking_malicious = NULL,
        url_model_json = NULL,
        deep_json = NULL,
        cloaking_json = NULL
"""

# 추가검사 결과가 1차 결과보다 먼저 들어온 URL(1차 외부 API가 모두 실패한 경우 등)용 빈 행
ENSURE_ROW = """
    INSERT IGNORE INTO url_reputation (url, url_hash, is_malicious, source, recheck_required)
    VALUES (%s, %s, 0, 'none', 1)
"""

UPDATE_ADDITIONAL = """
    UPDATE url_reputation
    SET is_malicious = %s,
        threat_type = %s,
        source = %s,
        checked_at = CURRENT_TIMESTAMP,
        recheck_required = %s,
        url_model_malicious = %s,
        deep_malicious = %s,
        cloaking_malicious = %s,
        url_model_json = %s,
        deep_json = %s,
        cloaking_json = %s
    WHERE url_hash = %s
"""


class HashCollision(RuntimeError):
    pass


def url_hash(url):
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


# ---------- 판정 ----------

def judge(results):
    """1차 외부 API 결과 중 하나라도 탐지면 악성.

    반환: (is_malicious, 위협 유형 목록, 탐지한 출처 목록)
    """
    threats = []
    sources = []

    webrisk = results.get("webrisk", {})
    if webrisk.get("status") == "OK" and webrisk["data"].get("threat_detected") is True:
        sources.append("webrisk")
        threats.extend(webrisk["data"].get("threat_types") or [])

    linkshield = results.get("linkshield", {})
    if linkshield.get("status") == "OK":
        data = linkshield["data"]
        if any(data.get(key) is True for key in ("domain_flagged", "url_flagged", "ai_flagged")):
            sources.append("linkshield")
            categories = data.get("flagged_categories")
            if isinstance(categories, list):
                threats.extend(str(item) for item in categories)

    apivoid = results.get("apivoid", {})
    if apivoid.get("status") == "OK":
        data = apivoid["data"]
        detections = data.get("detections")
        if data.get("is_phishing_heuristic") is True:
            sources.append("apivoid")
            threats.append("phishing_heuristic")
        elif type(detections) is int and detections > 0:
            sources.append("apivoid")
            threats.append("blacklist")

    return bool(sources), threats, sources


def _any(flags):
    """하나라도 True면 1, 확인된 것이 모두 False면 0, 확인된 것이 없으면 None."""
    if True in flags:
        return 1
    if False in flags:
        return 0
    return None


def _model_phishing(model):
    if isinstance(model, dict) and model.get("status") == "ok" and isinstance(model.get("phishing"), bool):
        return model["phishing"]
    return None


def url_model_flags(url_model_json):
    """URL 모델: (입력 URL 피싱, 최종 URL 피싱). 각각 True/False/None."""
    data = url_model_json or {}
    return _model_phishing(data.get("input")), _model_phishing(data.get("final"))


def deep_flags(deep_json):
    """JS: (정적 suspicious, 동적 phishing). 각각 True/False/None."""
    data = deep_json or {}
    static = data.get("static_js")
    static_flag = (static["suspicious"] if isinstance(static, dict) and static.get("status") == "ok"
                   and isinstance(static.get("suspicious"), bool) else None)
    dynamic = data.get("dynamic_js")
    dynamic_flag = None
    if isinstance(dynamic, dict) and dynamic.get("status") == "ok":
        dynamic_flag = _model_phishing(dynamic.get("model"))
    return static_flag, dynamic_flag


def cloaking_flag(cloaking_json):
    """클로킹: difference만 악성. inconclusive/no_signal은 정상, 수집 실패는 판정 불가(None)."""
    data = cloaking_json or {}
    if data.get("completion") == "failed":
        return None
    verdict = (data.get("comparison") or {}).get("verdict")
    if verdict == "difference":
        return True
    if verdict in ("no_signal", "inconclusive"):
        return False
    return None


def combine(api_results, url_model_json, deep_json, cloaking_json):
    """한 행의 모든 결과로 종합 판정. 반환: dict(칼럼 이름 → 값)"""
    threats, sources = [], []
    api_flag = None
    if api_results is not None:
        api_bad, api_threats, api_sources = judge(api_results)
        api_flag = api_bad
        threats += api_threats
        sources += api_sources

    url_input, url_final = url_model_flags(url_model_json)
    if url_input or url_final:
        sources.append("url_model")
        if url_input:
            threats.append("url_model_phishing")
        if url_final:
            threats.append("final_url_model_phishing")

    js_static, js_dynamic = deep_flags(deep_json)
    if js_static or js_dynamic:
        sources.append("deep")
        if js_static:
            threats.append("js_static_suspicious")
        if js_dynamic:
            threats.append("js_dynamic_phishing")

    cloaking = cloaking_flag(cloaking_json)
    if cloaking:
        sources.append("cloaking")
        threats.append("cloaking_difference")

    flags = {
        "api_malicious": _any([api_flag]),
        "url_model_malicious": _any([url_input, url_final]),
        "deep_malicious": _any([js_static, js_dynamic]),
        "cloaking_malicious": _any([cloaking]),
    }
    is_malicious = int(any(value == 1 for value in flags.values()))
    return {
        **flags,
        "is_malicious": is_malicious,
        "recheck_required": int(not is_malicious),
        "threat_type": ",".join(dict.fromkeys(threats))[:100] or None,
        "source": ",".join(sources)[:100] or "external_api",
    }


# ---------- 1차 검사 ----------

def _format_checked_at(value):
    if isinstance(value, datetime):
        # 연결 time_zone이 +00:00이므로 DB 값은 UTC
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.isoformat(timespec="seconds")
    return str(value)


def _load_json(value):
    if isinstance(value, (bytes, bytearray)):
        value = value.decode("utf-8")
    if isinstance(value, str):
        value = json.loads(value)
    return value


def _dump_json(value):
    return None if value is None else json.dumps(value, ensure_ascii=False, allow_nan=False)


def _make_response(row, cached):
    response = _load_json(row["result_json"])
    response.update({
        "cached": cached,
        "checked_at": _format_checked_at(row["checked_at"]),
        "is_malicious": bool(row["is_malicious"]),
        "recheck_required": bool(row["recheck_required"]),
    })
    return response


def lookup(url):
    """재검사가 필요 없으면 저장된 1차 응답을, 필요하면 None을 반환한다."""
    key = url_hash(url)
    with db_cursor() as cursor:
        # 14일 지난 악성 결과는 조회 전에 재검사 대상으로 전환
        cursor.execute(MARK_EXPIRED_MALICIOUS, (key,))
        cursor.execute(SELECT_RESULT, (key,))
        row = cursor.fetchone()

    if row is None:
        return None
    if row["url"] != url:
        raise HashCollision("URL 해시 충돌이 감지되었습니다.")
    # 1차 결과가 없는 행(추가검사만 저장됨)은 1차 검사를 실행한다
    if bool(row["recheck_required"]) or row["result_json"] is None:
        return None
    return _make_response(row, cached=True)


def save(url, response):
    """1차 검사 응답을 저장(새 URL은 INSERT, 재검사는 UPDATE)하고 cached/checked_at이 붙은 응답을 반환한다.

    새 회차이므로 추가검사 칸은 비우고, 종합 판정은 1차 결과로만 정한다.
    """
    verdict = combine(response["results"], None, None, None)
    key = url_hash(url)

    params = (
        url,
        key,
        verdict["is_malicious"],
        verdict["threat_type"],
        verdict["source"],
        _dump_json(response),
        verdict["recheck_required"],
        verdict["api_malicious"],
    )

    with db_cursor() as cursor:
        cursor.execute(UPSERT_FIRST_SCAN, params)
        cursor.execute(SELECT_RESULT, (key,))
        row = cursor.fetchone()

    return _make_response(row, cached=False)


# ---------- 추가검사 (URL 모델 + JS 정적·동적 + 클로킹) ----------

def classify(result):
    """Celery 작업 결과의 종류: "cloaking" / "deep" / "url_model" / None(저장 안 함)."""
    if not isinstance(result, dict):
        return None
    if result.get("kind") == "android_cloaking":
        return "cloaking"
    if "collect" in result:
        return "deep"
    if set(result) == {"scan_id", "url", "url_model"}:
        return "url_model"
    return None   # 차단된 URL({"error": ...}) 등


def save_additional(scan_id, result):
    """추가검사 결과 1건을 그 URL 행에 반영하고 종합 판정을 다시 계산한다.

    반환: 저장한 종류("url_model"/"deep"/"cloaking") 또는 None(저장 대상 아님)
    """
    kind = classify(result)
    url = result.get("url") if isinstance(result, dict) else None
    if kind is None or result.get("scan_id") != scan_id or not isinstance(url, str) or not url:
        return None
    key = url_hash(url)

    with db_cursor() as cursor:
        cursor.execute(ENSURE_ROW, (url, key))
        cursor.execute(SELECT_FOR_UPDATE, (key,))   # deep·클로킹 결과가 동시에 들어와도 순서대로 반영
        row = cursor.fetchone()
        if row["url"] != url:
            raise HashCollision("URL 해시 충돌이 감지되었습니다.")

        url_model_json = _load_json(row["url_model_json"]) or {}
        deep_json = _load_json(row["deep_json"])
        cloaking_json = _load_json(row["cloaking_json"])

        if kind == "url_model":
            url_model_json["input"] = result.get("url_model")
        elif kind == "deep":
            # URL 검사는 URL 모델 칸으로 묶는다 (입력 URL + 리다이렉트 후 최종 URL)
            url_model_json["input"] = result.get("url_model")
            url_model_json["final"] = result.get("url_model_final")
            deep_json = {k: v for k, v in result.items() if k not in ("url_model", "url_model_final")}
        else:
            cloaking_json = result
        url_model_json = url_model_json or None

        first = _load_json(row["result_json"])
        verdict = combine(first.get("results") if isinstance(first, dict) else None,
                          url_model_json, deep_json, cloaking_json)
        cursor.execute(UPDATE_ADDITIONAL, (
            verdict["is_malicious"],
            verdict["threat_type"],
            verdict["source"],
            verdict["recheck_required"],
            verdict["url_model_malicious"],
            verdict["deep_malicious"],
            verdict["cloaking_malicious"],
            _dump_json(url_model_json),
            _dump_json(deep_json),
            _dump_json(cloaking_json),
            key,
        ))
    return kind
