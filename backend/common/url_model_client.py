"""Bridge the legacy browser/fastText runtime to the separate URL model queue."""
from .celery_app import app


def score_url(url):
    try:
        # A separate worker consumes this queue, avoiding a same-queue deadlock.
        task = app.send_task("url.score", args=[url], expires=60)
        return task.get(timeout=35, disable_sync_subtasks=False)
    except Exception as error:
        return {"score": None, "status": f"error:{type(error).__name__}"}
