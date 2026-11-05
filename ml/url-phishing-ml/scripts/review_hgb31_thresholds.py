"""Reproduce recorded weighted HGB31 and review validation thresholds only."""
import argparse
from datetime import datetime, timezone
import importlib.metadata
import json
import os
from pathlib import Path
import sys
from time import perf_counter
import uuid
import warnings

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.pipeline import Pipeline
from threadpoolctl import threadpool_limits

from src.data.training_data import audit_training_data, digest, load_training_weights
from src.features.url_features import FEATURE_COLUMNS
from src.models.thresholds import threshold_curve, select_threshold
from src.models.train import (assert_training_context_matches, fit_with_sample_weights,
                              validation_metrics, verify_weighting_files_unchanged, write_json)


def review(baseline_run):
    if Path(baseline_run).name != baseline_run or any(c in baseline_run for c in '/\\'):
        raise ValueError('Invalid baseline run ID')
    csv_reads = set()
    data_prefix = str(ROOT / 'data').casefold() + os.sep

    def access_guard(event, args):
        if event != 'open' or not isinstance(args[0], (str, bytes, os.PathLike)):
            return
        path = os.path.abspath(os.fsdecode(args[0]))
        name = os.path.basename(path).casefold()
        if name in {'test.csv', 'external_test.csv'}:
            raise RuntimeError('Held-out dataset access forbidden')
        if path.casefold().startswith(data_prefix):
            if args[2] & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND):
                raise RuntimeError('Dataset writes forbidden')
            if name.endswith('.csv'):
                if name not in {'train.csv', 'validation.csv', 'train_sample_weights.csv'}:
                    raise RuntimeError('Unexpected dataset CSV access')
                csv_reads.add(path)

    sys.addaudithook(access_guard)
    baseline_dir = ROOT / 'reports/experiments' / baseline_run
    previous = json.loads((baseline_dir / 'metadata.json').read_text(encoding='utf-8'))
    candidate_path = baseline_dir / 'candidates.json'
    previous_candidate = next(r for r in json.loads(candidate_path.read_text(encoding='utf-8'))
                              if r['candidate'] == 'hist_gradient_boosting_leaves31')
    rows, audit = audit_training_data()
    if audit['status'] != 'passed':
        raise ValueError(audit['errors'])
    weights, weight_info = load_training_weights(rows, audit)
    assert_training_context_matches(previous, audit, weight_info)
    if previous['feature_names_in_order'] != list(FEATURE_COLUMNS):
        raise ValueError('Feature order differs from baseline')
    run_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S_%fZ') + '_hgb31_threshold_' + uuid.uuid4().hex[:8]
    paths = json.loads((ROOT / 'configs/paths.json').read_text(encoding='utf-8'))
    out = {k: ROOT / v / run_id for k, v in paths['outputs'].items()}
    for folder in out.values():
        folder.mkdir(parents=True, exist_ok=False)
    exp, metrics, models, figures = (out[k] for k in ('experiments_dir', 'metrics_dir', 'models_dir', 'figures_dir'))
    print('Run:', run_id, flush=True)
    write_json(exp / 'data_audit.json', audit)
    write_json(exp / 'training_weighting.json', weight_info)
    frames = {k: pd.DataFrame(v) for k, v in rows.items()}
    x = {k: v[list(FEATURE_COLUMNS)].astype(float) for k, v in frames.items()}
    y = {k: v.status.map({'legitimate': 0, 'phishing': 1}).to_numpy(dtype=int) for k, v in frames.items()}
    pipeline = Pipeline([
        ('features', ColumnTransformer([('lexical', 'passthrough', list(FEATURE_COLUMNS))],
                                       remainder='drop', verbose_feature_names_out=False)),
        ('scale', 'passthrough'),
        ('model', HistGradientBoostingClassifier(**previous_candidate['model_parameters'])),
    ])
    with threadpool_limits(previous['settings']['native_threads']), warnings.catch_warnings(record=True) as caught:
        warnings.simplefilter('always')
        started = perf_counter()
        fit_with_sample_weights(pipeline, x['train'], y['train'], weights)
        fit_seconds = perf_counter() - started
        probability = pipeline.predict_proba(x['validation'])[:, list(pipeline.classes_).index(1)]
    measured, _ = validation_metrics(y['validation'], probability, 0.5)
    reproduction = {k: {'previous': previous_candidate[k], 'reproduced': v,
                       'matches': bool(np.isclose(v, previous_candidate[k], rtol=0, atol=1e-12))}
                    for k, v in measured.items()}
    write_json(exp / 'baseline_reproduction.json', reproduction)
    if not all(r['matches'] for r in reproduction.values()):
        raise AssertionError('Recorded HGB31 metrics were not reproduced')
    curve = threshold_curve(y['validation'], probability)
    curve.to_csv(metrics / 'all_thresholds.csv', index=False, encoding='utf-8-sig')

    def measure(t):
        result, _ = validation_metrics(y['validation'], probability, t)
        return {'threshold': t, 'fpr': result['fp'] / (result['tn'] + result['fp']), **result}

    grid = [measure(t) for t in (.1, .2, .3, .4, .5, .55, .6, .65, .7, .75, .8, .85, .9, .95, .97, .99)]
    pd.DataFrame(grid).to_csv(metrics / 'threshold_comparison.csv', index=False, encoding='utf-8-sig')
    constraints = [select_threshold(curve, cap) for cap in (.01, .03, .05, .10)]
    for r in constraints:
        actual = measure(r['threshold'])
        assert all(actual[k] == r[k] for k in ('tn', 'fp', 'fn', 'tp'))
        assert actual['fp'] <= r['allowed_fp']
    pd.DataFrame(constraints).to_csv(metrics / 'fpr_constrained_thresholds.csv', index=False, encoding='utf-8-sig')
    f1_row = curve.sort_values(['f1', 'fp', 'threshold'], ascending=[False, True, False]).iloc[0]
    f1_best = measure(float(f1_row.threshold))
    recommended = next(r for r in constraints if r['max_fpr'] == .05)
    proposal = {'status': 'recommendation_only_not_an_operating_policy_change',
                'basis': 'Provisional 5% empirical validation FPR ceiling; user has not fixed an operating ceiling',
                'recommended': recommended, 'alternatives': constraints,
                'unconstrained_f1_maximum': f1_best,
                'decision_rule': 'phishing_probability >= threshold',
                'limitation': 'Reused validation selection performance; empirical FPR is not a deployment guarantee'}
    write_json(exp / 'threshold_recommendation.json', proposal)
    pd.DataFrame({'csv_line': np.arange(2, len(probability) + 2), 'url': frames['validation'].url,
                  'y_true': y['validation'], 'phishing_probability': probability,
                  'y_pred_at_0_5': (probability >= .5).astype(int),
                  'y_pred_at_proposed_threshold': (probability >= recommended['threshold']).astype(int)
                  }).to_csv(metrics / 'validation_predictions.csv', index=False, encoding='utf-8-sig')
    model_path = models / 'pipeline.joblib'
    joblib.dump(pipeline, model_path, compress=3)
    with threadpool_limits(previous['settings']['native_threads']):
        restored = joblib.load(model_path)
        restored_p = restored.predict_proba(x['validation'])[:, list(restored.classes_).index(1)]
    reload_check = {'rows': len(probability), 'probabilities_exactly_identical': bool(np.array_equal(probability, restored_p)),
                    'max_absolute_probability_difference': float(np.max(np.abs(probability - restored_p)))}
    assert reload_check['probabilities_exactly_identical']
    verify_weighting_files_unchanged(weight_info)
    assert all(digest(v['path']) == v['sha256'] for v in audit['splits'].values())
    versions = {name: importlib.metadata.version(name) for name in ('scikit-learn', 'numpy', 'pandas', 'joblib', 'scipy', 'matplotlib', 'threadpoolctl')}
    metadata = {'run_id': run_id, 'baseline_run': baseline_run,
                'baseline_candidate': previous_candidate['candidate'],
                'candidate_record_sha256': digest(candidate_path),
                'model_parameters': pipeline.named_steps['model'].get_params(deep=False),
                'feature_names_in_order': list(FEATURE_COLUMNS), 'label_mapping': previous['label_mapping'],
                'training_weighting': weight_info, 'data_sha256': previous['data_sha256'],
                'validation_weighted': False, 'fit_splits': ['train'], 'selection_split': 'validation',
                'fit_seconds': fit_seconds, 'python': sys.version, 'library_versions': versions,
                'warnings': [{'category': w.category.__name__, 'message': str(w.message)} for w in caught],
                'threshold_recommendation': proposal, 'reload_check': reload_check,
                'model_sha256': digest(model_path), 'dataset_csv_files_read': sorted(csv_reads),
                'test_csv_loaded': False, 'external_test_csv_loaded': False,
                'operating_policy_changed': False,
                'command': f'.\\.venv\\Scripts\\python.exe scripts/review_hgb31_thresholds.py --baseline-run {baseline_run}',
                'source_sha256': {p: digest(ROOT / p) for p in ('scripts/review_hgb31_thresholds.py', 'src/models/thresholds.py',
                        'src/models/train.py', 'src/data/training_data.py', 'src/features/url_features.py')},
                'outputs': {k: str(v) for k, v in out.items()}}
    write_json(models / 'metadata.json', metadata)
    write_json(exp / 'metadata.json', metadata)
    os.environ.setdefault('MPLCONFIGDIR', str(exp / 'matplotlib_cache'))
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.8))
    for column, label in [('fpr', 'Normal FPR'), ('recall', 'Phishing recall'), ('f1', 'Phishing F1')]:
        axes[0].plot(curve.threshold, curve[column], label=label)
    axes[0].axvline(recommended['threshold'], color='gray', linestyle='--', label='Proposed threshold (5% cap)')
    axes[0].set(xlabel='Phishing probability threshold', ylabel='Rate / score', xlim=(0, 1), ylim=(0, 1), title='Validation threshold comparison')
    axes[0].legend(fontsize=8)
    axes[1].step(curve.fpr, curve.recall, where='post', label='HGB31')
    for r in constraints:
        axes[1].scatter(r['fpr'], r['recall'], color='black', s=20)
        axes[1].annotate(f"cap {r['max_fpr']:.0%}", (r['fpr'], r['recall']), xytext=(4, 7), textcoords='offset points', fontsize=8)
    axes[1].set(xlabel='Normal false positive rate', ylabel='Phishing recall', xlim=(0, .15), ylim=(0, 1), title='Validation FPR / recall trade-off')
    for ax in axes:
        ax.grid(alpha=.25)
    fig.tight_layout()
    fig.savefig(figures / 'threshold_comparison.png', dpi=180)
    plt.close(fig)
    lines = ['HGB31 검증 임계값 비교 보고서', '', f'실행: {run_id}',
             f'기준 학습 실행: {baseline_run}', metadata['command'],
             '기존 실행에는 RandomForest만 저장되어 HGB31을 기록된 설정·데이터·가중치로 재학습했습니다.',
             '임계값 0.5의 전체 지표가 기존 HGB31 기록과 일치함을 확인했습니다.',
             f"train {audit['splits']['train']['rows']}행에만 fit. validation {len(probability)}행 비가중 평가.",
             '정상 오탐률=FP/(TN+FP). 피싱 탐지율=TP/(TP+FN)=Recall. 확률 >= 임계값이면 피싱.',
             '동일 확률은 함께 처리하며, 각 상한 이내에서 Recall 최대/FP 최소/임계값 최대 순으로 선택.', '',
             '임계값 | 정상 오탐률 | 피싱 탐지율 | F1 | Precision | FP | FN']
    for r in grid:
        lines.append(f"{r['threshold']:.2f} | {r['fpr']:.6f} | {r['recall']:.6f} | {r['f1']:.6f} | {r['precision']:.6f} | {r['fp']} | {r['fn']}")
    lines += ['', '오탐률 상한별 최대 탐지율:', '상한 | 임계값 | FPR | Recall | F1 | FP | FN']
    for r in constraints:
        lines.append(f"{r['max_fpr']:.0%} | {r['threshold']:.17g} | {r['fpr']:.6f} | {r['recall']:.6f} | {r['f1']:.6f} | {r['fp']} | {r['fn']}")
    lines += ['', f'제약 없는 F1 최대: {json.dumps(f1_best)}',
              f"조건부 권고: 오탐률 상한을 5%로 가정할 때 임계값 {recommended['threshold']:.17g}.",
              '이는 검토용 제안이며 사용자가 운영 상한을 확정한 것은 아닙니다. 기존 모델/설정은 변경하지 않았습니다.',
              '저장한 pipeline.predict()는 기본 판정입니다. 임계값 검토에는 predict_proba의 피싱 확률을 사용하세요.',
              '검증 데이터로 임계값을 선택한 결과이며 최종 테스트 성능이 아닙니다. 운영 FPR 상한을 보장하지 않습니다.',
              'test.csv 및 external_test.csv는 읽거나 분석/평가하지 않았습니다. 원본/가중치 변경 및 통합 재학습 없음.',
              f'재로드 확인: {json.dumps(reload_check)}',
              *[f'{k}: {v}' for k, v in out.items()]]
    (exp / 'report.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(pd.DataFrame(grid).to_string(index=False))
    print(json.dumps({'run_id': run_id, 'constraints': constraints, 'f1_maximum': f1_best,
                      'reload_check': reload_check, 'fit_seconds': fit_seconds, 'warnings': metadata['warnings']}, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline-run', required=True)
    review(parser.parse_args().baseline_run)
