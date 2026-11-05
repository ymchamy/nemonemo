URL 문자열 기반 피싱 탐지 ML 프로젝트

현재 상태: 6개 후보 동결 및 내부 테스트 평가 완료. 테스트 결과에 따른 학습/모델 선택/임계값 변경 없음.
프로젝트: nemonemo/ml/url-phishing-ml

이전 소규모 데이터의 학습/튜닝 결과는 초기화한 뒤, 새 합본 train으로 처음부터 학습했습니다.
최근 실행: 20261101T064700_675033Z_5358be80 (2026-11-01).
configs/training.json의 6개 후보를 train_sample_weights.csv로 가중 학습하고 validation은 비가중 평가했습니다.
임계값 0.5에서 F1 최고 후보는 RandomForest(max_depth=None, n_estimators=200), F1=0.949190입니다.
해당 Pipeline은 models/실행ID/pipeline.joblib에, 보고서는 reports/experiments/실행ID/report.txt에 있습니다.
모델별 FPR/FP/FN 및 지표: reports/metrics/실행ID/validation_comparison.csv.
F1 기준 저장 모델이며 운영 오탐률 상한에 맞춘 최종 선택은 아닙니다. 이번에 임계값 탐색은 하지 않았습니다.
위 학습 실행에서는 test.csv를 사용하지 않았습니다. 학습·검증 입력과 가중치 파일을 수정하지 않았습니다.

동결 및 테스트 평가 (2026-11-01)
Freeze ID: 20261101T071111_586449Z_frozen_544c4dae
models/FreezeID/freeze_manifest.json에 6개 모델 해시, 특징 순서, 가중치 이력, 7개 판정 규칙을 사전 고정했습니다.
모든 후보의 임계값 0.5와 검증에서 권고한 HGB31 임계값 0.80을 함께 평가했습니다.
저장된 RF(None)/HGB31을 재사용했고, 나머지 4개는 테스트 접근 전에 기존 train으로 재현했습니다.
동결 완료 후 별도 평가 프로세스에서만 test.csv를 읽었습니다. 평가 단계에서 fit 및 모델 파일 쓰기는 차단했습니다.
모델별 테스트 지표: reports/metrics/FreezeID/test_metrics.csv
상세 보고서/무변경 증빙: reports/experiments/FreezeID/test_report.txt 및 evaluation_integrity.json
테스트는 모델/임계값 선택이나 재학습에 사용하지 않았고, 모든 동결 모델의 파일 해시/메모리 상태가 유지됐습니다.
이 테스트셋은 이제 평가에 사용됐습니다. 향후 개선 작업에서 그 결과를 최적화 기준으로 사용하면 독립 평가의 의미가 달라집니다.
평가 스크립트는 scripts/frozen_test.py이며 같은 Freeze ID의 중복 테스트 실행을 거절합니다.

보존한 항목
- data/: 원천 데이터, 합본 분할 CSV, 출처/분할 메타데이터, 로컬 PSL
- configs/paths.json: 데이터 경로, 특징 스키마, 라벨 매핑, 기본 시드, 출력 위치
- src/features/: URL 문자열 특징 추출기
- src/data/: 등록 도메인 추출, 기존 분할 도구, 읽기 전용 데이터 점검
- src/models/: 재사용 가능한 모델 정의, 학습, 평가 지표 및 임계값/튜닝 코드
- scripts/, tests/, .venv/, requirements-training*.txt
- models/ 및 reports/{metrics,figures,experiments}/ 폴더 구조와 .gitkeep

데이터 상태
분할 전 원천 CSV 5개는 data/source_datasets/에 보관합니다.
기본 분할·검증 코드는 기존 3개와 신규 2개를 모두 이 폴더에서 읽습니다.
추가 수집의 출처·제외·검증 기록은 data/metadata/source/20261031/에 보관합니다.
CSV는 원천 폴더에 한 부씩 유지하며, 수집 기록은 모델 입력 특징에 포함하지 않습니다.
기존 분할 CSV 4개를 삭제하고 합본 분할을 data/processed/로 옮겼습니다.
2026-10-31: 원본 3개와 추가 데이터 2개를 통합하고 동일 URL 1행을 제거했습니다.
현재 활성 분할과 학습 가중치 파일은 data/processed/에 있습니다.
학습 33,895행(정상 6,003/피싱 27,892), 검증/테스트 각각 7,263행(정상 1,286/피싱 5,977).
등록 도메인/IP 그룹을 분리하고 클래스 및 출처별 70:15:15 정수 목표를 맞췄습니다.
학습 전용 balanced sample weights를 생성했고 위 최근 실행에서 학습에 적용했습니다.
상세 사용법은 data/processed/README.txt를 참고하세요.
configs/paths.json은 합본 분할 명세와 가중치 경로를 가리킵니다.
configs/combined_split_20261031.json은 같은 활성 데이터의 설명 프로필입니다.
새 합본 분할 도구는 src/data/split_combined_datasets.py이며 기본 출력은 data/processed입니다.
과거 3개 입력 정책의 src/data/split_datasets.py는 data/processed_legacy로 출력합니다.
data/metadata/split/은 삭제된 과거 분할의 기록이며 현재 학습에는 사용하지 않습니다.
data/metadata/project_copy_hashes.json은 현재 보관 파일의 해시이며,
project_copy_hashes_legacy_20261029.json은 교체 전 복사 기록을 보존한 과거 명세입니다.

재사용 코드
src/models/estimators.py: 기존 6개 후보를 만드는 함수(학습된 상태를 저장하지 않음).
src/models/train.py: 설정을 읽어 새 모델을 생성하고 train에만 fit.
src/models/thresholds.py: 오탐률 상한 내 Recall 최대 임계값 계산.
src/models/hgb_tuning.py: 설정에 지정한 HGB 후보 생성.
src/models/tune.py: 새 기준 모델이 준비된 이후 소규모 튜닝에 사용.
scripts/review_hgb_tuning.py: 새 튜닝 실행 결과 검토.
기존 최적값은 활성 설정으로 남아 있지 않습니다.

실행 환경
Python: .venv/Scripts/python.exe
설치 패키지는 requirements-training.lock.txt에 기록되어 있습니다.
환경 의존성 파일은 학습 결과가 아니므로 보존했습니다.

현재 가능한 읽기 전용 점검(프로젝트 루트에서 실행)
.\.venv\Scripts\python.exe scripts/check_data.py
이 점검은 train/validation과 train_sample_weights CSV를 읽고 명세·해시·행순서·가중치 공식을 확인합니다.
test CSV를 읽거나 모델을 학습하지 않습니다.

새 학습을 시작할 때
1. 준비된 합본 분할의 README.txt와 split_manifest.json에서 출처·라벨·평가 범위를 확인합니다.
2. 새 train에서 처음부터 학습합니다. 예전 외부 테스트 600개도 새 분할에 포함됐습니다.
3. 학습 코드는 가중치를 자동 검증하고 train fit에 model__sample_weight로 전달합니다.
   class_weight와의 중복 적용은 거절합니다. validation 지표와 임계값 선택은 가중치 없이 수행합니다.
4. configs/training.json의 기본 설정을 확인합니다.
   threshold=0.5, random_state=42, rf_n_jobs=8, native_threads=4, logistic_max_iter=5000.
5. .\.venv\Scripts\python.exe -m src.models.train
학습 명령은 실제 학습을 시작하며 models/와 reports/에 새로운 실행 결과를 저장합니다.

튜닝은 새 기준 학습 실행이 완료된 후 configs/hgb_tuning.json을 새로 작성해야 합니다.
필수 키: baseline_run, random_state, native_threads, candidates, selection_rule.
삭제된 실행 ID를 다시 기준 모델로 사용할 수 없습니다.

코드 검사
.\.venv\Scripts\python.exe -m unittest tests.test_thresholds tests.test_training -v
테스트의 합성 입력용 설정은 실제 실험 설정과 별개입니다.

가상환경, 데이터 CSV, 모델 및 일부 결과는 .gitignore에 의해 Git에서 제외됩니다.
데이터 파일은 별도로 보관해야 합니다. Android 앱 연동은 이 프로젝트 초기화 범위에 포함하지 않습니다.
