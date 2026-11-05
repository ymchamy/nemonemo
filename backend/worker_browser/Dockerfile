FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /app

COPY worker_browser/requirements.txt worker_browser/requirements-url-model.lock.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
 && playwright install --with-deps chromium \
 && rm -rf /var/lib/apt/lists/*

COPY common/ ./common/
COPY worker_browser/ .

# non-root 실행, /shared 소유권을 미리 맞춰둠 (named volume이 이 권한을 물려받음)
RUN useradd -u 10001 -m app && mkdir -p /shared && chown app:app /shared
USER app

CMD ["celery", "-A", "tasks", "worker", "-Q", "browser", "-c", "2", "-n", "browser@%h", "--loglevel=info"]
