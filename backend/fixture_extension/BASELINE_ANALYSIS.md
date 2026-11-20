# 기존 사례 분석과 확장 경계

이번 작업은 파일 조회·작성만 수행했다. 아래는 기존 파일을 읽은 분석이며 기존 실행 기록을 이번 검증 결과로 사용하지 않는다.

읽은 기존 원본:

- 기존 내부 `cloaking_fixture_lab`의 `app.py`, `cases.json`, `README.md`, `templates/scene.html`, `static/scene.css`: t01~t11.
- 기존 검증용 `cloak_testbed`의 `app.py`, `cases.csv`: c01~c10.
- 저장소의 `backend/tests/external_testbed_server.py`, `run_cloak_testbed_android.py`, `audit_cloak_testbed.py`: 원본을 외부 경로에서 읽는 기존 도구.
- `backend/android_runner/src/fixture.mjs`, `collect.mjs`, `backend/worker_android/compare.py`: 수집 및 비교 계약을 읽었으며 수정하지 않았다.
- 해당 원본 일부 한국어 설명은 파일에서 문자가 손상되어 보인다. ID, 구조화 기대값, Python 분기 및 경로를 함께 읽어 의미를 확인했다. 원본 인코딩이나 내용은 변경하지 않았다.

원본은 저장소 내부에 복제·병합하지 않는다. 확장은 `backend/fixture_extension/`의 독립 서버다. 기존 서버와 기본 포트가 같으므로 나중에 실행할 때 두 서버를 동시에 같은 포트에서 시작하면 안 된다. 이 작업에서는 둘 다 시작하지 않았다.

| 기존 ID | 읽은 동작 | 신규 관련 사례 | 추가되는 독립 검증 목적 |
|---|---|---|---|
| c01_same_all / t01_same_all | 같은 페이지·200 | t14,t15,t26,t41 | 실제로 공유하는 기능·viewport에서는 차이를 강제로 만들지 않는 조건부 음성 통제 |
| c02_googlebot_diff / t02_bot_visual | 서버의 C 메인 화면 분기 | t12,t16,t17 | 같은 서버 HTML의 클라이언트 DOM, CSS 하위 응답, iframe 등 차이가 발생하는 계층 분리 |
| t03_webview_visual | 서버의 B 메인 화면 분기 | t13,t23,t37 | 클라이언트 B DOM, 경로·403 복합, 정상 미지원 의미 통제 |
| c03_random_each / t04_repeat_variation | c03 무작위, t04 프로파일별 X/Y 반복 | t28,t29,t35 | 하위 문서 변동, 환경/반복 중첩, 프로파일 간 교차 행렬. 신규 무작위 없음 |
| c04_host_by_ua / t05_path_split | c04 모바일 별도 host, t05 C/기타 경로 분기 | t20 | 같은 최종 URL로 수렴하지만 중간 체인과 화면이 다름. 새 hostname 분기 없음 |
| c05_js_nav_2s / t06_delayed_navigation | 모든 환경에서 지연 JS 이동 | t19,t24,t25 | HTTP→JS, 동일 초기 HTML의 C 전용 이동, 다단계 C 이동·상태·history |
| c06_pushstate / t07_history_changes | 모든 환경의 same-document 이동 | t18,t22,t26,t33 | 서버/클라이언트 교차 분기, 정보/폼 대비, 기능 분기와 history,204 미커밋 연결 |
| c07_double_302 / t08_double_redirect | 모든 환경 같은 두 번의302 | t20,t25,t34 | 수렴 체인 차이,302/307+JS, 첫 방문만 HTTP funnel |
| c08_bot_403 / t09_bot_status | C403; t09 화면 동일 | t21,t23,t27,t38 | 하위404/500과 상위 상태 분리, B403, HTTP/시각의 서로 다른 분기, 정상429+Retry-After |
| c09_one_fails / t10_one_timeout | token 전체 네 번째 진입 timeout | t30,t32 | B 프로파일 두 번째 진입만 지연하면서 C 차이 공존; B 하위 이미지 지연 |
| c10_redirect_internal / t11_policy_block | 고정 off-origin 정책 차단 대상 | 신규 없음 | 안전 요구에 따라 새 off-origin 목적지를 만들지 않는다. 정책 차단 검증은 기존 사례와 coverage gap에 남김 |
| 기존 /state 진단 | Cookie/스토리지 존재·초기화 확인 | 신규 없음 | 기존 초기화 계약 유지. 신규 폼은 입력 불가이고 스토리지 사용 없음 |
| 기존 /subresources 진단 | 상위200/iframe403/image404/fetch500 | t17,t21,t28,t32 | 프로파일 및 반복별 child/counter 귀속, 구조 차이·선택적 지연과 상위 상태 분리 |

기본 동작(UA 분류, DOM 구조 차이, HTTP redirect 등)을 재사용하는 것은 복합·정상 통제 설계에 필요하다. 기존 ID나 기존 원본을 재정의하지 않는다. t36/t37은 t02/t03의 일반적인 차이 신호를 **명시적 정상 서비스 의미**로 다시 검증하는 오탐 통제이며 새로운 탐지 원리로 세지 않는다. t41은 t15와 같은 반응형 원리를 정상 서비스 통제로 재사용한다. 신규 사례 사이의 이 재사용도 명시하여 독립 메커니즘 개수를 부풀리지 않는다.

## 변경하지 않은 비교기의 제약

`compare.py`는 `difference`인 독립 특징이 하나라도 있으면 다른 특징의 unstable/unavailable보다 우선한다. 전체에서도 한 환경 쌍의 difference가 다른 환경 쌍의 불완전성보다 우선한다. 따라서 t30은 기대하는 보수적 `inconclusive/partial` 대신 **difference/partial**을 반환할 수 있다. t32에서는 pending resource를 불완전 사유로 기록하지 않으면 skeleton을 안정적인 차이로 볼 수 있다. 이 경우를 fixture 합격으로 바꾸거나 탐지기를 수정하지 않는다.

현재 비교기는 A–B/A–C만 반환한다. `cases.json`의 B–C는 명세상 관계이며 실제 B–C 구현 완료를 의미하지 않는다. 후속 분석에서 원본 여섯 방문으로 별도 확인하되 이번에는 분석 실행도 하지 않는다.

N/E/margin은 전역과 환경 쌍을 구분한다. 예를 들어 A=B이고 C만 다르면 모든 A/B/C 조합의 전역 최소 E는 작아질 수 있다. 이를 지우거나 임계값을 바꾸지 않는다. 쌍별 시각 관계와 독립 HTTP/URL 근거를 함께 보고한다.
