URL 문자열 기반 피싱 탐지 추가 데이터 (2026-10-31 수집)

[현재 프로젝트 내 보관 위치 — 2026-11-01 정리]
학습 입력 CSV 2개는 프로젝트 루트의 data/source_datasets/에 있습니다.
  legitimate_additional_20261031.csv: 정상 2,560개
  phishing_additional_20261031.csv: 피싱 33,832개
이 폴더(data/metadata/source/20261031/)에는 dataset_manifest.json,
url_provenance.jsonl, assembly_exclusions.jsonl 및 당시 independent_validation.json을 보관합니다.
수집 기록은 보존하고, 동일 내용의 중복 CSV는 원천 폴더 한 곳으로 통일했습니다.
아래 파일 규모 표와 독립 검증 보고서는 수집 당시 전체 산출물을 설명한 기록입니다.
현재 프로젝트에는 합본·challenge·recent_evidence 부분집합·url_inventory CSV가 없으며,
이번 정리에서 새로 생성하거나 삭제한 파일이 아닙니다.
원본 수집기·HTML 스냅샷·records 등 아래 재현 자료도 이 메타데이터 폴더에 모두 포함된 것은 아닙니다.
현재 경로는 dataset_manifest.json의 storage 항목을 참고하세요.

기존 데이터와의 URL·등록 도메인 중복을 제외한 추가 자료입니다.
모델 학습·검증·테스트는 실행하지 않았으며 기존 데이터/분할을 수정하지 않았습니다.

[파일과 규모]
파일	전체	정상	피싱	등록 도메인/IP 그룹
legitimate_additional_20261031.csv	2560	2560	0	376
phishing_additional_20261031.csv	33832	0	33832	9423
additional_combined_20261031.csv	36392	2560	33832	9799
lexical_challenge_subset_20261031.csv	25752	1543	24209	6853
phishing_recent_evidence_subset_20261031.csv	468	0	468	367

합본은 정상 파일과 피싱 파일의 합집합입니다. 부분집합 파일은 추가 고유 데이터가 아닙니다.
합본·개별 파일·부분집합을 다시 이어 붙이면 중복이 생기므로 한 용도에 맞게 선택하세요.

수집기 1차 제외 후 집계 단계에서 추가 제외: 공백 등 비정상 URL 3개, 신규 자료 내부 정규화 중복 7개.

[기존 자료와 동일한 학습 입력 구조]
73개 열: url + lex_ 접두어의 숫자 특징 71개 + status.
정상 status=legitimate, 피싱 status=phishing. 필요하면 정상=0, 피싱=1로 변환합니다.
특징 추출기는 기존 코드와 바이트 단위로 동일합니다. url_inventory.csv는 분석용 색인입니다.
출처·수집 시각·도메인·유형 플래그는 학습 특징 CSV에 섞지 않았습니다.

[중복 제외 범위]
기준 3개 원천 CSV: 고유 URL 12,029개 / ICANN 등록 도메인 그룹 6,818개.
원본 dataset_B와 기존 train/validation/test/external_test의 URL이 이 기준 합집합에 포함됨을 확인했습니다.
정확한 URL, 보수적 정규화 URL, 등록 도메인 모두 기존 자료와 겹치지 않습니다.
정규화는 scheme/www/fragment/default-port를 무시하고 비예약문자 escape 및 query 순서를 정리합니다.
URL 원문은 특징 계산에서 변경하지 않았습니다. query 순서가 다른 일부 URL은 보수적으로 합쳐집니다.
기존 원천 URL 중 내부 공백 등으로 엄격 정규화가 불가능한 3개는 원문과 도메인으로 계속 제외했습니다.
해당 CSV 행과 이유를 manifest에 기록했으며 원천 데이터 자체는 고치지 않았습니다.
고정 PSL의 ICANN 부분만 사용합니다. PRIVATE 규칙은 제외하여 공유 호스팅도 같은 등록 도메인으로 묶습니다.
IP 주소 호스트는 IP별 별도 그룹입니다. 도메인 그룹 합계에는 IP 그룹이 포함되며 개수는 manifest에서 따로 표시합니다.
신규 정상 후보가 현재 피싱·의심 피드 도메인과 겹치면 정상 쪽을 제외합니다.

[선호 유형의 정의와 확보 규모]
legitimate: 2,560개, 376개 도메인 그룹
  경로 80자 이상 749, 경로 4단계 이상 896
  쿼리 80자 이상 또는 파라미터 3개 이상 258, percent encoding 포함 276
  짧고 단순한 URL 형태 조건 충족 383
phishing: 33,832개, 9,423개 도메인 그룹
  경로 80자 이상 323, 경로 4단계 이상 813
  쿼리 80자 이상 또는 파라미터 3개 이상 1,021, percent encoding 포함 508
  짧고 단순한 URL 형태 조건 충족 24,209
위 유형들은 겹칠 수 있습니다. 항목별 수를 더하면 전체 고유 수가 되지 않습니다.
짧고 단순한 피싱: 60자 이하, 쿼리/fragment/userinfo/명시 port/IP/percent/punycode/비ASCII 없음,
호스트 label 3개 이하, 경로 2단계 이하. 이는 외형적 조건이며 정상처럼 보인다는 사람의 판정은 아닙니다.
challenge 부분집합은 긴/깊은 경로·복잡 쿼리·인코딩 정상 URL 또는 위 짧은 피싱 URL을 모은 자료입니다.
모델이 실제로 틀린 샘플이라는 뜻은 아니며, 일반 웹 트래픽의 비율을 대표하지도 않습니다.

[정상 URL 출처와 라벨 근거]
Tranco 최신 순위에 등재된 신규 도메인의 실제 공개 HTTPS HTML 페이지와 관측된 링크를 수집했습니다.
HTTP 200, HTML 응답, TLS 검증, robots/페이지 접근 지침, 민감·동작 URL 필터를 적용했습니다.
로그인·폼 제출·JavaScript 실행을 하지 않았으며 403/429/접근 확인 화면을 우회하지 않았습니다.
경로·쿼리 값을 임의 생성하지 않았습니다. 수집 기록에 원래 링크와 출처 페이지를 보존했습니다.
대상 페이지 HTML/robots 스냅샷은 연결되어 있습니다. 다만 일부 링크 발견 문서는 해당 HTML 스냅샷과
직접 연결되는 해시가 없어 모든 출처 anchor를 독립 복원하지는 못했습니다. 해당 범위는 감사 보고서에 표시합니다.
이번 감사에서 내부 링크 2,479개 중 1,426개는 출처 원문의 anchor까지 확인했고, 1,053개는 수집기 관측 기록에 근거합니다.
정상 라벨은 순위와 공개 페이지 관측을 근거로 한 약한 라벨이며 안전 보증이나 독립 보안 판정은 아닙니다.
후보 순위 10,000개 중 도메인 제외 후 9,393개 후보,
이번 패스에서 1,246개 도메인을 시도했고 8,147개는 미시도입니다.
수집 제한: 12.0분, 도메인당 최대 8개. 전체 웹을 망라한 결과는 아닙니다.
Tranco 고정 목록: 746VX (https://tranco-list.eu/list/746VX)
순위 기간·다운로드 해시·수집 시각은 benign/collection_metadata.json에 보존했습니다.

[피싱 URL 출처와 라벨 근거]
OpenPhish Community의 최근 7일 feed 커밋 스냅샷, PhishTank의 현행 verified=yes/online=yes 데이터,
Phishunt가 OpenPhish/PhishTank 등재 여부를 명시한 레코드를 사용했습니다.
피싱 사이트를 직접 방문하지 않았습니다. 라벨은 해당 공급자의 판정에 근거합니다.
수집 단계 확인 URL 33,842개, 미확인 후보 583개.
미확인 후보는 phishing/phishing_candidates_unverified.jsonl에 status=null로 따로 보관하며 학습 CSV에 넣지 않았습니다.
PhishStats 등의 실패/접근 제한은 phishing/failures.json에 기록했습니다.

[새로운 시점/도메인/공격 유형의 해석]
신규 도메인은 기존 데이터에 없던 도메인이라는 뜻입니다. 최근 등록된 도메인이라는 뜻은 아닙니다.
2026-10-31은 수집 날짜이며 모든 URL의 공격 시작일이 아닙니다. PhishTank 현행 피드에는 오래된 신고도 포함될 수 있습니다.
source update, 수집/확인, 신고, 검증, 공급자 first_seen, 검사한 OpenPhish 스냅샷 최초 관측 시각을 구분했습니다.
시간대가 없는 원문 시각은 보존하되 UTC라고 임의 해석하지 않았습니다.
recent_evidence 부분집합은 기존 피드 수집(2026-10-29 15:38:45 KST) 이후의 공급자 first_seen/신고 또는
검사한 7일 OpenPhish 스냅샷에서 첫 관측된 URL을 모읍니다. 포함 이유는 출처 기록에 있습니다.
새로운 공격 기법인지 여부는 이 자료만으로 확정할 수 없습니다. 제공자가 준 표적 브랜드/유형만 보존합니다.

[검증과 사용]
dataset_manifest.json: 파일별 개수·해시·라벨·유형·기존 중복 검사 결과·특징/PSL 해시.
url_provenance.jsonl: URL별 출처 레코드와 유형/시각 근거.
url_inventory.csv: URL별 유형·도메인·시각 색인. 이 파일 자체를 학습 입력으로 쓰지 마세요.
independent_validation.json: 독립 검증 결과(검증 완료 시 제공).
추가 자료는 클래스 비율을 인위적으로 맞추지 않았습니다. 정상/피싱 개수를 보고 학습/평가 목적에 맞게 선택하세요.
새 자료를 외부 평가에 사용한다면 해당 URL과 도메인을 학습에 함께 넣지 마세요.

[재현]
수집기는 collect_benign_expansion.py / collect_phishing_expansion.py입니다. 공개 사이트와 피드는 변하므로 재수집 결과는 달라집니다.
보존된 records와 source_datasets 폴더의 기존 원천 CSV 3개를 사용한 오프라인 특징 재추출은 다음 명령으로 가능합니다.
python assemble_expansion.py --base-dir "기존 프로젝트의 data/source_datasets 절대경로" --benign benign/records.jsonl --phishing phishing/phishing_records.jsonl --phishing-domains current_phishing_domains.txt --output datasets_rebuilt
support에 기존 특징 추출기·도메인 파서·고정 PSL을 포함했습니다. Python 표준 라이브러리만 사용합니다.

[공식 출처/이용 범위]
https://tranco-list.eu/
https://tranco-list.eu/api_documentation
https://openphish.com/phishing_feeds.html
https://github.com/openphish/public_feed
https://openphish.com/terms.html
https://phishtank.org/developer_info.php
https://phishunt.io/
OpenPhish는 개인·독립·학술 연구 용도와 상업 이용/재배포 조건을 구분합니다. 공급자 이용 조건을 확인하세요.
수집 원본과 HTML/robots 스냅샷은 이 로컬 수집 폴더에 보존합니다. 공개 게시나 외부 재배포는 수행하지 않았습니다.
