# 네모네모 2차 검사 서버 (Docker)

## 구성
| 컨테이너 | 네트워크 | 역할 |
| --- | --- | --- |
| redis | public + internal | Celery 작업 큐, 결과 저장 |
| flask | public | 1차 검사, 2차 작업 등록, 결과 조회 (:5000) |
| worker-browser | public | Playwright JS 수집, URL 모델, JS 정적 모델 |
| worker-sandbox | internal(인터넷 차단) | 동적 분석 자리 (현재 더미) |

## 실행 (Windows, Docker Desktop)
```powershell
copy .env.example .env      # 비밀번호 수정
copy server.env.example server.env   # 외부 API 키 입력 (flask 전용)
docker compose up -d --build
docker compose ps           # 4개 모두 running 확인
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
`models/` 폴더에 학습된 파일을 넣고 `docker compose restart worker-browser`
- `url_model.pkl` : URL 문자열 모델 (없으면 `model_missing`)
- `js_static.bin`, `js_static.json` : JS 정적 모델 (없으면 `model_missing`)

교체해야 할 자리 표시 코드
- `worker_browser/url_model/url_features.py` → 학습에 쓴 URL 특징 추출 코드
- `worker_browser/static_model/js_features.py` → 학습에 쓴 AST 토큰화 코드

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
