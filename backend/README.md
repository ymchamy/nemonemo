# 네모네모 2차 검사 서버 (Docker)

## 실제 Android 클로킹 검사

`POST /api/scan/cloaking` → Android 전용 Celery 큐 → 별도 실행기의 실제 Chrome/WebView
6회 방문 → Python pHash·탐색 비교 → 기존 `GET /api/scan/<scan_id>` 경로를 추가했습니다.
이용자용 `app` 모듈에는 클로킹 검사 버튼, 비동기 등록·조회, 보수적인 결과 표시가 연결되어 있습니다.
검사용 WebView는 저장소 루트의 별도 `cloakingProbe` 모듈입니다.

설치 순서, 환경변수, PowerShell API 예제, 결과 계약, 복구·보관 정책과 개발/운영 격리 차이는
**[Android 실행기 README](android_runner/README.md)**를 따르세요.
Android 서비스는 선택적 `android` Compose profile로 실행하며 기존 browser/sandbox 큐를 사용하지 않습니다.
각 개발자는 전용 AVD에서 preflight와 실제 통합 테스트를 다시 수행해야 합니다. 단위 테스트나 APK 빌드 성공을
실제 장치 또는 운영 네트워크 격리 검증 성공으로 해석하지 마세요. 로컬 JSON·PNG·로그·환경 파일은 GitHub에
커밋하지 않고 `.gitignore`가 적용되는 출력 경로에 보관합니다.

## 구성
| 컨테이너 | 네트워크 | 역할 |
| --- | --- | --- |
| redis | public + internal | Celery 작업 큐, 결과 저장 |
| mysql | db(인터넷 차단) | 검사 결과 저장 (`url_reputation`, URL당 1행) |
| flask | public + db | 1차 검사, 2차 작업 등록, 결과 조회 (:5000) |
| worker-browser | public | Playwright JS 수집, URL 모델, JS 정적 모델 |
| worker-sandbox | internal(인터넷 차단) | JS 동적 분석 (방문 페이지 HTML + 폼 입력, `dynamic_rf_form44.pkl`) |

## 실행 (Windows, Docker Desktop)
```powershell
copy .env.example .env      # 비밀번호 수정
copy server.env.example server.env   # 외부 API 키 입력 (flask 전용)
copy db.env.example db.env           # MySQL 계정 (mysql, flask 전용)
docker compose up -d --build
docker compose ps           # redis, mysql, flask, worker-browser, worker-sandbox 모두 running 확인
docker compose logs -f worker-browser
```

## 테스트 (PowerShell)
```powershell
# 1) 상태 확인
curl.exe http://localhost:5000/api/health

# 2) 2차 검사 등록 → scan_id 받음
curl.exe -X POST http://localhost:5000/api/scan/deep -H "Content-Type: application/json" -d '{\"url\":\"https://example.com\"}'

# 3) 결과 조회 (queued/started → done)
curl.exe http://localhost:5000/api/scan/<scan_id>

# 4) sandbox 격리 확인 → isolated_ok: true 여야 정상
curl.exe -X POST http://localhost:5000/api/debug/sandbox-selftest
docker compose exec worker-sandbox python -c "import socket;socket.create_connection(('1.1.1.1',443),timeout=3)"
#   → 에러(OSError)가 나야 정상
```

## 모델 넣기
현재 URL 모델은 `20261105T080332_635688Z_4a9f7672`의 HGB31이며 임계값은 0.5입니다.
배포용 URL 모델 바이너리 `models/url_model.pkl`은 Git에 포함되므로 저장소를 clone/pull하면 함께 내려받습니다.
로더가 모델의 SHA-256을 검증하며, 검증값과 다른 모델은 사용하지 않습니다.
Python 3.11과 `worker_browser/requirements-url-model.lock.txt`의 버전을 사용합니다.
모델·코드·의존성 변경 후에는 `docker compose up -d --build worker-browser flask`로 반영하세요.
- `url_model.pkl` : URL 문자열 모델 (없으면 `model_missing`, 불일치·로드 실패는 검사 불가)
- `js_static.bin`(약 800MB), `js_static.json` : JS 정적 모델 (없으면 `model_missing`)
- `dynamic_rf_form44.pkl` : JS 동적 모델, 피처 44개, 임계값 0.832 (없으면 `model_missing`)

`url_model.pkl` 외의 모델 파일은 Git에 없으므로 직접 받아 `models/`에 넣고
`docker compose restart worker-browser worker-sandbox`로 반영합니다.

교체해야 할 자리 표시 코드
- `worker_browser/static_model/js_features.py` → 학습에 쓴 AST 토큰화 코드

## 앱의 1차 검사와 추가 검사
URL 직접 입력과 QR 이미지에서 추출한 URL은 모두 `POST /api/scan`으로 전송됩니다.
1차 검사는 외부 API 3개의 결과만 응답하며 모델 작업을 자동 등록하지 않습니다. DB 조회는 추후 연결 예정입니다.
일부 외부 API만 성공하면 `PARTIAL`, 전체 실패는 HTTP 502입니다.
앱은 1차 결과를 먼저 표시하고, 사용자가 "추가 검사"를 눌렀을 때만 추가 검사를 시작합니다.
추가 검사 버튼 하나로 `POST /api/scan/deep`(URL 문자열 모델·페이지 방문·JS 정적·동적)과
`POST /api/scan/cloaking`(Android 클로킹)을 동시에 등록하고, 각 `scan_id`로 `GET /api/scan/<scan_id>`를 조회합니다.
deep은 최대 200초, 클로킹은 최대 46분 기다립니다. `/api/scan/url-model`(URL 모델만)은 서버에 남아 있지만 앱은 쓰지 않습니다.
결과는 끝나는 순서대로 표시합니다. 클로킹 검사는 오래 걸리므로 진행 중에도 URL 입력은 열려 있고, URL을 바꾸면 조회를 취소합니다.
URL 문자열 모델은 URL의 71개 특징만 추출하고 브라우저 방문이나 JS 수집은 하지 않습니다.
추가 결과의 `url_model`에 있는 `score`, `phishing`, `threshold`로 점수(백분율)·피싱 의심/미탐지·50% 기준을 표시합니다.
모델은 동결된 HGB31/0.5를 그대로 사용하며 판정은 반올림 전 확률 기준입니다.
모델 누락·오류·대기 시간 초과는 확인 불가로 표시하고 기존 1차 결과는 유지합니다.
외부 API가 전부 실패해도 유효한 URL의 응답을 받았다면 추가 검사를 실행할 수 있습니다.
URL이나 QR 이미지를 바꾸면 이전 결과와 추가 검사 버튼을 초기화합니다.

서버 재빌드에는 `.env`와 외부 API 키가 담긴 `server.env`가 필요합니다.

검증 명령:
```powershell
python -B -m unittest discover -s backend/tests -v   # 저장소 루트에서, Flask 테스트 환경
py -3.11 -m venv .venv-url-model
./.venv-url-model/Scripts/python.exe -m pip install -r backend/worker_browser/requirements-url-model.lock.txt
./.venv-url-model/Scripts/python.exe -B -m unittest discover -s backend/tests/model -v
./gradlew.bat connectedDebugAndroidTest
```
모델 검증에는 위 버전의 `backend/models/url_model.pkl`이 필요합니다.
검증 기준과 예제는 `backend/tests/model/fixtures/`에 포함되어 있어 로컬 학습 ZIP은 필요하지 않습니다.

에뮬레이터에서 직접 실행 (저장소 루트):
```powershell
./gradlew.bat :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.example.myapplication/.MainActivity
```
개발 서버 주소는 에뮬레이터의 `http://10.0.2.2:5000`입니다.
Android 37에서 로컬 네트워크 권한을 요청하면 허용한 뒤 1차 검사를 다시 누르세요.

## 성능 평가 (`eval/`)
문자열·JS 정적·JS 동적 모델과 OR 결합의 성능을 측정합니다. 서비스 코드와 모델을 그대로 쓰는
worker-browser 일회성 컨테이너에서 실행하므로, 위 모델 파일과 `.env`가 있고 redis·worker-browser·worker-sandbox가 떠 있어야 합니다.
- 스냅샷: `eval/data/phresh_final/phresh_final/` (PhreshPhish 200개, 저장된 HTML·JS, 접속 없음)
- 라이브: `eval/data/test_dataset_200_20261123.csv` (실제 사이트 200개 방문)

```powershell
# backend/에서. 먼저 --limit 3으로 확인한 뒤 전체 실행. 끊기면 같은 명령으로 이어서 실행됩니다.
docker compose run --rm --no-deps -e PYTHONPATH=/app -v ./eval:/eval worker-browser python /eval/run_eval.py run --mode snapshot
docker compose run --rm --no-deps -e PYTHONPATH=/app -v ./eval:/eval worker-browser python /eval/run_eval.py run --mode live

# 집계 (eval/에서, matplotlib 필요) → exp1_metrics.csv 등 CSV와 그래프
python aggregate.py --in-dir out_snapshot
python aggregate.py --in-dir out_live
```
- 결과는 `eval/out_snapshot/`, `eval/out_live/`(Git 제외). 1회 실행에 스냅샷 약 30분, 라이브 약 1시간.
- 판정: `1`/`0`, 분석할 JS가 없거나 서비스가 점수에서 제외한 JS(300KB 초과, 외부 공용 스크립트)뿐이면 `N/A`, 접속 실패는 `ERROR`. 지표는 N/A·ERROR를 빼고 계산합니다.
- 라이브는 사라진 사이트가 늘수록 ERROR(`dns_fail`)가 많아지므로 실행 날짜를 함께 기록하세요.
- 평가 중 DNS가 잠깐 실패하면 `common/netguard.py`의 `host_is_public` 캐시 때문에 워커를 재시작할 때까지 같은 호스트가 계속 차단됩니다.
  정상 사이트가 `blocked`로 몰려 나오면 `docker compose restart worker-browser` 후 해당 샘플을 다시 돌리세요.

## 폰(안드로이드 앱)에서 접속할 때
기본값은 내 PC에서만 접속 가능(`FLASK_BIND=127.0.0.1`). 폰 테스트할 때만 `.env`에서
`FLASK_BIND=0.0.0.0`, `API_KEY=긴랜덤문자열` 로 바꾸고 `docker compose up -d`.
앱은 요청 헤더에 `X-API-Key: <API_KEY>` 를 넣어야 함. 테스트가 끝나면 다시 127.0.0.1로.

## 코드 수정 후 반영
```powershell
docker compose up -d --build worker-browser   # 바뀐 컨테이너만 다시 빌드
```

## 보안 설정 요약
| 위협 | 대응 |
| --- | --- |
| 비밀번호 없는 Redis | `.env`에 REDIS_PASSWORD 없으면 compose 실행 거부, Redis 포트 미노출 |
| 큐 메시지로 코드 실행 (pickle) | Celery JSON 직렬화만 허용 |
| SSRF (내부망·내 PC·공유기로 접속 유도) | flask 입력 검사 + 워커 재검사 + 브라우저의 모든 요청(리다이렉트·하위 리소스)을 가로채 사설/로컬 IP 차단, WebSocket·Service Worker 차단 |
| 같은 와이파이의 타인이 API 남용 | 기본 127.0.0.1 바인딩, 외부 공개 시 API_KEY |
| 악성 페이지가 Chromium 취약점으로 컨테이너 장악 | non-root, 읽기 전용 파일시스템, 권한 전부 제거, 메모리·프로세스 제한 |
| 디스크 가득 채우기 | 파일 1MB·검사당 10MB·100개 상한, 1시간 지난 수집물 삭제 |
| 경로 조작 | 파일명은 내용 해시 |
| sandbox 탈출 | internal 네트워크(인터넷·DNS·내 PC 차단), 읽기 전용, non-root, 자가진단 엔드포인트로 확인 |

남은 과제 (동적 분석 붙이기 전에)
- sandbox도 redis 비밀번호를 그대로 씀 → Redis ACL로 sandbox 계정 권한 축소
- DNS 리바인딩(검사 시점과 접속 시점의 IP가 다른 공격)은 완전히 막지 못함
- Chromium 자체 샌드박스는 꺼져 있음(Docker 기본 제약) → 컨테이너 제한으로 대신 방어
