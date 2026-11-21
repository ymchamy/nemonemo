FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY worker_android/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY common/ ./common/
COPY worker_android/ ./
RUN useradd -u 10002 -m app
USER app
CMD ["celery", "-A", "tasks", "worker", "-Q", "android", "-c", "1", "-n", "android@%h", "--loglevel=info"]
