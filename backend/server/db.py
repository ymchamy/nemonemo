"""MySQL 연결 (origin/db의 backend/db.py에서 옮김).

접속 정보는 docker-compose가 넣어 주는 환경 변수를 쓴다.
- DB_HOST, DB_PORT        : compose의 flask environment
- MYSQL_DATABASE/USER/PASSWORD : db.env (mysql 컨테이너와 같은 값)
"""
import os
from contextlib import contextmanager


def enabled():
    # DB_HOST가 없으면(로컬 단위 테스트 등) DB 캐시를 쓰지 않는다.
    return bool(os.environ.get("DB_HOST", "").strip())


def get_connection():
    # mysql 패키지가 없는 테스트 환경에서도 app.py를 import할 수 있게 여기서 import
    import mysql.connector

    return mysql.connector.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ.get("DB_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ["MYSQL_DATABASE"],
        charset="utf8mb4",
        collation="utf8mb4_unicode_ci",
        time_zone="+00:00",
        connection_timeout=5,
        autocommit=False,
    )


@contextmanager
def db_cursor():
    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)
        yield cursor
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        try:
            if cursor is not None:
                cursor.close()
        finally:
            connection.close()
