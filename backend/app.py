from urllib.parse import urlsplit

from flask import Flask, jsonify, request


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


@app.post("/api/v1/scans")
def receive_url():
    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        return error_response("JSON 객체로 요청하세요.")

    try:
        url = validate_url_format(body.get("url"))
    except ValueError as error:
        return error_response(str(error))

    #URL 수신 여부를 터미널에서 확인하기 위한 프린트문
    print(f"[수신 URL] {url}", flush=True)

    # 나중에 이 위치에 검사 API 호출을 추가

    return jsonify({
        "status": "RECEIVED",
        "url": url,
        "message": "서버가 URL을 받았습니다.",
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