"""URL-only inference; never launches a browser or downloads the target page."""
from common.celery_app import app
from common.netguard import url_is_public
from url_model import score_url


@app.task(name="url.score", time_limit=30, soft_time_limit=25)
def url_score(url):
    return score_url(url)


@app.task(name="url.scan", bind=True, time_limit=30, soft_time_limit=25)
def url_scan(self, url):
    result = {"scan_id": self.request.id, "url": url}
    if not url_is_public(url):
        return {**result, "error": "blocked_non_public_url"}
    return {**result, "url_model": score_url(url)}
