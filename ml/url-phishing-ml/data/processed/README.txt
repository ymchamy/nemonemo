5개 URL 데이터셋 합본 분할 — 2026-10-31 / seed 42

프로젝트: D:\AndroidStudioProjects\nemonemo\ml\url-phishing-ml
결과 폴더: data/processed
원천 입력: data/source_datasets/의 CSV 5개
추가 수집 기록: data/metadata/source/20261031/

1. 결과

구분          전체       정상       피싱       등록 도메인/IP 그룹
학습          33,895      6,003      27,892     11,638
검증           7,263      1,286       5,977      2,494
테스트         7,263      1,286       5,977      2,485
합계          48,421      8,575      39,846     16,617

48,422행 중 동일 URL의 동일 피싱 행 1개를 제거했습니다.
정상/피싱별 70:15:15 정수 목표와 출처별 정수 목표를 모두 달성했습니다.
전체 피싱 비율은 약 82.29%, 정상은 약 17.71%입니다.
CSV의 기존 구조(url + 71개 lex_ 특징 + status, 총 73열)와 특징값을 유지했습니다.
라벨은 legitimate=정상(0), phishing=피싱(1)입니다.
URL 자체는 식별·추적용이며 기존 모델 입력은 71개 lex_ 특징입니다.

출처 파일                                  학습      검증    테스트    합계
url_lexical_training.csv                     8,001     1,714   1,714    11,429
openphish_lexical_20261029.csv                  210        45      45       300
legitimate_lexical_20261029.csv                 210        45      45       300
phishing_additional_20261031.csv             23,682     5,075   5,075    33,832
legitimate_additional_20261031.csv            1,792       384     384     2,560

2. 도메인 중복 방지

Public Suffix List의 ICANN 규칙으로 등록 도메인을 묶었습니다.
예: a.example.co.kr, b.example.co.kr은 example.co.kr 한 그룹입니다.
PRIVATE 규칙은 사용하지 않아 같은 호스팅 서비스의 하위 도메인도
보수적으로 한 그룹에 배정합니다. IP URL은 정규화한 IP로 묶습니다.
같은 도메인의 정상·피싱 URL이 섞여 있어도 그룹 전체가 함께 이동합니다.
분할 간 정확한 URL과 등록 도메인/IP 그룹의 교집합은 모두 0개입니다.
표기 변형 URL은 제거하지 않지만 같은 도메인 분할 안에 유지됩니다.
기존 URL 3개는 공백으로 엄격한 URL 정규화 검사에서 제외되며,
원본 그대로 보존하고 정확한 URL·도메인 중복 검사는 적용했습니다.
구체적 예외 위치와 사유는 split_manifest.json에 기록했습니다.

3. 클래스 불균형 처리

행 개수는 원래 분포대로 유지하고 학습 전용 가중치를 별도로 만들었습니다.
공식: 전체 학습 행 수 / (2 × 해당 클래스의 학습 행 수)
정상 가중치: 2.8231717474596034
피싱 가중치: 0.6076115015058081
적용 시 각 클래스의 총 가중치는 16,947.5로 같습니다.
train_sample_weights.csv는 train.csv와 같은 행순서이며 URL/라벨/도메인을 포함합니다.
행 복제, SMOTE, 다운샘플링은 하지 않았습니다. 검증·테스트에는 가중치를 적용하지 않습니다.
학습 코드는 가중치 파일을 검증한 뒤 모델 fit 호출에 자동 전달합니다.
동시에 class_weight='balanced'를 설정하면 이중 보정되므로 사용하지 않습니다.

현재 프로젝트의 Pipeline 단계가 features → scale → model인 경우:

from pathlib import Path
from src.data.split_combined_datasets import load_train_sample_weights

data = Path('data/processed')
weights = load_train_sample_weights(
    data / 'train.csv',
    data / 'train_sample_weights.csv',
    data / 'class_weights.json',
)
# X_train과 y_train은 위 train.csv의 원래 행순서로 읽습니다.
# X_train에 가중치 CSV의 열을 추가하지 않습니다.
pipeline.fit(X_train, y_train, model__sample_weight=weights)

정렬·필터링 등으로 학습 행순서를 바꾸면 가중치도 함께 정렬해야 합니다.
제공 로더는 파일 해시, 행순서, URL, 라벨, 가중치 공식을 검증합니다.

4. 재실행 및 후속 학습

분할 코드: src/data/split_combined_datasets.py
출처 균형 코드: src/data/group_source_balance.py
재현 명령(프로젝트 루트에서):
python -m src.data.split_combined_datasets --output-dir data/processed_combined_reproduced --seed 42

이미 있는 출력 폴더를 덮어쓰지 않습니다. 재실행은 새 폴더명을 사용합니다.
설정 프로필: configs/combined_split_20261031.json
train.py는 configs/paths.json의 새 분할·명세·가중치 경로를 읽습니다.
load_training_weights가 학습 행순서, URL/라벨, 파일 해시와 가중치 정책을 검증합니다.
모든 후보의 train fit에만 model__sample_weight가 전달됩니다. 검증 지표는 가중치 없이 계산합니다.
기존 분할 CSV 4개는 요청에 따라 삭제하고 이 합본 폴더를 processed로 변경했습니다.
원천 CSV와 합본 분할·가중치 CSV의 내용은 그대로이며 모델 학습은 실행하지 않았습니다.
학습 전 확인: .\.venv\Scripts\python.exe scripts/check_data.py
학습 실행: .\.venv\Scripts\python.exe -m src.models.train
전처리는 train에만 fit하고, 모델/임계값 선택은 validation에서 수행합니다.
test는 선택이 끝난 뒤 최종 평가에 사용합니다.

이번 요청에 따라 예전 외부 테스트용 정상 300개·피싱 300개도 함께 재분할했습니다.
따라서 이 버전에는 별도 외부 테스트셋이 없습니다.
이전 모델은 새 test의 일부 데이터를 이미 학습했을 수 있으므로 새 train에서
처음부터 학습한 모델을 평가하는 용도로 사용해야 합니다.
이 분할은 여러 시점·출처를 혼합한 도메인 분할이며 미래 시점만의 외부 평가는 아닙니다.
추후 별도 외부 평가를 하려면 이 5개 파일과 URL/도메인이 겹치지 않는 데이터를 확보합니다.
정상 라벨 중 순위 기반 수집분은 추정 정상 라벨입니다. 클래스 가중치가 출처 편향이나
라벨 불확실성을 해결하지는 않습니다. 피싱 recall, 정상 FPR, PR-AUC와 혼동행렬도 함께 봅니다.

5. 산출물

train.csv / validation.csv / test.csv: 학습·검증·테스트, 기존 73열
train_sample_weights.csv: train 전용 행별 가중치
class_weights.json: 공식, 클래스 가중치, train/weight 파일 해시
split_summary.csv: 분할별 개수
source_summary.csv: 출처·분할·라벨별 개수
split_manifest.json: 입력 해시, 규칙, 예외, 결과 및 분할 CSV 해시
row_assignments.jsonl: 결과 행에서 원본 파일/행으로 추적
excluded_rows.jsonl: 제거된 동일 URL 행 1개
source_balance_report.json: 도메인 쌍 교환 전후 출처별 분포
independent_validation.json: 독립 검증 결과

독립 검증 코드: scripts/validate_combined_split.py
분할 알고리즘 테스트: tests/test_group_source_balance.py
합본 생성/가중치 로더 테스트: tests/test_split_combined_datasets.py
