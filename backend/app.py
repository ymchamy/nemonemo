import json
from urllib.parse import urlsplit
from flask import Flask, jsonify, request
from concurrent.futures import ThreadPoolExecutor
from url_reputation import check


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


def error_response(message, status_code=400):
    return jsonify({
        "status": "ERROR",
        "message": message,
    }), status_code

# URL 형식 검증(추후 URL에 직접 접속하는 부분이 있다면 거기서 별도의 보안요소 추가)
def validate_url_format(value):
    if not isinstance(value, str):
        raise ValueError("url은 문자열이어야 합니다.")

    url = value.strip()

    if not url:
        raise ValueError("URL이 비어 있습니다.")

    # 입력 길이 제한
    if len(url) > 8192:
        raise ValueError("URL이 너무 깁니다.")

    if any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in url):
        raise ValueError("URL에 공백이나 제어 문자를 넣을 수 없습니다.")

    if "\\" in url:
        raise ValueError("URL에 역슬래시를 넣을 수 없습니다.")

    try:
        parsed = urlsplit(url)

        if parsed.scheme not in ("http", "https"):
            raise ValueError

        if not parsed.hostname:
            raise ValueError

        # 계정 정보가 포함된 URL X
        if parsed.username is not None or parsed.password is not None:
            raise ValueError

        # 포트가 있다면 올바른 번호인지 확인합니다.
        _ = parsed.port

    except ValueError:
        raise ValueError("올바른 http 또는 https URL을 입력하세요.") from None

    return url


@app.get("/health")
def health():
    return jsonify({"status": "ok"})

def run_provider(provider, url):
    try:
        data = check(provider, url)
        # NaN/Infinity가 중첩된 결과도 정상 JSON 응답에 포함하지 않습니다.
        json.dumps(data, allow_nan=False)
        return {
            "status": "OK",
            "data": data,
        }
    except (RuntimeError, ValueError):
        # 키, 인증 헤더, 업체 응답 원문은 기록하지 않습니다.
        app.logger.warning(
            "URL scan failed: provider=%s",
            provider,
        )
        return {
            "status": "ERROR",
            "message": "검사 결과 확인 불가",
        }


def flag_text(value):
    if value is True:
        return "탐지"
    if value is False:
        return "미탐지"
    return "미확인"


def build_scan_message(results, complete):
    lines = [
        "검사 완료"
        if complete
        else "일부 검사만 완료되었습니다."
    ]

    linkshield = results["linkshield"]

    if linkshield["status"] == "OK":
        data = linkshield["data"]

        lines.append(
            f"LinkShield 위험 점수: {data['risk_score']}"
        )
        lines.append(
            f"도메인 {flag_text(data.get('domain_flagged'))} / "
            f"URL {flag_text(data.get('url_flagged'))} / "
            f"AI {flag_text(data.get('ai_flagged'))}"
        )
        lines.append(
            f"근거: {data.get('reason') or '제공되지 않음'}"
        )
    else:
        lines.append("LinkShield: 검사 결과 확인 불가")

    apivoid = results["apivoid"]

    if apivoid["status"] == "OK":
        data = apivoid["data"]
        detections = data.get("detections")

        detections_text = (
            "미확인"
            if detections is None
            else str(detections)
        )

        lines.append(
            f"APIVoid 위험 점수: {data['risk_score']}"
        )
        lines.append(
            f"도메인 탐지 엔진 수: {detections_text}"
        )
        lines.append(
            f"피싱 규칙: "
            f"{flag_text(data.get('is_phishing_heuristic'))}"
        )

        if data.get("is_url_accessible") is not True:
            lines.append(
                "대상 페이지 접근 여부를 확인하지 못했습니다."
            )
    else:
        lines.append("APIVoid: 검사 결과 확인 불가")

    webrisk = results["webrisk"]
    if webrisk["status"] == "OK":
        data = webrisk["data"]
        if data["threat_detected"]:
            labels = {
                "MALWARE": "악성코드",
                "SOCIAL_ENGINEERING": "피싱·사회공학",
                "UNWANTED_SOFTWARE": "원치 않는 소프트웨어",
            }
            threats = ", ".join(labels.get(item, item) for item in data["threat_types"])
            lines.append(f"Google Web Risk: 위협 탐지 ({threats})")
        else:
            lines.append("Google Web Risk: 위협 목록에서 미탐지 (안전을 보장하지 않음)")
    else:
        lines.append("Google Web Risk: 검사 결과 확인 불가")

    return "\n".join(lines)


@app.post("/api/v1/scans")
def receive_url():
    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        return error_response("JSON 객체로 요청하세요.")

    try:
        url = validate_url_format(body.get("url"))
    except ValueError as error:
        return error_response(str(error))

    providers = ("linkshield", "apivoid", "webrisk")

    # 서로 다른 검사 서비스를 동시에 호출합니다.
    with ThreadPoolExecutor(max_workers=len(providers)) as executor:
        futures = {
            provider: executor.submit(
                run_provider,
                provider,
                url,
            )
            for provider in providers
        }

        results = {
            provider: future.result()
            for provider, future in futures.items()
        }

    success_count = sum(
        item["status"] == "OK"
        for item in results.values()
    )

    if success_count == 0:
        return jsonify({
            "status": "ERROR",
            "url": url,
            "message": (
                "모든 서비스에서 검사 결과를 "
                "확인하지 못했습니다."
            ),
            "results": results,
        }), 502

    complete = success_count == len(providers)

    return jsonify({
        "status": "COMPLETED" if complete else "PARTIAL",
        "url": url,
        "message": build_scan_message(results, complete),
        "results": results,
    })


@app.errorhandler(413)
def request_too_large(error):
    return error_response("요청 데이터가 너무 큽니다.", 413)


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
    )
