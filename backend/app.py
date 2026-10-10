from urllib.parse import urlsplit
from flask import Flask, jsonify, request
from mysql.connector import Error as MySQLError
from reputation import check_url
from scanner import ScanUnavailable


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
    if len(url) > 2048:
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

    # TODO: 검사 기능 연결 후 아래 코드로 교체
    #
    # try:
    #     result = check_url(url)
    # except ScanUnavailable as error:
    #     return error_response(str(error), 503)
    # except MySQLError:
    #     app.logger.exception("URL 검사 DB 처리 실패")
    #     return error_response(
    #         "DB 처리 중 오류가 발생했습니다.",
    #         503,
    #     )
    #
    # return jsonify(result)

    # 검사 기능이 연결되기 전 임시 응답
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