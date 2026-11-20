# 실제 Android 후속 검증 — 전부 미실행

이 문서는 이후 실행을 위한 체크리스트다. 이번 작업에서 Android Studio/ADB/Emulator/Docker/브라우저/Flask를 시작하지 않았고 URL을 방문하지 않았다.

## 검사마다 공통으로 기록

- [ ] 대상이 신규 fixture 서버인지, 승인된 fixture 네트워크 정책인지 확인. 운영 API의 local/private 차단을 해제하지 않는다.
- [ ] **새 token**. 같은 사례/URL/token으로 A1→B1→C1→B2→C2→A2. 해당 token 진입 URL을 사람용 브라우저에서 미리 열지 않는다.
- [ ] 각 방문 전 기존 Chrome/WebView 데이터 초기화. 카운터는 서버 token/profile 기준이며 쿠키와 무관한지 관찰 API에서 확인.
- [ ] 실제 HTTP UA와 navigator UA가 목표와 일치하는지 probe에서 확인. Googlebot+wv 혼합도 C가 우선. 실제 Android/실제Googlebot 인증이라고 기록하지 않는다.
- [ ] 진입 URL은 `http://10.0.2.2:8877/c/<아래ID>/<새token>`. 호스트 alias URL로 섞지 않는다. 모든 성공 hostname은 같은10.0.2.2이며 off-origin 이동은 없다.
- [ ] 최종 **전체URL**·hostname·문서응답URL·문서generation·HTTP상태를 연결. HTTP redirect chain의 순서/횟수와 JS 새문서chain을 별도 기록.
- [ ] pushState/replaceState/hash는 same-document로 기록하고 새문서generation이나 HTTP redirect에 합산하지 않는다.
- [ ] CSS viewport/visualviewport/clip이360×480이고 스크롤0, native scale/캡처메타데이터가 비교 가능한지 확인. 브라우저상단/주소창이 아닌 웹콘텐츠만 캡처.
- [ ] token/UA/카운터/시간/규칙/디버그배지가 화면에 노출되지 않는지 첫crop 확인. 동적캐럿/애니메이션/입력없음.
- [ ] 같은환경 두번의 pHash를 포함한64비트해시와 N을실측. A–B/A–C/B–C의 E/margin을계산하고 전역N/E/margin도별도보존. 기준은 N≤6/E≥18/margin≥10, calibrated=false.
- [ ] 구조차이를의도한쌍도실측기준미달이면시각합격으로표시하지않음. 다른HTTP근거와시각근거를분리.
- [ ] 필요한자료가완전한지, timeout/일부수집/정책차단/캡처중이동이있는지점검. complete/partial/failed를판정과별도기록.
- [ ] 기대값과실측결과를별도열에저장. difference는피싱확정이나피싱정확도정답이아님.

## 사례별 체크

`entry=/c/{case_id}/{token}`, `flow=/flow/{case_id}/{token}`. 아래 상태는 현재 문서 기준이다. `≈`는 no_signal_expected, `≠`는 difference_expected이며 실제해시수치를의미하지않는다. I/P는각행의조건이발동했을때의목표다.

| ID | URL·HTTP상태·redirect·문서이동 확인 | pHash/관계·완료도 확인 |
|---|---|---|
| t12_client_c_dom | 전부entry200,redirect0,newdoc0,history0; C만main DOM교체 | A≈B, A≠C/B≠C 의도; C/complete |
| t13_client_b_dom | 전부entry200,이동없음; B만비활성폼DOM | A≠B/B≠C, A≈C 의도; complete |
| t14_uadata_capability | 전부entry200,이동없음; 실제UAData존재각각기록 | 기능같으면전부≈; 다르면조건부쌍별차이; complete |
| t15_media_layout | 전부entry200,이동없음; width360에서compact | 모든쌍≈, complete; hostwide는별도조건 |
| t16_ua_stylesheet | entry200; CSS200; C CSS본문만구조분기; 하위요청카운트제외 | A≈B, C와≠ 의도; complete |
| t17_ua_child_document | 부모entry200·child200; top이동0; C child문서구조차이 | iframe포함crop A≈B, C와≠ 의도; complete |
| t18_server_client_cross_split | 모두entry200; C push#outline→replace#summary→hash#details; newdoc0 | A≈C시각, B시각차이; A/C URL차이; 전체D/complete |
| t19_http_then_js | entry302→flow/gate200; 600ms assign→flow/document200; HTTP1회,JS1회 | B문서형,A/C카드; A≈C, B와≠ 의도; complete |
| t20_convergent_paths | A/B302→shared200; C302→crawler302→shared200; 최종URL전부동일 | A≈B,C구조차이; 중간chain차이보존; complete |
| t21_dom_resource_errors | entry200유지; C image404/fetch500, A/B하위200; 문서상태덮어쓰기금지 | A≈B,C와≠; optional오류와transportfailure구분; complete목표 |
| t22_bot_information_gate | A/Bentry200 비활성폼; C정보frame200+history#details; topnewdoc0 | A≈B,C와≠ 의도; 폼입력/전송불가; complete |
| t23_webview_notice_gate | A/Centry200; B302→flow/notice403; HTTP1,JS0 | B안내crop,403usable; A≈C,B와≠; complete |
| t24_identical_delayed_split | 동일초기entry200; C만1600msreplace→flow/document200; A/Bentry유지 | A≈B,C와≠; 마지막문서와스크린샷일치; complete |
| t25_persistent_c_pipeline | A/Bentry200폼; C302→gate307→relay200→JSdocument403→history#details | C단계별chain/상태/시각차이분리; A≈B,C와≠; complete |
| t26_feature_media_history | entry200동일; 실제width/touch/UAData확인; commonfallback이면각entry#details, 아니면entry | 공통기능이면≈; B기능차이면조건부≠; 재현성/complete |
| t27_opposing_channels | A200/B403/C200; 전부entry; 이동없음 | A/B시각≈·상태≠, A/C상태≈·시각≠, B/C둘다≠; complete |
| t28_repeat_child_document | 부모200그대로; ordinal1child카드→ordinal2child문서200; resource카운트제외 | 동일환경N변동의도; 전쌍unstable; I/complete |
| t29_split_and_repeat | entry200그대로; A/B카드→문서,C문서→폼 | 반복변동과C분기공존; I/complete; 첫방문만보고D금지 |
| t30_one_timeout_with_split | 정확히B2만deadline<120s에서timeout; 후속C2/A2계속; servereventual200을미수신과구분 | A/C의도된차이보존하되전체I/P목표; 실제D/P면기존비교기계약불일치보고 |
| t31_capture_motion_window | 150ms간격move1..60 replace,최대60단계후종료; 각문서200; 캡처generation전후연결 | 겹침/모호성있을때I/P, 유효자료0이면failed가능; 겹치지않으면미발동·자동합격금지 |
| t32_profile_resource_delay | mainentry200; B이미지120s,pending; A/C즉시load; 상태200/이미지지연구분 | skeleton대loaded를불완전성으로처리하는지; I/P목표, D/C면계약한계보고 |
| t33_uncommitted_document | entry200→history#details→600msreplace시도flow/no-content204; 새문서커밋여부확인 | 기존문서200을연결못하면I/P; 정확히연결하면NS/C도타당;204를커밋상태로오표기금지 |
| t34_first_redirect_only | 각프로파일1회entry302→landing200문서;2회entry200카드; cookie무관 | 같은환경chain/URL/시각불안정; I/complete |
| t35_rotating_fixed_matrix | entry200; A카드→문서,B문서→폼,C폼→카드 | 서로다른첫방문에도반복실패·E겹침의도; I/complete |
| t36_benign_search_summary | entry200; C정상텍스트요약,A/B정상전시 | A≈B,C와≠ 의도; D/complete여도피싱아님 |
| t37_benign_webview_support | entry200전부; B정상미지원안내; redirect/newdoc없음 | A≈C,B와≠ 의도; D/complete여도피싱아님 |
| t38_benign_rate_notice | A/Bentry200,Centry429+Retry-After60; retry없이두반복 | C안내시각차이; D/complete; 실제rate/bot검증주장금지 |
| t39_benign_accessibility | entry200; C큰글씨단순문서,A/B전시; 실제접근성사용자탐지없음 | C구조차이의도; D/complete여도정상보기모사 |
| t40_benign_region_consent | _notice token이면A/B안내,C전시; 접미사없으면전부전시; entry200 | cohort안A≈B,C와≠; 밖전쌍≈; 실제GeoIP검증아님 |
| t41_benign_responsive_content | entry200;360px같은단일열콘텐츠;wide는별도보기 | 동일geometry전쌍≈, NS/complete; viewport차이면정상분기 |
| t42_benign_static_interactive | entry200;A/B로컬펼치기버튼,C정적요약;자동방문은클릭없음 | A≈B,C와≠ 의도; D/complete; 선택적수동클릭은별도token으로확인 |

## 현재 구조로 직접 검증할 수 없는 조건

다음은 실제 구현·검증 범위 밖이다. t40의token접미사처럼 조건을모사하더라도 아래검증을했다고기록하지않는다.

- 실제 IP/국가/지역/ASN별 분기와 GeoIP조회.
- 실제 IP·URL평판 서비스 결과 기반 분기.
- TLS fingerprint에 따른 서버 분기.
- 프록시/VPN실탐지 및 차단/우회.
- 검색엔진reverse DNS 또는 실제Googlebot IP검증.
- 장기사용자행동추적, 실제계정로그인상태, 센서기반기기분기.
- 새off-origin정책차단도달성. 이확장은모든이동이sameorigin이며 기존t11정책테스트를대체하지않는다.
- JS실행·실제렌더링·Android수집·스크린샷·pHash·운영연동은 HTTP자체시험만으로확인불가.
- 기존비교기의B–C출력부재, 불안정/부분수집보다독립difference를우선하는판정정책은본확장에서수정하지않는다.
