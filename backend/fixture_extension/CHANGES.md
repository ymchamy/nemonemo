# 변경 파일 목록

모든 변경은 저장소의 신규 `backend/fixture_extension/` 안에만 추가했다. 기존 탐지기, Android 앱, 이용자UI, API입력, c01~c10, t01~t11, 기존원본폴더는 수정하지 않았다. 작업 시작 당시 이미 존재하던 다른 변경을 유지했다. 기존 파일 수정이 없으므로 **기존 파일에 대한 unified diff는 해당 없음**이다. 신규 파일 자체가 추가 변경 내용이다.

| 신규 파일 | 역할 |
|---|---|
| app.py | 전체 Flask 구현·UA·카운터·분기·HTTP오류·관찰·한도 |
| requirements.txt | Flask 최소의존성 |
| cases.json | 31개기대값·분기순서·관계·한계·coveragegaps |
| cases.schema.json | 기대값schema |
| README.md | 사용계약·API·미실행상태 |
| BASELINE_ANALYSIS.md | 기존21개원본분석·중복과비교기제약 |
| DESIGN.md | 신규사례표·실제패턴대응·조건해석 |
| ANDROID_CHECKLIST.md | 전사례후속검증 |
| VERIFICATION.md | 작성/미실행구분과알려진조건 |
| CHANGES.md | 이파일 |
| templates/artwork.html | 재사용가상문서macro |
| templates/scene.html | 캡처대상main문서 |
| templates/frame.html | iframe문서 |
| templates/guide.html | 사람용안내 |
| templates/observations.html | 사람용관찰보기 |
| static/scene.css | 구조적레이아웃·CSS패턴 |
| static/scene.js | 고정된클라이언트분기·이동·이벤트 |
| static/material.png | 고정로컬이미지 |
| static/guide.css | 안내·진단스타일 |
| static/guide.js | 그룹선택·token·URL복사 |
| static/observations.js | 관찰JSON표시 |
| tests/test_http.py | HTTP·schema·동시성·안전성검사코드, 미실행 |

이 문서는 파일별 역할을 기록한다. 테스트나 실제 화면 검증 통과를 의미하지 않는다. 이 확장에는 핵심구현을 생략하는 TODO/의사코드가 없다. 이후실행결과를기다리는항목은코드누락이아닌검증항목이다.
