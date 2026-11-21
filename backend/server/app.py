"""Flask API 서버.

- POST /api/scan            1차 외부 API 검사 (DB 캐시: 악성 결과 14일 재사용, scan_cache.py)
- POST /api/scan/url-model  URL 문자열 모델만 비동기 검사
- POST /api/scan/deep       2차 검사 작업 등록 → scan_id 반환
- POST /api/scan/cloaking   Android 클로킹 검사 작업 등록
- GET  /api/scan/<scan_id>  2차 검사 결과 조회 (완료 결과는 url_reputation 행에 저장, scan_cache.save_additional)
"""
import hmac
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit
from uuid import UUID, uuid4

from celery.result import AsyncResult
from flask import Flask, abort, jsonify, request

import db
import scan_cache
from common.celery_app import app as celery
from common.netguard import url_is_public
from url_reputation import check
from verdict import assess_additional_scan, assess_first_scan

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024      # 요청 본문 16KB 제한
MAX_URL_LEN = 2048
API_KEY = os.environ.get("API_KEY", "")


@app.before_request
def check_api_key():
    # API_KEY가 설정돼 있으면 /api/health 외 모든 요청에 X-API-Key 헤더 요구
    if API_KEY and request.path != "/api/health":
        given = request.headers.get("X-API-Key", "")
        if not hmac.compare_digest(given, API_KEY):
            abort(401)


# ---------- 1차 검사 (backend_old/app.py에서 옮김) ----------
# 앱은 오류일 때 message를 읽으므로 /api/scan은 {"status": "ERROR", "message": ...} 형식을 쓴다.
def error_response(message, status_code=400):
    return jsonify({
        "status": "ERROR",
        "message": message,
    }), status_code


def validate_url_format(value):
    if not isinstance(value, str):
        raise ValueError("url은 문자열이어야 합니다.")

    url = value.strip()

    if not url:
        raise ValueError("URL이 비어 있습니다.")

    # 입력 길이 제한
    if len(url) > MAX_URL_LEN:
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
        "외부 API 검사 완료"
        if complete
        else "외부 API 검사 중 일부 또는 전체 결과를 확인하지 못했습니다."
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


@app.get("/api/health")
def health():
    try:
        celery.backend.client.ping()
        return jsonify(status="ok", redis="ok")
    except Exception as e:  # noqa: BLE001
        return jsonify(status="error", redis=type(e).__name__), 503


@app.post("/api/scan")
def scan_first():
    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        return error_response("JSON 객체로 요청하세요.")

    try:
        url = validate_url_format(body.get("url"))
    except ValueError as error:
        return error_response(str(error))

    # 형식 검사 후 내부망·로컬 주소 차단
    if not url_is_public(url):
        return error_response("내부망·로컬 주소이거나 존재하지 않는 도메인입니다.")

    # DB에 재검사가 필요 없는 결과(14일 이내 악성)가 있으면 그대로 응답
    use_cache = db.enabled()
    if use_cache:
        try:
            cached = scan_cache.lookup(url)
        except Exception:  # noqa: BLE001 - DB 장애여도 외부 API 검사는 계속한다
            app.logger.exception("URL 검사 DB 조회 실패")
            cached = None
        if cached is not None:
            # 저장된 1차 결과로 판정을 다시 계산한다 (assessment가 없던 예전 행, 판정 규칙 변경 대응)
            if isinstance(cached.get("results"), dict):
                cached["assessment"] = assess_first_scan(cached["results"])
            return jsonify(cached)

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
                "외부 API 검사 결과를 "
                "확인하지 못했습니다."
            ),
            "results": results,
            "assessment": assess_first_scan(results),
        }), 502

    complete = success_count == len(providers)

    response = {
        "status": "COMPLETED" if complete else "PARTIAL",
        "url": url,
        "message": build_scan_message(results, complete),
        "results": results,
        "assessment": assess_first_scan(results),
    }

    # 처음 검사한 URL은 저장, 재검사한 URL은 결과를 갱신
    if use_cache:
        try:
            response = scan_cache.save(url, response)
        except Exception:  # noqa: BLE001 - 저장 실패여도 검사 결과는 응답한다
            app.logger.exception("URL 검사 DB 저장 실패")

    return jsonify(response)


@app.post("/api/scan/deep")
def scan_deep():
    return submit_scan("browser.deep_scan")


@app.post("/api/scan/url-model")
def scan_url_model():
    return submit_scan("browser.url_scan")


@app.post("/api/scan/cloaking")
def scan_cloaking():
    return submit_scan("android.cloaking_scan", expires=int(os.environ.get("ANDROID_QUEUE_EXPIRES_SECONDS", "1800")))


def submit_scan(task_name, expires=30):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response("JSON 객체로 요청하세요.")
    try:
        url = validate_url_format(data.get("url"))
    except ValueError as error:
        return error_response(str(error))
    if not url_is_public(url):
        return error_response("내부망·로컬 주소이거나 존재하지 않는 도메인입니다.")
    registry_key = None
    try:
        options = {"args": [url], "expires": expires, "retry": False}
        if task_name == "android.cloaking_scan":
            # Keep a small registration marker so an expired, never-consumed Android
            # message does not look PENDING forever. Existing task contracts are unchanged.
            task_id = str(uuid4())
            registry_key = f"nemonemo:cloaking:{task_id}"
            result_ttl = int(os.environ.get("ANDROID_RESULT_EXPIRES_SECONDS", "86400"))
            celery.backend.client.setex(registry_key, expires + result_ttl + 900,
                                       json.dumps({"queue_deadline": time.time() + expires}))
            options["task_id"] = task_id
        task = celery.send_task(task_name, **options)
    except Exception:
        if registry_key:
            try:
                celery.backend.client.delete(registry_key)
            except Exception:
                pass
        return error_response("추가 검사를 등록하지 못했습니다.", 503)
    return jsonify(scan_id=task.id, status="queued", url=url), 202


@app.get("/api/scan/<scan_id>")
def scan_result(scan_id):
    try:
        if str(UUID(scan_id)) != scan_id:
            raise ValueError
    except ValueError:
        return error_response("올바른 검사 ID가 아닙니다.")
    try:
        res = AsyncResult(scan_id, app=celery)
        state = res.state  # PENDING / STARTED / SUCCESS / FAILURE
        marker = celery.backend.client.get(f"nemonemo:cloaking:{scan_id}")
        if state == "PENDING" and isinstance(marker, (bytes, str)):
            if time.time() > json.loads(marker)["queue_deadline"]:
                return jsonify(scan_id=scan_id, status="failed", message="클로킹 검사 작업 또는 결과 보관 기간이 만료되었습니다."), 500
    except Exception:
        return error_response("추가 검사 결과를 조회하지 못했습니다.", 503)
    if state == "SUCCESS":
        result = res.result
        save_additional_once(scan_id, result)
        return jsonify(
            scan_id=scan_id,
            status="done",
            result=result,
            assessment=assess_additional_scan(result),
        )
    if state in ("FAILURE", "REVOKED"):
        return jsonify(scan_id=scan_id, status="failed", message="추가 검사가 실패하거나 만료되었습니다."), 500
    return jsonify(scan_id=scan_id, status=state.lower())


def save_additional_once(scan_id, result):
    """추가검사 완료 결과를 DB에 반영한다. 앱이 같은 scan_id를 여러 번 조회해도 한 번만 저장한다."""
    if not db.enabled():
        return
    claim = f"nemonemo:saved:{scan_id}"
    try:
        # Redis 결과 보관 시간(최대 하루)보다 길게 표시를 남긴다
        if not celery.backend.client.set(claim, "1", nx=True, ex=2 * 24 * 60 * 60):
            return
    except Exception:  # noqa: BLE001 - 표시를 못 남기면 그냥 저장한다(같은 결과라 다시 써도 무방)
        claim = None
    try:
        scan_cache.save_additional(scan_id, result)
    except Exception:  # noqa: BLE001 - 저장 실패여도 결과는 응답한다. 다음 조회 때 다시 시도
        app.logger.exception("추가검사 결과 DB 저장 실패")
        if claim:
            try:
                celery.backend.client.delete(claim)
            except Exception:  # noqa: BLE001
                pass


@app.errorhandler(413)
def request_too_large(error):
    return error_response("요청 데이터가 너무 큽니다.", 413)


# ---------- 개발용: 격리 확인 (DEBUG_ENDPOINTS=1일 때만) ----------
if os.environ.get("DEBUG_ENDPOINTS") == "1":

    @app.post("/api/debug/sandbox-selftest")
    def sandbox_selftest():
        res = celery.send_task("sandbox.selftest")
        try:
            return jsonify(res.get(timeout=30))
        except Exception as e:  # noqa: BLE001
            return jsonify(error=type(e).__name__), 504
