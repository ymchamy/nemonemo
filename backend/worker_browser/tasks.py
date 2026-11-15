"""browser 큐 작업: 수집 + URL 모델 + JS 정적 모델 + 동적 분석 호출."""
from common.celery_app import app  # noqa: F401  (celery -A tasks 가 app을 찾음)
from common.netguard import url_is_public

from collect import cleanup_old, collect
from static_model import score_js_dir
from common.url_model_client import score_url

SANDBOX_WAIT_SEC = 45

SANDBOX_WAIT_SEC = 45


def run_dynamic(scan_id):
    """수집이 끝난 뒤 sandbox 큐에 동적 분석을 맡기고 결과를 기다린다.
    (url.score와 같은 방식: 다른 큐의 워커가 처리하므로 교착 없음)"""
    try:
        task = app.send_task("sandbox.dynamic_scan", args=[scan_id], expires=60)
        return task.get(timeout=SANDBOX_WAIT_SEC, disable_sync_subtasks=False)
    except Exception as error:  # noqa: BLE001
        return {"status": f"error:{type(error).__name__}"}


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

    result = {"scan_id": scan_id, "url": url, "url_model": score_url(url)}

    col = collect(url, scan_id)
    result["collect"] = {k: v for k, v in col.items() if k != "js_dir"}

    final_url = col.get("final_url")
    if final_url and final_url != url:
        result["url_model_final"] = score_url(final_url)

    result["static_js"] = score_js_dir(col["js_dir"]) if col.get("js_dir") else None
    result["cloaking"] = None
    result["dynamic_js"] = run_dynamic(scan_id) if col.get("js_files") else {"status": "no_js"}
    return result