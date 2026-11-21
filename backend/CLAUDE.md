# 네모네모 2차 검사 서버 (Docker)

화면 캡처 기반 악성 URL 탐지 앱의 서버. 안드로이드 앱이 URL을 보내면
1차 외부 API 검사 결과를 먼저 응답한다. 결과는 MySQL에 캐시한다(악성은 14일 재사용, 정상은 매번 재검사).
사용자가 앱에서 "추가 검사"를 누르면 Celery의 `browser.url_scan`으로 URL 문자열 모델을 실행한다.
페이지 수집과 JS 정적 검사는 별도 `/api/scan/deep` 작업으로 유지한다.

## 컨테이너 구성

| 서비스 | 베이스 | 네트워크 | 볼륨 | 역할 |
| --- | --- | --- | --- | --- |
| redis | redis:7-alpine | public, internal | 없음 | Celery 브로커 + 결과 저장. requirepass, 호스트 포트 미노출 |
| mysql | mysql:8.4 | db (인터넷 차단) | mysql-data | 1차 검사 결과 캐시(url_reputation). 호스트 포트 미노출 |
| flask | python:3.11-slim | public, db | 없음 | API 서버 (gunicorn, :5000) |
| worker-browser | python:3.11-slim + Playwright Chromium | public | shared(rw), ./models(ro) | JS 수집, URL 모델, JS 정적 모델 |
| worker-sandbox | python:3.11-slim | internal (인터넷 차단) | shared(ro) | 동적 분석 자리. 현재 더미 |

- `internal` 네트워크는 `internal: true` → 외부·DNS·호스트 PC 접근 불가. redis만 양쪽 네트워크에 연결.
- `db` 네트워크도 `internal: true` → mysql은 flask만 접근. DB 계정(db.env)은 mysql·flask에만 전달.
- `shared` 볼륨: browser가 `/shared/{scan_id}/js/{sha256}.js`로 저장, sandbox는 읽기 전용.
- `./models`: 학습된 모델 파일만 둔다 (코드 아님). `url_model.pkl`, `js_static.bin`, `js_static.json`.

## 폴더 구조

```
docker-compose.yml
.env.example              # REDIS_PASSWORD, API_KEY, FLASK_BIND, DEBUG_ENDPOINTS
db.env.example            # MYSQL_DATABASE/USER/PASSWORD (mysql, flask 전용)
db/init/                  # mysql 최초 생성 시 실행할 테이블 SQL
common/
  celery_app.py           # 공통 Celery 설정 (JSON 직렬화, 큐 라우팅)
  netguard.py             # SSRF 방지: 사설·로컬 IP 차단
server/                   # flask
  app.py                  # /api/health, /api/scan, /api/scan/deep, /api/scan/<id>, /api/debug/sandbox-selftest
  db.py                   # MySQL 연결 (DB_HOST 없으면 캐시 비활성)
  scan_cache.py           # /api/scan 결과 캐시, 악성 판정(judge), 14일 재검사 정책
db_viewer/                # 혼자 확인용 DB 화면(표 보기·수정·삭제, 로그인 기록). profile dbgui, 127.0.0.1:8081만
worker_browser/
  tasks.py                # browser.deep_scan
  collect.py              # Playwright 방문, JS 수집, 요청별 내부망 차단
  url_model/              # 동결된 HGB31/0.5 모델용 71개 특징과 score_url
  static_model/           # js_features.py(학습 코드로 교체 예정), __init__.py(score_js_dir)
worker_sandbox/
  tasks.py                # sandbox.dynamic_scan(더미), sandbox.selftest(격리 확인)
models/                   # bind mount; 검증된 배포용 url_model.pkl만 Git에 포함
```

## 요청 흐름

앱의 `POST /api/scan` → 외부 API 검사 결과 표시. 이 경로는 모델 작업을 등록하지 않는다.
사용자가 "추가 검사" 클릭 → `POST /api/scan/url-model` → `browser.url_scan` 등록 →
`GET /api/scan/<scan_id>`로 결과 조회 → 점수·피싱 판정·50% 기준 표시.
추가 검사 대기는 앱에서 45초로 제한한다. 모델 오류는 확인 불가로 표시하며 1차 결과를 유지한다.
입력 URL 또는 QR 이미지를 변경하면 두 검사 결과를 초기화한다.

1. `POST /api/scan/deep {"url": ...}` → URL 검증(http/https, 공인 IP) → `send_task("browser.deep_scan")` → `scan_id` 반환 (202)
2. worker-browser: URL 모델 점수 → Playwright 모바일 크롬(Pixel 5)으로 방문 → 외부·인라인 JS 저장 → 최종 URL이 다르면 URL 모델 한 번 더 → 정적 모델 점수(max/평균)
3. 결과를 redis에 저장. `cloaking`, `dynamic_js`는 아직 `null`
4. `GET /api/scan/<scan_id>` → queued / started / done / failed

## 반드시 지킬 규칙

- **Python 3.11 고정** (esprima 빌드 문제). fastText는 `fasttext-wheel` + `numpy<2`.
- **Celery는 JSON 직렬화만** (`task_serializer`, `result_serializer`, `accept_content` 모두 json). pickle 금지.
- **flask는 워커 코드를 import하지 않는다.** 작업은 `send_task("이름")`으로만 등록. 작업 이름 접두어 `browser.*` / `sandbox.*`로 큐가 갈린다.
- **sandbox는 실행 중 인터넷이 없다.** 필요한 패키지·브라우저는 전부 Dockerfile 빌드 단계에서 설치.
- **수집 JS는 browser에서 절대 Node 등으로 실행하지 않는다.** 정적 분석은 코드 읽기만.
- **SSRF 방지 유지**: flask 입력 검사 + 워커 재검사 + Playwright `ctx.route`로 모든 요청 검사, WebSocket 미연결, Service Worker 차단, 다운로드 거부.
- **파일명은 내용 해시**로만. URL에서 온 문자열을 경로에 쓰지 않는다. 파일 1MB, 검사당 10MB, 100개 상한, 1시간 후 삭제.
- **모든 컨테이너 non-root(uid 10001)**, `read_only`, `cap_drop: ALL`, `no-new-privileges`. 쓰기는 `/tmp`(tmpfs)와 `/shared`(browser만).
- **학습·추론 특징 추출 코드는 동일해야 한다.** `url_features.py`, `js_features.py`는 학습 코드로 교체하고 특징 순서를 바꾸지 않는다.
- URL 모델은 `20261105T080332_635688Z_4a9f7672`의 원본 `url_model.pkl`, 임계값 0.5를 사용한다. SHA-256 검증을 유지한다.
- 모델 파일이 없으면 에러 대신 `{"status": "model_missing"}`을 반환한다.

## 미정 / 이후 작업

- 악성 판정 기준: 지금은 외부 API 중 하나라도 탐지면 악성(`scan_cache.judge`). JS 정적/동적, 클로킹, URL 모델 포함 최종 점수 기준이 정해지면 교체
- 추가검사 결과 DB 저장 (결정됨, 미구현): 지금 url-model·deep 결과는 Redis에 1시간만 남는다. URL 기준으로 MySQL에 저장하고, DB에 있는 URL 재요청 시 1차 결과와 마지막 추가검사 결과를 함께 제공. 저장은 flask(`GET /api/scan/<id>` 완료 시)에서 하고 worker-browser는 db 네트워크에 붙이지 않는다
- 클로킹 탐지 (모바일 크롬 / WebView / Googlebot UA × 2회, 최종 URL·상태코드·리다이렉트·pHash 비교)
- 동적 분석 방식 미정. 어떤 방식이든 sandbox(격리)에서 실행
- 동적 분석 붙이기 전: Redis ACL로 sandbox 계정 권한 축소
- 알려진 한계: DNS 리바인딩, Chromium 자체 샌드박스 비활성(컨테이너 제한으로 대체)

## 자주 쓰는 명령

```powershell
copy .env.example .env
copy server.env.example server.env   # 외부 API 키 (flask 전용)
copy db.env.example db.env           # MySQL 계정 (mysql, flask 전용)
docker compose up -d --build
docker compose ps
docker compose logs -f worker-browser
docker compose up -d --build worker-browser     # 한 컨테이너만 다시 빌드
docker compose restart worker-browser           # 모델 파일 교체 후
docker compose --profile dbgui up -d --build db-viewer  # DB 보기 → http://127.0.0.1:8081 (끄기: docker compose stop db-viewer)

curl.exe http://localhost:5000/api/health
curl.exe -X POST http://localhost:5000/api/scan/deep -H "Content-Type: application/json" -d '{\"url\":\"https://example.com\"}'
curl.exe http://localhost:5000/api/scan/<scan_id>
curl.exe -X POST http://localhost:5000/api/debug/sandbox-selftest   # isolated_ok: true 여야 정상
```

## 작업 시 주의

- `docker compose down -v`는 shared, mysql-data 볼륨을 지운다(검사 결과 DB 삭제). 실행 전 확인.
- `db/init/*.sql`은 mysql-data 볼륨이 비어 있을 때만 실행된다. 스키마 변경은 기존 DB에 직접 반영.
- `.env`와 `models/`의 다른 파일은 커밋하지 않는다. SHA-256이 코드에 고정된 배포용 `models/url_model.pkl`만 예외다.
- 환경은 Windows + Docker Desktop. 명령 예시는 PowerShell 기준.
