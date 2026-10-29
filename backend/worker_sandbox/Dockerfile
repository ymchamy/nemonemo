FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOME=/tmp
WORKDIR /app

COPY worker_sandbox/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# 동적 분석에 Playwright를 쓰게 되면 여기서 설치 (빌드 시점엔 인터넷 O)
# RUN playwright install --with-deps chromium

COPY common/ ./common/
COPY worker_sandbox/ .

RUN useradd -u 10001 -m app && mkdir -p /shared && chown app:app /shared
USER app

CMD ["celery", "-A", "tasks", "worker", "-Q", "sandbox", "-c", "1", "-n", "sandbox@%h", "--loglevel=info"]
