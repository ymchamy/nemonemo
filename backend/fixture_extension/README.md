# 통제 클로킹 fixture 확장

**작성 완료 상태의 구현이며 검증 상태는 전부 `미실행`이다.** Python/JavaScript 구문 검사, import, HTTP 자체시험, 서버, 브라우저, Android Studio, ADB, Emulator, Docker, 외부 URL 접속을 이번 작업에서 실행하지 않았다. 파일 조회·작성으로만 만들었다. 실행 가능성을 검증 완료로 보고하지 않는다.

31개 신규 사례: 단일 신호6, 복합10, 불확실·불안정8, 정상 서비스 통제7. ID는 t12~t42이며 기존 c01~c10/t01~t11은 수정하지 않는다. 기존 원본 위치와 중복 분석은 `BASELINE_ANALYSIS.md`, 전체 설계표는 `DESIGN.md`, 개별 환경·방문 기대값은 `cases.json`, 추후 Android 체크리스트는 `ANDROID_CHECKLIST.md`에 있다.

## 안전 범위

실제 클로킹의 분기·이동·오류 수집 형태를 모사하는 가상 공방이다. 실제 사이트, 브랜드, 계정, 로고, HTML 복제, 원격 콘텐츠, CDN, 폰트, IP/GeoIP/ASN 서비스, TLS 지문, CAPTCHA 우회, 브라우저 exploit, 봇 우회, 피싱 제출 기능은 없다. 이 패턴 대응은 연구용 유사성 설명이며 실제 악성 사이트의 유병률·정확도 측정이 아니다.

폼은 placeholder만 있는 비활성 입력·버튼이다. name/value, 입력값 조회, 폼 전송, 저장소 쓰기가 없다. submit은 추가로 preventDefault 처리하고 CSP form-action을 none으로 제한한다. 상호작용은 t42의 로컬 안내 펼치기뿐이며 입력값을 받지 않는다.

모든 정상 문서·리소스·redirect는 상대 경로로 같은 origin에 머문다. 외부 URL 목적지, URL 프록시, 파일 다운로드, 파일 업로드, 셸/동적 코드 실행, intent/market/popup은 없다. 고정 로컬1×1 PNG는 이미지 상태 검사에 사용하며 화면의 큰 패턴·도형은 CSS로 만든다. SVG는 사용하지 않는다.

## 나중에 수동 실행할 명령 — 이번에는 실행하지 않음

Python3.11 이상과 Flask3.x가 필요하다. unittest는 표준 라이브러리다. 아래 설치는 나중에 사용자가 실행하는 준비 단계로, 오프라인 환경이면 미리 확보한 wheel을 사용한다.

```powershell
Set-Location backend/fixture_extension
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -B app.py
```

기본 bind127.0.0.1, port8877, debug/reloader 비활성, threaded 단일 프로세스다. 이전 fixture 서버가 해당 포트를 사용 중이라면 나중에 그 서버를 종료한 뒤 선택적으로 이 서버를 실행한다. 여러 프로세스 WSGI worker는 메모리 상태를 공유하지 않아 지원하지 않는다. `--host 0.0.0.0`은 명시적 로컬 테스트망 설정용이며 기본값이 아니다. public deployment는 하지 않는다.

나중에 시작한 후 안내: `http://127.0.0.1:8877/`.
Emulator 입력: `http://10.0.2.2:8877/c/{case_id}/{token}`.
호스트 확인: `http://127.0.0.1:8877/c/{case_id}/{token}`.
호스트 방문은 같은 token의 카운터를 소비하므로 Android 검사 token을 미리 열지 않는다. 안내 페이지에서 생성한 token의 날짜 부분은 고유 식별용이며 분기 타이밍에 사용하지 않는다. 재현할 때는 유효한 고정 token을 새 세션에서 사용할 수 있다. t40용 안내 token은 `_notice` 접미사를 가진다.

기존 운영 API의 private/local URL 차단 정책은 변경하지 않았다. 이 서버를 시작해도 기존 `/api/scan/cloaking`에 local URL이 허용되는 것은 아니다. 기존에 승인된 fixture용 runner 경로로만 나중에 연결한다. runner 기동이나 Android 자동 방문 스크립트는 여기에 추가하지 않았다.

## 파일

```text
fixture_extension/
  app.py                    Flask, 고정 분기, 카운터, 리소스, 관찰 API
  cases.json                31개 전체 기대 명세 및 coverage_gaps
  cases.schema.json         JSON schema와 허용 필드·관계 값
  requirements.txt          Flask만
  README.md                 실행 계약, API, 제한과 미실행 상태
  BASELINE_ANALYSIS.md      원본 분석, 의미 재사용과 비교기 제약
  DESIGN.md                 신규 사례 설계표와 패턴 대응
  ANDROID_CHECKLIST.md      공통·사례별 후속 검증 항목
  VERIFICATION.md           미실행 항목, 알려진 조건과 합격 제한
  CHANGES.md                신규 파일 전체 목록; 기존 diff 없음
  templates/
    artwork.html            가상 전시, 문서, 비활성 폼, 안내 macro
    scene.html              캡처 대상 문서; 진단 정보 표시 없음
    frame.html              같은 origin의 하위 전시 문서
    guide.html              사람용 필터·선택·복사 안내
    observations.html       캡처와 분리된 기록 보기
  static/
    scene.css               레이아웃·CSS 도형·패턴·반응형
    scene.js                고정 클라이언트 분기·history·유한 이동
    material.png            로컬 고정 이미지
    guide.css               사람용 안내/진단 스타일
    guide.js                그룹 필터, token, URL 복사
    observations.js         allowlisted 관찰 JSON 표시
  tests/
    test_http.py            스키마, HTTP/동시성/한도/안전성; 미실행
```

## 수집 계약

동일 URL/token으로 A1→B1→C1→B2→C2→A2. A Chrome 기본 UA, B WebView 기본 UA, C 동일 Chrome의 Googlebot Smartphone UA. 각 방문 전에 기존 기기 데이터 초기화 절차를 유지한다. 분류는 Googlebot 문자열→C, 그 외 wv 단어→B, 그 외 A. 이는 실제 Android 또는 검색엔진 인증의 근거가 아니다.

신규 token은 첫 진입 사례에 바인딩되고 다른 사례로 재사용하면409다. 진입 `/c/<cid>/<token>`의 **GET만** token 전체/프로파일 카운터를 증가시킨다. HEAD405, OPTIONS 및 CSS/JS/이미지/iframe/fetch/probe/flow/관찰은 카운트하지 않는다. HTTP 재시도·프리페치·사람의 사전 방문도 진입 GET이므로 실제 방문으로 기록될 수 있다. 서버 기록은 입증된 브라우저 방문 횟수가 아니다.

RLock으로 상태 생성·증가·기록·만료를 보호한다. sleep은 lock 밖에서 한다. 리소스 URL의 프로파일/진입 ordinal은 이전 요청의 늦은 리소스가 최신 반복에 섞이지 않게 고정한다. 흐름 문서와 이벤트는 그 프로파일의 최신 진입에 연결되므로 동일 token/profile의 문서 흐름을 겹쳐 실행하지 않는다. 일반적인 여섯 순차 방문이 지원 계약이다. 동시 진입 테스트는 카운터 원자성만 검증하도록 작성했다.

기본 최대256 token, token당256 기록, idle TTL3600초. 살아 있는 token을 임의 축출하지 않고 용량 초과 시429다. 요청/관찰/이벤트 처리 시 오래된 token과 오래된 기록을 정리하며, 처리 중 요청의 token은 보존한다. 기록 덮어쓰기와 만료 수를 별도 집계한다. 무요청 상태에서 백그라운드 정리 스레드는 없지만 메모리는 상한 안에 있다. 관찰 조회/이벤트 보고는 token TTL을 연장하지 않는다. 서버 재시작은 모든 통제 상태를 잃으므로 새 검사/token을 사용한다.

기본 main timeout 지연120초(t30 B2), image 지연120초(t32 B). request query로 지연·분기·목적지를 변경할 수 없다. HTTP 자체시험은 wait를 주입해 응답을 검사하며 실제 timeout을 증명하지 않는다. 별도 opt-in TCP 테스트가 미래의 짧은 loopback timeout 검사 코드다.

## 관찰 API

| 경로 | 기능 |
|---|---|
| `GET /cases.json` | 기대 명세; 실행 결과 아님 |
| `GET /api/observations/<token>` | token 전체 진입 수, 프로파일별 수, bounded 기록, active/dropped/expired |
| `GET /observations/<token>` | 사람용 JSON 표시; 캡처 화면과 별도 |
| `POST /api/events/<cid>/<token>` | JSON `{"event":"ready"}`처럼 허용된 이벤트 이름 한 개만; 추가 키/임의 이름 거부 |
| `GET /__probe?nonce=...` | 기존 runner 호환용 nonce/UA/필요 Client Hints 응답; 저장 및 카운트 없음 |
| `GET /healthz` | 서버 응답 준비 상태만; 검증 완료 의미 아님 |

이벤트: ready, ua_c, ua_b, feature_present/absent, compact/wide, history, navigate, resource_ok/error, interactive 및 reserved storage_present/absent. storage 이름은 예약된 이벤트 enum이며 실제 스토리지 읽기/쓰기 구현은 없다. 클라이언트 보고는 신뢰할 수 없는 보조 자료이며 capture 성공 증거로 사용하지 않는다.

관찰에는 고정 사례/검증 token/분류 프로파일/진입 카운터·순서/상대 경로/응답 상태/고정 redirect 목적지/규칙 ID/서버 시각/제한된 sec-ch-ua 3종/이벤트 이름만 담는다. raw UA는 probe 응답에서만 확인하고 저장하지 않는다. 전체 Cookie/Authorization, 폼 값, 본문, 전체 헤더, 임의 query를 저장하지 않는다. 기본 request handler는 raw request line 대신 상태만 로그로 출력한다. 프록시를 추가하면 그 로그 정책은 별도이며 이 구현이 보장하지 않는다.

`response_ready`는 브라우저에 전달했다는 증거가 아니다. timeout 후 서버가200을 준비해도 클라이언트에서는 미수신일 수 있다. 관찰의 wall-clock 시각은 진단 전용이며 화면·분기에는 쓰지 않는다.

## 기대값 읽기

각 사례는 최소 요구 필드 전체와 repeat_stability/expected_errors를 가진다. `expected_http_status`와 `expected_final_path`는 프로파일별 첫째/둘째 방문 순서다. `entry`, `flow/...`는 cases.json의 notation에 있는 **정확한 상대 경로 템플릿**이다. `entry#details`는 `/c/{case_id}/{token}#details`, `flow/document`는 `/flow/{case_id}/{token}/document`로 확장한다. redirect 체인은 방문별 최초 HTTP chain이며 JS로 생성되는 새 문서의 URL/상태는 별도 `expected_client_navigations`에 있다. same-document 목록은 각 반복에서 동일하게 기대하는 순서다.

불확실한 캡처는 경로/상태 null로 쓰고 이유를 명시한다. t30 B2는 클라이언트의 timeout 기대값 null이며 서버의 eventual200을 숨기지 않는다. t31은 캡처 시점에 따라 바뀌므로 최종 경로/상태를 미리 특정하지 않는다. t33의204는 새 문서가 커밋되지 않는 시도이므로 현재 문서 기대 상태는200이다.

모든 pHash는 미측정이다. 64비트 N≤6/E≥18/margin≥10, calibrated=false는 개발 기준이다. 구조적으로 큰 시각 차이를 의도했으나 실제 N, E, margin 충족 여부는 Android 실행 결과가 필요하다. 전역 E와 쌍별 E 차이도 보존한다. t14/t15/t26/t41에서 공통 기능/viewport이면 no_signal이 정상이고 억지로 환경 차이를 만들지 않는다.

## 미래의 자체시험 — 이번에는 미실행

```powershell
Set-Location backend/fixture_extension
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
```

기본은 Flask test_client(WSGI)이며 소켓·브라우저를 시작하지 않는다. 로컬 HTTP 응답, schema, 한도·카운터·동시성·입력 미기록·정적 안전 규칙을 검사한다. 서버 메서드 실행은 하지만 JS나 렌더링은 하지 않는다. 이번에는 그 실행도 하지 않았다.

선택적인 미래 TCP timeout 검사:

```powershell
$env:FIXTURE_TCP_TEST='1'
.\.venv\Scripts\python.exe -B -m unittest discover -s tests -v
Remove-Item Env:FIXTURE_TCP_TEST
```

이 옵션만 임시 loopback 서버를 시작한다. 외부 URL은 요청하지 않는다. 기본 suite에서 해당 테스트가 skip되어도 실제 timeout 검증 통과로 적지 않는다. 어떤 HTTP 결과도 Android/JS/pHash/운영 탐지 정확도를 검증한 것으로 쓰지 않는다.
