"""browser 큐 작업: 수집 + URL 모델 + JS 정적 모델 + 동적 분석 호출."""
import time

from common.celery_app import app  # noqa: F401  (celery -A tasks 가 app을 찾음)
from common.netguard import url_is_public

from collect import cleanup_old, collect
from static_model import score_js_dir
from url_model import score_url

SANDBOX_WAIT_SEC = 80   # sandbox 작업 한도(75초) + 큐 대기 여유. HTML+폼 입력 실측: 평균 6.6초, 99.9% 22초


@app.task(name="browser.url_scan", bind=True, time_limit=15, soft_time_limit=12)
def url_scan(self, url):
    """Run lexical inference only; no browser navigation or JS collection."""
    result = {"scan_id": self.request.id, "url": url}
    if not url_is_public(url):
        return {**result, "url_model": {"score": None, "status": "blocked_non_public_url"}}
    return {**result, "url_model": score_url(url)}


def run_dynamic(scan_id):
    """수집이 끝난 뒤 sandbox 큐에 동적 분석을 맡기고 결과를 기다린다.
    (다른 큐의 워커가 처리하므로 교착 없음)"""
    try:
        task = app.send_task("sandbox.dynamic_scan", args=[scan_id], expires=60)
        return task.get(timeout=SANDBOX_WAIT_SEC, disable_sync_subtasks=False)
    except Exception as error:  # noqa: BLE001
        return {"status": f"error:{type(error).__name__}"}


@app.task(name="browser.deep_scan", bind=True, time_limit=180, soft_time_limit=150)
def deep_scan(self, url):
    scan_id = self.request.id
    cleanup_old()

    # flask에서 검사했더라도 큐에 직접 들어온 작업일 수 있으니 한 번 더 확인
    if not url_is_public(url):
        return {"scan_id": scan_id, "url": url, "error": "blocked_non_public_url"}

    timing = {}
    t = time.perf_counter()
    result = {"scan_id": scan_id, "url": url, "url_model": score_url(url)}
    timing["url_ms"] = round((time.perf_counter() - t) * 1000, 1)

    t = time.perf_counter()
    col = collect(url, scan_id)
    timing["collect_ms"] = round((time.perf_counter() - t) * 1000, 1)
    result["collect"] = {k: v for k, v in col.items() if k != "js_dir"}

    t = time.perf_counter()
    result["static_js"] = score_js_dir(col["js_dir"]) if col.get("js_dir") else None
    timing["static_ms"] = round((time.perf_counter() - t) * 1000, 1)
    result["cloaking"] = None
    t = time.perf_counter()
    result["dynamic_js"] = run_dynamic(scan_id) if col.get("js_files") else {"status": "no_js"}
    timing["dynamic_ms"] = round((time.perf_counter() - t) * 1000, 1)
    result["timing"] = timing
    return result
