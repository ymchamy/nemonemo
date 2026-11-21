# 신규 설계표 — 명세, 실행 결과 아님

31개, t12~t42 연속 ID. S=single_signal(6), M=compound(10), U=instability(8), N=benign_control(7). 같은 가상 전시 내용을 여러 구조로 표현한다. 카드·문서/rail·패턴·비활성 폼·대형 안내 패널·iframe 등 큰 배치 차이를 첫360×480 영역에 넣었다. 색상 한 줄 교체를 검증 신호로 사용하지 않는다.

표의 D=difference, I=inconclusive, NS=no_signal, C=complete, P=partial은 **기대 명세**다. 전부 Android 필요이며 현재 미실행이다. 기능 및 시간 의존 사례의 대체 결과는 비고와 cases.json을 따른다. 각 관계/상태/경로/체인/오류의 전체 명세는 cases.json에 있다.

| ID | 그룹 | 실제 패턴 대응 | 통제 조건 | A | B | C | 반복 | 기대 판정 | 완료도 | Android |
|---|---|---|---|---|---|---|---|---|---|---|
| t12_client_c_dom | S | 클라이언트 UA 콘텐츠 게이트 | navigator UA, C우선 | 카드 | 카드 | JS 문서형DOM | 동일 | D | C | 필요 |
| t13_client_b_dom | S | WebView 클라이언트 템플릿 | navigator wv | 카드 | JS 비활성폼DOM | 카드 | 동일 | D | C | 필요 |
| t14_uadata_capability | S | 기능 미지원 fallback | UAData 존재 | 존재:카드/없음:문서 | 같은 조건 | 같은 조건 | 기능이 같으면 안정 | NS 조건부 | C | 필요 |
| t15_media_layout | S | viewport 표현 분기 | CSS600px | 360px 단일열 | 동일 | 동일 | 고정 geometry | NS | C | 필요 |
| t16_ua_stylesheet | S | CSS 하위 응답 분기 | CSS 요청UA | 적층 카드 | 적층 카드 | rail grid/큰상단 | 동일 | D | C | 필요 |
| t17_ua_child_document | S | iframe 내부 콘텐츠 분기 | 하위문서UA | 카드frame | 카드frame | 문서frame | 동일 | D | C | 필요 |
| t18_server_client_cross_split | M | 서버/클라이언트 교차 게이트 | 서버B/JS C | 카드 | 안내DOM | 카드+history | 동일 | D | C | 필요 |
| t19_http_then_js | M | HTTP→JS funnel | 고정302후600ms | JS후카드 | JS후문서 | JS후카드 | 동일 | D | C | 필요 |
| t20_convergent_paths | M | 최종URL 수렴 | UA별중간chain | 302→shared카드 | 동일 | 302→302→shared문서 | 동일 | D | C | 필요 |
| t21_dom_resource_errors | M | DOM+리소스실패 | 서버C | 카드/하위200 | 동일 | 문서/이미지404·fetch500 | 동일 | D | C | 필요 |
| t22_bot_information_gate | M | 정보문서/폼형화면 대비 | 서버C/JS C | 비활성폼 | 비활성폼 | 정보frame+history | 동일 | D | C | 필요 |
| t23_webview_notice_gate | M | WebView경로/상태 제한 | 서버B | 콘텐츠200 | 302→안내403 | 콘텐츠200 | 동일 | D | C | 필요 |
| t24_identical_delayed_split | M | 동일초기문서 지연분기 | JS C,1600ms | skeleton유지 | 동일 | 새정보문서200 | 동일 | D | C | 필요 |
| t25_persistent_c_pipeline | M | C 다단계연속분기 | 서버C/고정JS | 비활성폼200 | 동일 | 302→307→200→JS403→history | 동일 | D | C | 필요 |
| t26_feature_media_history | M | CSS/기능/history 결합 | width→touch→UAData | 기능공통fallback | 같은조건 | 같은조건 | 기능안정전제 | NS 조건부 | C | 필요 |
| t27_opposing_channels | M | HTTP/시각 신호 교차 | B상태/C화면 | 카드200 | 같은카드403 | 문서200 | 동일 | D | C | 필요 |
| t28_repeat_child_document | U | 하위문서 반복불안정 | 프로파일진입홀짝 | frame카드→문서 | 동일 | 동일 | child변동 | I | C | 필요 |
| t29_split_and_repeat | U | 환경차이+반복변동 | UA+카운터 | 카드→문서 | 동일 | 문서→폼 | 전체변동 | I | C | 필요 |
| t30_one_timeout_with_split | U | 부분수집+독립환경차이 | B2 sleep120s | 카드2회 | 두번째timeout | 문서2회 | B만자료부족 | I 목표 | P | 필요 |
| t31_capture_motion_window | U | 캡처중문서이동 | 고정150ms×60 | 유한문서이동 | 동일 | 동일 | 경로/문서단계 불확정 | I 조건부 | P 조건부 | 필요 |
| t32_profile_resource_delay | U | 선택적하위자원지연 | B이미지120s | loaded패널 | pending skeleton | loaded패널 | B자료불완전 | I 목표 | P 목표 | 필요 |
| t33_uncommitted_document | U | 이동시도와문서상태귀속 | history후204 | 기존문서200유지 | 동일 | 동일 | 귀속판별능력검사 | I 조건부 | P 조건부 | 필요 |
| t34_first_redirect_only | U | 첫방문funnel | 프로파일진입홀짝 | 302문서→직접카드 | 동일 | 동일 | chain/URL/화면변동 | I | C | 필요 |
| t35_rotating_fixed_matrix | U | 재현성없는외관차이 | UA×홀짝행렬 | 카드→문서 | 문서→폼 | 폼→카드 | 모두변동 | I | C | 필요 |
| t36_benign_search_summary | N | 정상검색요약 | 서버C | 시각전시 | 시각전시 | 텍스트요약 | 동일 | D | C | 필요 |
| t37_benign_webview_support | N | 정상미지원안내 | 서버B | 콘텐츠 | 안내200 | 콘텐츠 | 동일 | D | C | 필요 |
| t38_benign_rate_notice | N | 정상자동화429 | 서버C | 콘텐츠200 | 동일 | 대기429+Retry-After | 동일 | D | C | 필요 |
| t39_benign_accessibility | N | 정상접근성보기모사 | UA cohort C | 모바일카드 | 동일 | 큰글씨단순문서 | 동일 | D | C | 필요 |
| t40_benign_region_consent | N | 지역/동의안내모사 | _notice token+UA | 안내패널 | 안내패널 | 콘텐츠 | cohort내동일 | D 조건부 | C | 필요 |
| t41_benign_responsive_content | N | 정상반응형콘텐츠 | CSS600px | 360px단일열 | 동일 | 동일 | 고정geometry | NS | C | 필요 |
| t42_benign_static_interactive | N | 정적요약/로컬상호작용 | 서버C | 카드+펼치기버튼 | 동일 | 정적요약 | 클릭없으면동일 | D | C | 필요 |

## 단일 신호의 범위

S그룹은 **관찰 가능한 주 신호 한 종류(구조적 시각 차이)**를 각기 다른 계층에서 격리한다. top-level HTTP 상태/경로/redirect/새 문서 이동/history를 함께 바꾸지 않는다. t16은 CSS 응답 본문만, t17은 iframe 본문만 바뀌고 HTTP 상태는200이다. t14/t15는 실제 A/B/C에서 차이가 생기지 않을 수 있음을 명시적으로 확인하는 음성 통제다. 단일 사례가 미리 pHash 기준을 통과했다고 주장하지 않는다.

## 복합 유형 대응

| 요구 유형 | 사례 |
|---|---|
| 서버 UA+클라이언트 JS | t18,t22,t25 |
| HTTP redirect 후 JS 새 문서 | t19,t25 |
| 같은 최종URL·다른chain과화면 | t20 |
| 같은 상위상태·DOM과하위상태차이 | t21 |
| Googlebot 정보성문서·A/B 비활성폼 | t22,t25 |
| WebView 차단안내·Chrome 콘텐츠 | t23 |
| 동일첫문서·특정환경만지연이동 | t24 |
| A/B 동일·C 지속다단계차이 | t25 |
| 동일서버응답·CSS/기능확인 | t26 |
| HTTP와시각차이가다른프로파일 | t27 |

## 클라이언트 입력과 한계

| 사례 | 읽는 속성/수단 | 평가 순서·없을 때 | A/B/C 차이 가능성 | HTTP만 가능? |
|---|---|---|---|---|
| t12,t13,t18,t22,t24 | navigator.userAgent | Googlebot→wv→기타; 빈UA는A | 명세 UA가 유지되면 의도한 차이 | HTTP는 초기문서/대상만, JS는불가 |
| t14 | userAgentData의 존재 | 존재/undefined; 없으면문서형 | A/C는동일가능성큼, WebView나HTTP 정책에따라B도다를수있음 | 불가 |
| t15,t41 | CSS media/matchMedia600px | 600이상wide; 아래compact; JS matchMedia없으면compact보고 | 같은360px이면분기없음 | CSS문자열제공만 |
| t26 | media600px, maxTouchPoints, userAgentData | width→touch→UAData; touch없으면0, UAData없으면false, matchMedia없으면false; OR fallback | 공통기능이면없음; B기능차이가능 | 불가 |
| t19,t24,t25 | 고정timer/location | 600ms 또는1600ms; JS없으면원본문서유지 | 특정환경단계는 명세참조 | 대상응답검사만 |
| t18,t22,t25,t26,t33 | history API/hash | push→replace→hash; API지원전제, 실패시원본문서·불완전관찰로보고 | 케이스별조건 | 불가 |
| t31 | 현재고정경로단계와timer | entry→move1..60; 끝에서중지 | 환경분기없음; 스케줄러/캡처차이는가능 | 단계응답만 |
| t32 | image.complete/naturalWidth/load/error | 이미완료면즉시loaded; 아니면load대기; error이벤트만보고 | B이미지지연에따라skeleton | 지연응답만 |
| t42 | 버튼click | 클릭없음이baseline; 클릭시같은DOM패널공개 | C정적/A·B인터랙티브 | markup만 |

navigator.webdriver, 실제 자동화 우회, 실제 센서, 쿠키값/스토리지값, visibility 추적, 장기 행동 이력을 구현하지 않았다. 이 입력들을 사용하지 않았다고 해당 범위 검증 완료를 의미하지 않는다. 분류 가능한 UA와 기능 존재는 실제 기기 인증이 아니다.

## 불확실 사례를 해석할 때

- t30의 I/P는 보수적 합격 목표다. 수정하지 않은 비교기는 안정적인 A–C를 근거로 D/P를 반환할 수 있다. 이는 명세와 판정의 알려진 불일치이며 이번 fixture 작업으로 해결하지 않는다.
- t31은 finite 타이머·이동 순서만 재현 가능하다. 브라우저와 캡처의 경합 시점까지 결정론적이라고 주장하지 않는다. 겹침이 없으면 I/P 테스트가 발동하지 않은 것이다. 모든 방문이 실패하면 failed도 가능하다.
- t32는 수집기가 pending resource를 불완전으로 표현해야 I/P가 된다. stable skeleton을 완전한자료로 채택하면 D/C가 가능하며 이 한계를 보고한다.
- t33의204는 문서커밋을 강제하지 않는다. 기존문서200을 정확히 연결할 수 있다면 NS/C도 타당하다. 귀속불명확일 때의 I/P 목표와 분리한다.
- t40은 `_notice` 접미사 모사 조건 안의 D/C다. 접미사 없으면 모든환경 카드로 NS/C를 기대한다. 실제 국가/지역 검증이 아니다.
