FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOME=/tmp \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app

COPY worker_sandbox/requirements.txt .
# 빌드 시점엔 인터넷 O → 패키지와 Chromium을 여기서 모두 설치
RUN pip install --no-cache-dir -r requirements.txt \
 && playwright install --with-deps chromium \
 && rm -rf /var/lib/apt/lists/*

COPY common/ ./common/
COPY worker_sandbox/ .

RUN useradd -u 10001 -m app && mkdir -p /shared && chown app:app /shared
USER app

CMD ["celery", "-A", "tasks", "worker", "-Q", "sandbox", "-c", "1", "-n", "sandbox@%h", "--loglevel=info"]
