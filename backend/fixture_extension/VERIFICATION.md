# 검증 상태: 미실행

이번 요청의 실행 금지 조건을 적용했다. 프로젝트의 Python/JavaScript/테스트 코드는 실행하지 않았고, 구문 검사·import·빌드·서버·브라우저·HTTP요청·ADB·Emulator·Android Studio·Docker·외부 URL 접속도 수행하지 않았다. 파일 내용 조회·작성과 변경 목록 조회만 수행했다. 원본 README에 있는 과거 실행 결과를 새 fixture의 검증 결과로 사용하지 않는다.

| 항목 | 작성/준비 내용 | 이번 상태 | 이유 |
|---|---|---|---|
| cases.json schema | 로컬 schema 및 표준라이브러리 subset validator | 미실행 | 모든 테스트 실행 금지 |
| case/route·연속ID·그룹수 | 31개 명세와 연결검사 | 미실행 | 동일 |
| UA 우선순위·token | C우선, wv경계,길이/문자검사 | 미실행 | 동일 |
| 카운터·동시성·리소스제외 | ThreadPoolExecutor 및 진입/비진입 HTTP검사 | 미실행 | 동일 |
| 프로파일 HTTP상태·chain | 명세의 첫/둘째 초기chain과 응답비교 | 미실행 | 동일 |
| 고정목적지·리소스·scheme | 정적소스/응답 HTML 안전검사 | 미실행 | 동일 |
| 폼값·헤더 미기록 | 합성값 포함 요청의 로그/관찰미포함검사 | 미실행 | 동일 |
| 저장한도·TTL·기록만료 | 주입시계로 token/기록/active 검사 | 미실행 | 동일 |
| timeout 주입 | B2만 지연함수호출·lock외wait검사 | 미실행 | 실제timeout 증거가아님 |
| 실제 local TCP timeout | opt-in0.8초서버/0.15초client 코드 | 미실행 | 서버기동·테스트금지 |
| Python 구문/import | 실행코드 작성 | 미실행 | 검사도코드실행에해당 |
| JS 구문/동작 | 고정JS 작성 | 미실행 | 브라우저/JS실행금지 |
| 브라우저 렌더링/로컬 PNG 디코딩 | 화면코드·자산작성 | 미실행 | 브라우저시작금지 |
| 실제 Android6회방문 | 체크리스트작성 | 미실행 | Android도구기동금지 |
| 스크린샷·64비트pHash | 개발기준만기재 | 미실행/미측정 | Android캡처없음 |
| 운영탐지기통합 | 기존계약읽기만 | 미실행 | 탐지기수정/실행금지 |

HTTP 자체시험 코드는 WSGI 요청을 사용하고 응답·상태를 검사한다. 초기chain을 HTTP로 따라가며 JS 목표문서 직접GET은 응답내용검사일 뿐 JS 실행/이동 검증이 아니다. t30의주입검사는 eventual200과sleep호출만확인하도록 작성했고, timeout을통과한것처럼 취급하지않는다.

기본 suite는 opt-in TCP 검사를 skip한다. 나중에 `OK(skipped=...)`를 받더라도 실제 TCP timeout, 브라우저, Android, pHash까지 통과한 것으로 쓰지 않는다. 정적금지어검사는 소스 안전검토를 보조할 뿐 모든 런타임 속성의 증명이 아니다.

## 완료와 합격 구분

파일 작성은 수행했으며 **실행·검증 완료 또는 품질 기준 충족 확정으로 보고하지 않는다.** 구문·의존성·PNG디코딩·화면배치·Androidtiming·pHash는 아직 확인하지 않았다. 발견된 제약은 TODO로 남긴 핵심 구현이 아니라 실제 브라우저/기존탐지기에서 관찰해야 할 계약조건이다.

- t14/t26: 실제 기능이 같으면 no_signal, 다르면 조건부 차이. 실제 기능 분포를 미리 가정해 강제하지 않는다.
- t30: 기존 비교기가 difference/partial을 반환할 수 있는 알려진 우선순위 충돌.
- t31: 결정론적 이동순서와 캡처경합의 발생보장은 다르다. 겹치지 않았다면 경합검증 미발동.
- t32: pending 하위리소스를 incomplete로 인식하는지 기존 수집기의 한계 확인 필요.
- t33:204시도와커밋된200문서를 정확하게 연결했다면 no_signal/complete가 타당할 수 있음.
- 전부: 구조적 시각차이는 의도일 뿐 pHash N/E/margin의 실측값이나 충족을 주장하지 않음.

공통 coverage_gaps는 cases.json과 ANDROID_CHECKLIST.md에 있다. 정상 분기의 difference를 피싱 정답으로 취급하는 평가나 피싱 탐지 정확도 계산은 하지 않는다.
