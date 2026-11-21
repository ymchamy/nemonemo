FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

COPY db_viewer/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# DB 연결 코드는 flask 서버와 같은 파일을 쓴다
COPY server/db.py .
COPY db_viewer/ .

RUN useradd -u 10001 -m app
USER app

EXPOSE 8080
# 세션 키를 프로세스 안에서 만들므로 워커는 1개
CMD ["gunicorn", "-b", "0.0.0.0:8080", "-w", "1", "--threads", "4", "app:app"]
