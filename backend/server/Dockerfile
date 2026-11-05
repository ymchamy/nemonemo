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
# 1차 외부 API 응답만 기다립니다. 추가 검사는 비동기 작업으로 등록합니다.
CMD ["gunicorn", "-b", "0.0.0.0:5000", "-w", "2", "--timeout", "120", "app:app"]
