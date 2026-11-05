# 네모네모 2차 검사 서버 (Docker)

## 구성
| 컨테이너 | 네트워크 | 역할 |
| --- | --- | --- |
| redis | public + internal | Celery 작업 큐, 결과 저장 |
| flask | public | 1차 검사, 2차 작업 등록, 결과 조회 (:5000) |
| worker-url | public | Python 3.13.7, URL 문자열 모델 (71개 특징) |
| worker-browser | public | Playwright JS 수집, URL 모델 워커 호출, JS 정적 모델 |
| worker-sandbox | internal(인터넷 차단) | 동적 분석 자리 (현재 더미) |

## 실행 (Windows, Docker Desktop)
```powershell
copy .env.example .env      # 비밀번호 수정
copy server.env.example server.env   # 외부 API 키 입력 (flask 전용)
python scripts/prepare_url_model.py # 동결 모델·특징 추출기 해시 검증 및 배치
docker compose up -d --build
docker compose ps           # 5개 모두 running 확인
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

## URL·QR → API → 추가 검사

앱에서 URL을 직접 입력하거나 QR 스크린샷을 선택하면 `검사할 URL`에 주소가 표시됩니다.
`URL 검사`는 `POST /api/scan`으로 LinkShield, APIVoid, Google Web Risk를 호출합니다.
응답 후 `추가 검사: URL 문자열 모델`을 누르면 같은 URL을
`POST /api/scan/url-model`에 전송하고, 반환된 `scan_id`로
`GET /api/scan/<scan_id>`를 조회합니다. 추가 검사는 페이지를 방문하지 않습니다.
기존 JS 수집까지 포함한 `POST /api/scan/deep`도 유지됩니다.

모델 응답의 `score`는 피싱 클래스(1) 점수, `phishing`은 `score >= threshold` 결과입니다.
`threshold=0.8`은 지정한 frozen run의 `pretest_recommended_rule` 값이며,
모델 누락·손상·추론 오류는 미탐지가 아닌 확인 불가로 표시됩니다.
화면 회전 시 추가 검사 ID를 유지하고 조회를 재개합니다. 조회는 120초 후 종료됩니다.

## 모델 배치

선택 모델: `ml/url-phishing-ml/models/20261101T071111_586449Z_frozen_544c4dae/hist_gradient_boosting_leaves31.joblib`.
`python scripts/prepare_url_model.py`가 모델 원본과 특징 추출기 SHA-256을 학습 기록과 대조한 뒤
`models/`에 모델과 `url_model.json`을 배치합니다. 모델을 재학습하거나 변환하지 않습니다.
특징 추출 코드는 `ml/url-phishing-ml/src/features/url_features.py`에서 복사하며,
서버는 저장된 순서대로 71개 열의 pandas DataFrame을 파이프라인에 전달합니다.
누락됐던 추출기는 `nemonemo - origin`의 동일 SHA-256 원본으로 복원했습니다.

URL 워커는 학습 당시 Python·scikit-learn·NumPy·pandas·SciPy·joblib 버전을 사용합니다.
기존 브라우저/fastText의 Python 3.11·NumPy 1 환경과 분리했습니다.
[scikit-learn 모델 저장 문서](https://scikit-learn.org/stable/model_persistence.html)의 버전 호환성 지침을 따릅니다.
모델 교체 후 `docker compose restart worker-url`, 추출기 변경 후에는 `docker compose up -d --build worker-url`을 실행합니다.

JS 정적 모델은 별도로 `models/`에 넣고 `docker compose restart worker-browser`:
- `js_static.bin`, `js_static.json` : JS 정적 모델 (없으면 `model_missing`)

남아 있는 자리 표시 코드
- `worker_browser/static_model/js_features.py` → 학습에 쓴 AST 토큰화 코드

## 폰(안드로이드 앱)에서 접속할 때
기본값은 내 PC에서만 접속 가능(`FLASK_BIND=127.0.0.1`). 폰 테스트할 때만 `.env`에서
`FLASK_BIND=0.0.0.0`, `API_KEY=긴랜덤문자열` 로 바꾸고 `docker compose up -d`.
앱은 요청 헤더에 `X-API-Key: <API_KEY>` 를 넣어야 함. 테스트가 끝나면 다시 127.0.0.1로.

Android 기본 주소는 `http://10.0.2.2:5000`입니다. 필요하면 사용자 Gradle 속성이나
`-PBACKEND_BASE_URL=... -PBACKEND_API_KEY=...`로 빌드 설정을 지정합니다.
외부 검사 업체의 키는 앱에 넣지 않고 `server.env`에만 보관합니다.

## 검증

백엔드 테스트는 `tests/test_app.py`, `test_model_api.py`, `test_url_reputation.py`를 Flask 환경에서,
실제 모델 테스트 `test_url_model.py`는 `worker-url` 환경에서 실행합니다.
`tests/fixtures/url_model_predictions.json`은 원본 학습 환경에서 생성한 8개 URL의 기준 점수이며,
판정 양쪽과 인코딩·IP 주소를 포함합니다.

실제 API → 모델 검사 (외부 API 크레딧 사용):
```powershell
Get-Content -Raw scripts/smoke_url_pipeline.py | docker compose exec -T flask python -
```

Android에서 `:app:connectedDebugAndroidTest`로 응답 계약과 QR 추출을 검사합니다.
`-Pandroid.testInstrumentationRunnerArguments.liveBackend=true`를 추가하면
QR → 실제 API → 실제 모델 테스트도 실행합니다. 에뮬레이터의 로컬 네트워크 권한이 필요합니다.
QR 테스트 이미지는 qrcode 8.2로 `https://example.com/`을 인코딩했습니다.
API 37 UI 테스트는 Espresso 3.7.0·AndroidX JUnit 1.3.0을 사용합니다.
기존 Espresso 3.5.1의 InputManager 호출 오류를 해결하는 버전입니다
([AndroidX Test 변경 기록](https://developer.android.com/jetpack/androidx/releases/test#espresso-3.7.0)).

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
