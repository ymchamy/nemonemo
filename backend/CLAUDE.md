# 네모네모 2차 검사 서버 (Docker)

화면 캡처 기반 악성 URL 탐지 앱의 서버. 안드로이드 앱이 URL을 보내면
1차 외부 API 검사 결과를 먼저 응답한다. 사용자가 앱에서 "추가 검사"(버튼 하나)를 누르면
`/api/scan/deep`(입력 URL 모델, JS 정적·동적)과 `/api/scan/cloaking`이 동시에 실행된다.
모든 결과는 MySQL `url_reputation`의 URL당 1행에 저장한다(악성은 14일 재사용, 정상은 매번 재검사).

## 컨테이너 구성

| 서비스 | 베이스 | 네트워크 | 볼륨 | 역할 |
| --- | --- | --- | --- | --- |
| redis | redis:7-alpine | public, internal | 없음 | Celery 브로커 + 결과 저장. requirepass, 호스트 포트 미노출 |
| mysql | mysql:8.4 | db (인터넷 차단) | mysql-data | 검사 결과(url_reputation: 1차·URL 모델·JS·클로킹). 호스트 포트 미노출 |
| flask | python:3.11-slim | public, db | 없음 | API 서버 (gunicorn, :5000) |
| worker-browser | python:3.11-slim + Playwright Chromium | public | shared(rw), ./models(ro) | JS 수집, URL 모델, JS 정적 모델 |
| worker-sandbox | python:3.11-slim | internal (인터넷 차단) | shared(ro), ./models(ro) | JS 동적 분석 (방문 페이지 HTML + 폼 입력) |

- `internal` 네트워크는 `internal: true` → 외부·DNS·호스트 PC 접근 불가. redis만 양쪽 네트워크에 연결.
- `db` 네트워크도 `internal: true` → mysql은 flask만 접근. DB 계정(db.env)은 mysql·flask에만 전달.
- `shared` 볼륨: browser가 `/shared/{scan_id}/js/{sha256}.js`, `page.html`(JS 실행 후 DOM, 스크립트 내용 제외, 3MB 상한), `manifest.json`으로 저장, sandbox는 읽기 전용.
- `./models`: 학습된 모델 파일만 둔다 (코드 아님). `url_model.pkl`, `js_static.bin`, `js_static.json`, `dynamic_rf_form44.pkl`(동적, 임계값 0.832).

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
  scan_cache.py           # 검사 결과 저장(1차 save, 추가검사 save_additional), 종합 판정(combine), 14일 재검사 정책
db_viewer/                # 혼자 확인용 DB 화면(검사별 악성 여부·결과 보기, 수정·삭제, 로그인 기록). profile dbgui, 127.0.0.1:8081만
worker_browser/
  tasks.py                # browser.deep_scan
  collect.py              # Playwright 방문, JS 수집, 요청별 내부망 차단
  url_model/              # 동결된 HGB31/0.5 모델용 71개 특징과 score_url
  static_model/           # js_features.py(학습 코드로 교체 예정), __init__.py(score_js_dir)
worker_sandbox/
  tasks.py                # sandbox.dynamic_scan(page.html + JS 실행, 폼 입력), sandbox.selftest(격리 확인)
models/                   # bind mount; 검증된 배포용 url_model.pkl만 Git에 포함
```

## 요청 흐름

앱의 `POST /api/scan` → 외부 API 검사 결과 표시. 이 경로는 모델 작업을 등록하지 않는다.
사용자가 "추가 검사"(버튼 하나) 클릭 → `POST /api/scan/deep`과 `POST /api/scan/cloaking`을 동시에 등록 →
각각 `GET /api/scan/<scan_id>`로 조회. deep은 앱에서 최대 200초, 클로킹은 최대 46분 대기.
URL·JS 결과가 먼저 나오면 바로 표시하고, 클로킹만 남았을 때는 입력·1차 검사를 다시 할 수 있다.
입력 URL 또는 QR 이미지를 바꾸면 결과를 지우고 진행 중인 추가 검사 대기를 취소한다.
`/api/scan/url-model`(URL 모델만)은 서버에 남아 있지만 앱은 쓰지 않는다(deep에 같은 결과 포함).

1. `POST /api/scan/deep {"url": ...}` → URL 검증(http/https, 공인 IP) → `send_task("browser.deep_scan")` → `scan_id` 반환 (202)
2. worker-browser: URL 모델 점수 → Playwright 모바일 크롬(Pixel 5)으로 방문 → 외부·인라인 JS 저장(리다이렉트 후 최종 페이지 기준) → 정적 모델 점수(max/평균). 최종 URL 문자열은 검사하지 않고 방문 정보로만 표시
3. worker-sandbox: page.html 위에서 JS 실행 + 폼에 가짜 값 입력·제출 → 동적 피처 44개 → `dynamic_rf_form44.pkl` 점수 (학습 추출 `build_from_processed.py`와 같은 방식)
4. 결과를 redis에 저장. deep 안의 `cloaking`은 `null` (클로킹은 `/api/scan/cloaking`)
5. `GET /api/scan/<scan_id>` → queued / started / done / failed

### DB 저장 (`url_reputation`, URL당 1행, `server/scan_cache.py`)

| 칼럼 | 내용 |
| --- | --- |
| `result_json`, `api_malicious` | 1차 외부 API |
| `url_model_json`, `url_model_malicious` | URL 모델 `{"input"}`: 입력 URL 문자열. 피싱이면 1 |
| `deep_json`, `deep_malicious` | JS 정적 `suspicious` 또는 JS 동적 `phishing`이면 1 (deep_json에는 URL 모델 부분 제외) |
| `cloaking_json`, `cloaking_malicious` | `difference`면 1, `no_signal`·`inconclusive`는 0, completion=failed는 NULL |
| `is_malicious` | 위 4개 중 하나라도 1이면 1. `recheck_required` = 악성이면 0, 아니면 1 |
| `checked_at` | 결과가 저장된 시각(1차·추가검사 저장 때마다 갱신). 14일 판단 기준 |

- 악성 여부 칼럼: NULL = 검사 안 함/판정 불가, 0 = 정상, 1 = 악성.
- 1차 검사: 새 URL은 INSERT, 재검사는 UPDATE. **1차가 새로 실행되면 새 회차** → 같은 행의 추가검사 칸을 비운다(이전 결과가 판정에 섞이지 않게).
- 추가검사: `GET /api/scan/<id>`가 SUCCESS를 받을 때 flask가 해당 칸을 UPDATE하고 종합 판정을 다시 계산한다.
  같은 scan_id는 Redis 표시(`nemonemo:saved:<id>`, 2일)로 한 번만 저장. worker는 db 네트워크에 붙지 않는다.
  1차 결과 없이 추가검사가 먼저 오면(1차 외부 API 전부 실패 등) 빈 행을 만들어 저장하고, 다음 `/api/scan`은 1차 검사를 실행한다.
- 스키마: `db/init/001_*.sql`(테이블), `002_*.sql`(칼럼 추가). 기존 DB에는 002를 한 번 직접 실행.

## 반드시 지킬 규칙

- **Python 3.11 고정** (esprima 빌드 문제). fastText는 `fasttext-wheel` + `numpy<2`.
- **Celery는 JSON 직렬화만** (`task_serializer`, `result_serializer`, `accept_content` 모두 json). pickle 금지.
- **flask는 워커 코드를 import하지 않는다.** 작업은 `send_task("이름")`으로만 등록. 작업 이름 접두어 `browser.*` / `sandbox.*`로 큐가 갈린다.
- **sandbox는 실행 중 인터넷이 없다.** 필요한 패키지·브라우저는 전부 Dockerfile 빌드 단계에서 설치.
- **수집 JS는 browser에서 절대 Node 등으로 실행하지 않는다.** 정적 분석은 코드 읽기만.
- **SSRF 방지 유지**: flask 입력 검사 + 워커 재검사 + Playwright `ctx.route`로 모든 요청 검사, WebSocket 미연결, Service Worker 차단, 다운로드 거부.
- **파일명은 내용 해시**로만. URL에서 온 문자열을 경로에 쓰지 않는다. JS 파일 1MB·page.html 3MB, 검사당 10MB, 100개 상한, 1시간 후 삭제.
- **모든 컨테이너 non-root(uid 10001)**, `read_only`, `cap_drop: ALL`, `no-new-privileges`. 쓰기는 `/tmp`(tmpfs)와 `/shared`(browser만).
- **학습·추론 특징 추출 코드는 동일해야 한다.** `url_features.py`, `js_features.py`는 학습 코드로 교체하고 특징 순서를 바꾸지 않는다.
- URL 모델은 `20261105T080332_635688Z_4a9f7672`의 원본 `url_model.pkl`, 임계값 0.5를 사용한다. SHA-256 검증을 유지한다.
- 모델 파일이 없으면 에러 대신 `{"status": "model_missing"}`을 반환한다.

## 미정 / 이후 작업

- UI 재설계 후: 저장된 추가검사·클로킹 결과를 앱에 돌려주는 기능 (지금은 저장만. 캐시 응답은 1차 결과만)
- 모델 오탐: URL 모델이 example.com을, JS 정적 모델이 github.com을 악성으로 판정. "하나라도 악성" 정책이라 14일간 악성으로 캐시됨
- 클로킹 실행 환경: worker-android(`--profile android`) + android_runner + AVD 설정 필요 (android_runner/README.md)
- 동적 분석: page.html이 없거나 3MB를 넘으면 가짜 로그인 폼 템플릿으로 실행 (학습 HTML의 약 0.2%가 3MB 초과)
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
