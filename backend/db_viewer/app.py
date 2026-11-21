"""URL 검사 DB 보기 (혼자 확인용).

- 로그인: db.env의 MYSQL_USER / MYSQL_PASSWORD
- url_reputation 표 보기(1차·URL 모델·JS·클로킹 결과), 행 수정·삭제
- 로그인 기록(viewer_login_log)
docker compose --profile dbgui up -d db-viewer → http://127.0.0.1:8081
"""
import hmac
import os
import secrets
import time
from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import Flask, abort, flash, redirect, render_template, request, session, url_for

from db import db_cursor

app = Flask(__name__)
# 단일 프로세스(gunicorn -w 1)라 시작할 때 만든 키로 충분하다. 재시작하면 다시 로그인.
app.secret_key = secrets.token_bytes(32)
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Strict")

KST = timezone(timedelta(hours=9))
MAX_ROWS = 1000

CREATE_LOGIN_LOG = """
    CREATE TABLE IF NOT EXISTS viewer_login_log (
        id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        username   VARCHAR(100)    NOT NULL,
        success    TINYINT(1)      NOT NULL,
        ip         VARCHAR(45)     NULL,
        created_at DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
"""
_log_table_ready = False


def ensure_log_table():
    # 이미 만들어진 DB에도 적용되도록 init SQL 대신 여기서 만든다.
    global _log_table_ready
    if not _log_table_ready:
        with db_cursor() as cursor:
            cursor.execute(CREATE_LOGIN_LOG)
        _log_table_ready = True


def to_kst(value):
    if not isinstance(value, datetime):
        return ""
    return value.replace(tzinfo=timezone.utc).astimezone(KST).strftime("%Y-%m-%d %H:%M:%S")


def kst_input_to_utc(text):
    local = datetime.strptime(text, "%Y-%m-%dT%H:%M:%S" if text.count(":") == 2 else "%Y-%m-%dT%H:%M")
    return local.replace(tzinfo=KST).astimezone(timezone.utc).replace(tzinfo=None)


def csrf_token():
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return session["csrf"]


app.jinja_env.globals["csrf_token"] = csrf_token


@app.before_request
def check_csrf():
    if request.method == "POST":
        sent = request.form.get("csrf", "")
        if not hmac.compare_digest(sent, session.get("csrf", "")):
            abort(400)


def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        if not session.get("user"):
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapper


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "GET":
        return render_template("login.html")

    username = request.form.get("username", "")[:100]
    password = request.form.get("password", "")
    ok = (
        hmac.compare_digest(username.encode(), os.environ["MYSQL_USER"].encode())
        and hmac.compare_digest(password.encode(), os.environ["MYSQL_PASSWORD"].encode())
    )

    ensure_log_table()
    with db_cursor() as cursor:
        cursor.execute(
            "INSERT INTO viewer_login_log (username, success, ip) VALUES (%s, %s, %s)",
            (username, int(ok), (request.remote_addr or "")[:45]),
        )

    if not ok:
        time.sleep(1)  # 비밀번호 대입 속도 늦추기
        flash("아이디 또는 비밀번호가 틀렸습니다.")
        return redirect(url_for("login"))

    session.clear()
    session["user"] = username
    return redirect(url_for("index"))


@app.post("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.get("/")
@login_required
def index():
    with db_cursor() as cursor:
        cursor.execute(
            """
            SELECT id, url, is_malicious, threat_type, source, checked_at, recheck_required,
                   (is_malicious = 1 AND checked_at < CURRENT_TIMESTAMP - INTERVAL 14 DAY) AS expired,
                   api_malicious, url_model_malicious, deep_malicious, cloaking_malicious,
                   JSON_PRETTY(result_json) AS result_json,
                   JSON_PRETTY(url_model_json) AS url_model_json,
                   JSON_PRETTY(deep_json) AS deep_json,
                   JSON_PRETTY(cloaking_json) AS cloaking_json
            FROM url_reputation
            ORDER BY checked_at DESC
            LIMIT %s
            """,
            (MAX_ROWS,),
        )
        rows = cursor.fetchall()
        cursor.execute("SELECT COUNT(*) AS n, COALESCE(SUM(is_malicious), 0) AS bad FROM url_reputation")
        stats = cursor.fetchone()

    for row in rows:
        row["checked_at_kst"] = to_kst(row["checked_at"])
        row["checked_at_input"] = (
            row["checked_at"].replace(tzinfo=timezone.utc).astimezone(KST).strftime("%Y-%m-%dT%H:%M:%S")
            if isinstance(row["checked_at"], datetime) else ""
        )
    return render_template("index.html", rows=rows, stats=stats, max_rows=MAX_ROWS)


@app.post("/rows/<int:row_id>")
@login_required
def update_row(row_id):
    try:
        is_malicious = int(request.form["is_malicious"])
        recheck_required = int(request.form["recheck_required"])
        if is_malicious not in (0, 1) or recheck_required not in (0, 1):
            raise ValueError
        threat_type = request.form.get("threat_type", "").strip()[:100] or None
        checked_at = kst_input_to_utc(request.form["checked_at"])
    except (KeyError, ValueError):
        flash(f"#{row_id} 수정 실패: 입력값을 확인하세요.")
        return redirect(url_for("index"))

    with db_cursor() as cursor:
        cursor.execute(
            """
            UPDATE url_reputation
            SET is_malicious = %s, recheck_required = %s, threat_type = %s, checked_at = %s
            WHERE id = %s
            """,
            (is_malicious, recheck_required, threat_type, checked_at, row_id),
        )
    flash(f"#{row_id} 저장했습니다.")
    return redirect(url_for("index"))


@app.post("/rows/delete")
@login_required
def delete_rows():
    ids = []
    for value in request.form.getlist("ids"):
        if value.isdigit():
            ids.append(int(value))
    if not ids:
        flash("삭제할 행을 선택하세요.")
        return redirect(url_for("index"))

    placeholders = ",".join(["%s"] * len(ids))
    with db_cursor() as cursor:
        cursor.execute(f"DELETE FROM url_reputation WHERE id IN ({placeholders})", ids)
        deleted = cursor.rowcount
    flash(f"{deleted}개 행을 삭제했습니다.")
    return redirect(url_for("index"))


@app.get("/logins")
@login_required
def logins():
    ensure_log_table()
    with db_cursor() as cursor:
        cursor.execute(
            "SELECT username, success, ip, created_at FROM viewer_login_log ORDER BY id DESC LIMIT 200"
        )
        rows = cursor.fetchall()
    for row in rows:
        row["created_at_kst"] = to_kst(row["created_at"])
    return render_template("logins.html", rows=rows)
