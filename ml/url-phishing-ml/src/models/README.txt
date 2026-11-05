이 폴더는 재사용 가능한 모델 정의 및 학습/검증 코드입니다.
학습된 모델은 프로젝트 루트 models/에 저장합니다.

현재는 data/processed의 합본 데이터와 train 가중치를 연결한 상태입니다.
선택된 모델, 저장된 Pipeline, 운영 임계값은 없으며 실제 학습은 실행하지 않았습니다.
configs/training.json에 기존 6개 후보의 기본 실행 설정을 준비했습니다.

estimators.py: 6개 후보 Pipeline 생성
train.py: 새 설정에 따라 train에 fit하고 validation으로 비교
thresholds.py: 오탐률 제약을 만족하는 임계값 검토
hgb_tuning.py: 설정에 지정된 HGB 후보 생성
tune.py: 새 기준 모델로 튜닝 실행 및 임계값 선택

학습 전에 scripts/check_data.py로 데이터/명세/가중치를 읽기 전용 검증할 수 있습니다.
학습 및 튜닝 fit은 train에만 model__sample_weight를 적용하며 검증은 가중치 없이 평가합니다.
class_weight를 동시에 설정하는 후보는 이중 보정을 방지하기 위해 거절합니다.
튜닝은 새 학습 실행을 baseline_run으로 지정한 configs/hgb_tuning.json이 필요합니다.
설정이 없으면 학습/튜닝 명령은 결과를 생성하지 않고 준비 안내로 종료합니다.
자세한 절차는 프로젝트 루트 README.txt를 참고하세요.
