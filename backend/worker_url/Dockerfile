FROM python:3.13.7-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
WORKDIR /app
COPY worker_url/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY common/ ./common/
COPY worker_browser/url_model/ ./url_model/
COPY worker_url/tasks.py .
RUN useradd -u 10001 -m app
USER app
CMD ["celery", "-A", "tasks", "worker", "-Q", "url", "-c", "2", "-n", "url@%h", "--loglevel=info"]
