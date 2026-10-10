import hashlib
from datetime import datetime

from db import db_cursor
from scanner import ScanResult, ScanUnavailable, inspect_url


SELECT_RESULT = """
    SELECT
        url,
        is_malicious,
        threat_type,
        source,
        checked_at,
        recheck_required
    FROM url_reputation
    WHERE url_hash = %s
"""


def _url_hash(url):
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def _find_result(url_hash):
    with db_cursor() as cursor:
        cursor.execute(SELECT_RESULT, (url_hash,))
        return cursor.fetchone()


def _validate_scan_result(result):
    if not isinstance(result, ScanResult):
        raise ScanUnavailable("검사 결과 형식이 올바르지 않습니다.")

    # bool은 int의 하위 타입이므로 isinstance(value, bool)만으로 검사하지 않습니다.
    if type(result.is_malicious) is not bool:
        raise ScanUnavailable("악성 여부는 boolean이어야 합니다.")

    if (
        not isinstance(result.source, str)
        or not result.source.strip()
        or len(result.source) > 30
    ):
        raise ScanUnavailable("검사 출처 값이 올바르지 않습니다.")

    if result.threat_type is not None and (
        not isinstance(result.threat_type, str)
        or not result.threat_type.strip()
        or len(result.threat_type) > 50
    ):
        raise ScanUnavailable("위협 유형 값이 올바르지 않습니다.")


def _save_result(url, url_hash, result):
    is_malicious = int(result.is_malicious)
    recheck_required = int(not result.is_malicious)
    threat_type = result.threat_type if result.is_malicious else None

    sql = """
        INSERT INTO url_reputation (
            url,
            url_hash,
            is_malicious,
            threat_type,
            source,
            checked_at,
            recheck_required
        )
        VALUES (
            %s,
            %s,
            %s,
            %s,
            %s,
            CURRENT_TIMESTAMP,
            %s
        )
        ON DUPLICATE KEY UPDATE
            is_malicious = %s,
            threat_type = %s,
            source = %s,
            checked_at = CURRENT_TIMESTAMP,
            recheck_required = %s
    """

    params = (
        url,
        url_hash,
        is_malicious,
        threat_type,
        result.source.strip(),
        recheck_required,
        is_malicious,
        threat_type,
        result.source.strip(),
        recheck_required,
    )

    with db_cursor() as cursor:
        cursor.execute(sql, params)
        cursor.execute(SELECT_RESULT, (url_hash,))
        return cursor.fetchone()


def _format_checked_at(value):
    if isinstance(value, datetime):
        return value.isoformat(timespec="seconds")

    return str(value)


def _make_response(row, cached):
    is_malicious = bool(row["is_malicious"])

    return {
        "status": "SCANNED",
        "url": row["url"],
        "is_malicious": is_malicious,
        "threat_type": row["threat_type"],
        "source": row["source"],
        "checked_at": _format_checked_at(row["checked_at"]),
        "recheck_required": bool(row["recheck_required"]),
        "cached": cached,
        "message": (
            "악성 URL로 탐지되었습니다."
            if is_malicious
            else "검사에서 악성이 탐지되지 않았습니다."
        ),
    }


def check_url(url):
    url_hash = _url_hash(url)
    row = _find_result(url_hash)

    if row is not None and row["url"] != url:
        raise RuntimeError("URL 해시 충돌이 감지되었습니다.")

    if row is not None and not bool(row["recheck_required"]):
        return _make_response(row, cached=True)

    # 외부 검사 중에는 DB 연결이나 트랜잭션을 유지하지 않습니다.
    result = inspect_url(url)
    _validate_scan_result(result)

    saved_row = _save_result(url, url_hash, result)
    return _make_response(saved_row, cached=False)
