import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

import requests
from dotenv import load_dotenv


# 실행 위치와 관계없이 이 파일 옆의 .env를 읽습니다.
# 서버에 이미 설정된 환경 변수는 덮어쓰지 않습니다.
load_dotenv(Path(__file__).resolve().parent / ".env", override=False)

WEB_RISK_THREAT_TYPES = ("MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE")


def required_key(name):
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} 값이 없습니다. .env를 확인하세요.")
    return value


def as_object(value):
    return value if isinstance(value, dict) else {}


def print_safe(value):
    """출력 문자열에 실제 API 키가 포함되면 가립니다."""
    text = json.dumps(value, ensure_ascii=False, indent=2)

    for name in ("LINKSHIELD_API_KEY", "APIVOID_API_KEY", "GOOGLE_WEB_RISK_API_KEY"):
        secret = os.getenv(name, "").strip()
        if secret:
            text = text.replace(secret, "[REDACTED]")

    print(text)


def validate_url(url):
    if not url:
        raise ValueError("검사할 URL을 입력하세요.")

    parsed = urlsplit(url)

    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("http:// 또는 https://로 시작하는 URL이 필요합니다.")

    if parsed.username is not None or parsed.password is not None:
        raise ValueError("아이디나 비밀번호가 포함된 URL은 보내지 마세요.")


def check(action, url=None):
    headers = {
        "Accept": "application/json",
        "Content-Type": "application/json",
    }

    if action == "apivoid-info":
        endpoint = "https://api.apivoid.com/v2/account-info"
        headers["X-API-Key"] = required_key("APIVOID_API_KEY")
        body = None  # 계정 조회는 본문 없는 POST 요청
        read_timeout = 30

    elif action == "apivoid":
        validate_url(url)
        endpoint = "https://api.apivoid.com/v2/url-reputation"
        headers["X-API-Key"] = required_key("APIVOID_API_KEY")
        body = {"url": url}
        read_timeout = 90

    elif action == "linkshield":
        if os.getenv("LINKSHIELD_PROVIDER", "").strip() != "linkshieldapi":
            raise RuntimeError(
                "LinkShield 발급처 확인이 필요합니다. "
                "linkshieldapi.com에서 발급한 키인 경우에만 "
                "LINKSHIELD_PROVIDER=linkshieldapi를 설정하세요."
            )

        validate_url(url)
        endpoint = "https://linkshieldapi.com/api/v1/link/score"
        headers["Authorization"] = (
            f"Bearer {required_key('LINKSHIELD_API_KEY')}"
        )
        body = {
            "url": url,
            "follow_redirects": True,
            "categories": ["phishing", "malware", "scam"],
        }
        read_timeout = 90

    elif action == "webrisk":
        validate_url(url)
        endpoint = "https://webrisk.googleapis.com/v1/uris:search"
        headers["X-Goog-Api-Key"] = required_key("GOOGLE_WEB_RISK_API_KEY")
        read_timeout = 30

    else:
        raise ValueError("지원하지 않는 동작입니다.")

    try:
        if action == "webrisk":
            # 키는 URL에 포함하지 않고, 위협 목록 세 개를 한 요청으로 조회합니다.
            response = requests.get(
                endpoint,
                headers=headers,
                params={"uri": url, "threatTypes": WEB_RISK_THREAT_TYPES},
                timeout=(10, read_timeout),
                allow_redirects=False,
            )
        else:
            response = requests.post(
                endpoint,
                headers=headers,
                json=body,
                timeout=(10, read_timeout),
                allow_redirects=False,
            )
    except requests.Timeout:
        raise RuntimeError(
            "응답 대기 시간이 초과되었습니다. 검사 결과는 미확인입니다. "
            "서버에서는 처리되었을 수 있으므로 즉시 반복 호출하지 마세요."
        ) from None
    except requests.RequestException:
        raise RuntimeError(
            "네트워크 또는 HTTPS 연결 오류입니다. 검사 결과는 미확인입니다."
        ) from None

    # 인증 헤더나 응답 원문 전체를 출력하지 않습니다.
    if response.status_code != 200:
        raise RuntimeError(
            f"HTTP {response.status_code}: 요청에 실패했습니다. "
            "키, 계정 권한, 요청 형식, 사용량 제한을 확인하세요."
        )

    try:
        data = response.json()
    except ValueError:
        raise RuntimeError("JSON 응답이 아닙니다. 검사 결과는 미확인입니다.") from None

    if not isinstance(data, dict) or "error" in data:
        raise RuntimeError("정상 결과 형식이 아닙니다. 검사 결과는 미확인입니다.")

    result = {"action": action, "http_status": response.status_code}

    if action == "apivoid-info":
        credits = as_object(data.get("credits"))
        overage = as_object(data.get("overage"))

        if "remained" not in credits:
            raise RuntimeError("잔여 크레딧 정보가 없습니다. 응답 형식을 확인하세요.")

        result.update({
            "credits_remaining": credits.get("remained"),
            "overage_enabled": overage.get("enabled"),
        })

    elif action == "apivoid":
        risk = as_object(data.get("risk_score"))
        blacklist = as_object(data.get("domain_blacklist"))
        checks = as_object(data.get("security_checks"))

        if type(risk.get("result")) is not int:
            raise RuntimeError("위험 점수가 없습니다. 검사 결과는 미확인입니다.")

        result.update({
            "risk_score": risk["result"],
            "detections": blacklist.get("detections"),
            "engines_count": blacklist.get("engines_count"),
            "is_phishing_heuristic": checks.get("is_phishing_heuristic"),
            "is_url_accessible": checks.get("is_url_accessible"),
        })

    elif action == "webrisk":
        # 공식 미탐지 응답은 {}입니다. 잘못된 응답을 미탐지로 처리하지 않습니다.
        if data == {}:
            threat_types = []
            expire_time = None
        else:
            threat = data.get("threat")
            if not isinstance(threat, dict):
                raise RuntimeError("위협 응답 형식이 아닙니다. 검사 결과는 미확인입니다.")
            threat_types = threat.get("threatTypes")
            expire_time = threat.get("expireTime")
            if (
                not isinstance(threat_types, list)
                or not threat_types
                or any(item not in WEB_RISK_THREAT_TYPES for item in threat_types)
                or not isinstance(expire_time, str)
                or not expire_time.strip()
            ):
                raise RuntimeError("위협 응답 형식이 아닙니다. 검사 결과는 미확인입니다.")

        result.update({
            "threat_detected": bool(threat_types),
            "threat_types": threat_types,
            "expire_time": expire_time,
        })

    else:
        if type(data.get("risk_score")) not in (int, float):
            raise RuntimeError("위험 점수가 없습니다. 검사 결과는 미확인입니다.")

        result.update({
            "risk_score": data["risk_score"],
            "reason": data.get("reason"),
            "domain_flagged": data.get("domain_flagged"),
            "url_flagged": data.get("url_flagged"),
            "ai_flagged": data.get("ai_flagged"),
            "flagged_categories": data.get("flagged_categories"),
        })

    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="URL 검사 API 연결 확인")
    parser.add_argument(
        "action",
        choices=["apivoid-info", "apivoid", "linkshield", "webrisk"],
    )
    parser.add_argument("url", nargs="?")
    args = parser.parse_args()

    try:
        print_safe(check(args.action, args.url))
    except (RuntimeError, ValueError) as error:
        print_safe({"error": str(error)})
        raise SystemExit(1)
