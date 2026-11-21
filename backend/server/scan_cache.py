"""1차 검사(/api/scan) 결과 DB 캐시 (origin/db의 backend/reputation.py에서 옮김).

재검사 정책 (recheck_required: 1 = 재검사, 0 = 저장된 결과 사용)
- DB에 없는 URL      → 검사 후 저장
- 정상 판정          → recheck_required = 1 → 요청마다 재검사
- 악성 판정          → recheck_required = 0 → 저장된 결과 제공
- 악성 판정 후 14일 경과 → 조회 시 recheck_required를 1로 바꿔 재검사
- 재검사 결과는 같은 행에 덮어쓴다 (url_hash UNIQUE + ON DUPLICATE KEY UPDATE)
"""
import hashlib
import json
from datetime import datetime, timezone

from db import db_cursor

MALICIOUS_RECHECK_DAYS = 14

SELECT_RESULT = """
    SELECT
        url,
        is_malicious,
        result_json,
        checked_at,
        recheck_required
    FROM url_reputation
    WHERE url_hash = %s
"""

# 만료 판단은 DB 시각(CURRENT_TIMESTAMP) 기준으로 해서 서버/DB 시간대 차이를 피한다.
MARK_EXPIRED_MALICIOUS = f"""
    UPDATE url_reputation
    SET recheck_required = 1
    WHERE url_hash = %s
        AND is_malicious = 1
        AND recheck_required = 0
        AND checked_at < CURRENT_TIMESTAMP - INTERVAL {int(MALICIOUS_RECHECK_DAYS)} DAY
"""

UPSERT_RESULT = """
    INSERT INTO url_reputation (
        url, url_hash, is_malicious, threat_type, source,
        result_json, checked_at, recheck_required
    )
    VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP, %s)
    ON DUPLICATE KEY UPDATE
        is_malicious = VALUES(is_malicious),
        threat_type = VALUES(threat_type),
        source = VALUES(source),
        result_json = VALUES(result_json),
        checked_at = CURRENT_TIMESTAMP,
        recheck_required = VALUES(recheck_required)
"""


class HashCollision(RuntimeError):
    pass


def url_hash(url):
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def judge(results):
    """외부 API 결과 중 하나라도 탐지면 악성.

    임시 기준: 추후 정적/동적 JS, 클로킹, URL 모델을 포함한 최종 점수 기준이
    정해지면 이 함수만 바꾼다.
    반환: (is_malicious, threat_type 또는 None, 탐지한 출처 문자열 또는 None)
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

    if not sources:
        return False, None, None

    unique_threats = list(dict.fromkeys(threats))
    threat_type = ",".join(unique_threats)[:100] or None
    return True, threat_type, ",".join(sources)[:100]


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
    """재검사가 필요 없으면 저장된 응답을, 필요하면 None을 반환한다."""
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
    if bool(row["recheck_required"]):
        return None
    return _make_response(row, cached=True)


def save(url, response):
    """검사 응답을 저장(또는 덮어쓰기)하고 cached/checked_at이 붙은 응답을 반환한다."""
    is_malicious, threat_type, source = judge(response["results"])
    recheck_required = int(not is_malicious)
    key = url_hash(url)

    params = (
        url,
        key,
        int(is_malicious),
        threat_type,
        source or "external_api",
        json.dumps(response, ensure_ascii=False, allow_nan=False),
        recheck_required,
    )

    with db_cursor() as cursor:
        cursor.execute(UPSERT_RESULT, params)
        cursor.execute(SELECT_RESULT, (key,))
        row = cursor.fetchone()

    return _make_response(row, cached=False)
