"""browser 큐 작업: 수집 + URL 모델 + JS 정적 모델."""
from common.celery_app import app  # noqa: F401  (celery -A tasks 가 app을 찾음)
from common.netguard import url_is_public

from collect import cleanup_old, collect
from static_model import score_js_dir
from url_model import score_url


@app.task(name="browser.url_scan", bind=True, time_limit=15, soft_time_limit=12)
def url_scan(self, url):
    """Run lexical inference only; no browser navigation or JS collection."""
    result = {"scan_id": self.request.id, "url": url}
    if not url_is_public(url):
        return {**result, "url_model": {"score": None, "status": "blocked_non_public_url"}}
    return {**result, "url_model": score_url(url)}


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
    result["dynamic_js"] = None
    return result
