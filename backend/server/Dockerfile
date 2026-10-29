FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY common/ ./common/
COPY server/ .

RUN useradd -u 10001 -m app
USER app

EXPOSE 5000
# 외부 API가 최대 90초 걸리고 앱 읽기 제한이 120초라 timeout은 120
CMD ["gunicorn", "-b", "0.0.0.0:5000", "-w", "2", "--timeout", "120", "app:app"]
