"""모든 컨테이너가 공유하는 Celery 설정."""
import os

from celery import Celery

_password = os.environ["REDIS_PASSWORD"]
_host = os.environ.get("REDIS_HOST", "redis")
REDIS_URL = f"redis://:{_password}@{_host}:6379/0"

app = Celery("nemonemo", broker=REDIS_URL, backend=REDIS_URL)

app.conf.update(
    # 보안: pickle 금지, JSON만 허용
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    # 작업 이름 접두어로 큐 분리
    task_routes={
        "browser.*": {"queue": "browser"},
        "sandbox.*": {"queue": "sandbox"},
        "android.*": {"queue": "android"},
    },
    task_track_started=True,          # 조회 시 STARTED 상태 표시
    result_expires=int(os.environ.get("CELERY_RESULT_EXPIRES_SECONDS", "3600")),
    task_acks_late=True,
    worker_prefetch_multiplier=1,     # 무거운 작업이라 하나씩 가져감
    broker_connection_retry_on_startup=True,
)
