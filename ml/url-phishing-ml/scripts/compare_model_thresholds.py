"""Reproduce six recorded candidates and compare validation-only FPR constraints.

Run from the ML root with --baseline-run RUN_ID. Each run writes a new directory;
no existing operating policy, dataset, or saved model is replaced.
"""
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
from sklearn.ensemble import RandomForestClassifier
from threadpoolctl import threadpool_limits

from src.data.training_data import LABEL_MAP, audit_training_data, digest, load_training_weights
from src.features.url_features import FEATURE_COLUMNS
from src.models.estimators import build_candidates
from src.models.thresholds import select_threshold, threshold_curve
from src.models.train import (assert_training_context_matches, fit_with_sample_weights,
                              validation_metrics, verify_weighting_files_unchanged, write_json)

CAPS = (0.01, 0.03, 0.05, 0.10)
PROVISIONAL_CAP = 0.05
PACKAGES = ('scikit-learn', 'numpy', 'pandas', 'joblib', 'scipy', 'threadpoolctl')


def compare(baseline_run):
    if (Path(baseline_run).name != baseline_run or baseline_run in {'.', '..'}
            or any(c in baseline_run for c in '/\\:')):
        raise ValueError('Invalid baseline run ID')
    paths = json.loads((ROOT / 'configs/paths.json').read_text(encoding='utf-8'))
    allowed_csv = {(ROOT / paths['data'][key]).resolve()
                   for key in ('train', 'validation', 'train_sample_weights')}
    csv_reads = set()
    data_root = (ROOT / 'data').resolve()

    def access_guard(event, args):
        if event != 'open' or not isinstance(args[0], (str, bytes, os.PathLike)):
            return
        path = Path(os.path.abspath(os.fsdecode(args[0])))
        if path.name.casefold() in {'test.csv', 'external_test.csv'}:
            raise RuntimeError('Held-out dataset access forbidden')
        if path.is_relative_to(data_root):
            if args[2] & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND):
                raise RuntimeError('Dataset writes forbidden')
            if path.suffix.casefold() == '.csv':
                if path not in allowed_csv:
                    raise RuntimeError('Unexpected dataset CSV access')
                csv_reads.add(str(path))

    sys.addaudithook(access_guard)
    baseline_dir = ROOT / paths['outputs']['experiments_dir'] / baseline_run
    baseline_path = baseline_dir / 'metadata.json'
    candidate_path = baseline_dir / 'candidates.json'
    previous = json.loads(baseline_path.read_text(encoding='utf-8'))
    records = json.loads(candidate_path.read_text(encoding='utf-8'))
    candidates = {r['candidate']: r for r in records}
    versions = {p: importlib.metadata.version(p) for p in PACKAGES}
    recorded_versions = {k.lower(): v for k, v in previous['library_versions'].items()}
    if any(recorded_versions[p] != versions[p] for p in PACKAGES):
        raise ValueError('Library versions differ from the recorded baseline')
    if previous['feature_names_in_order'] != list(FEATURE_COLUMNS) or previous['label_mapping'] != LABEL_MAP:
        raise ValueError('Feature order or label mapping differs from the baseline')
    if previous['fit_splits'] != ['train'] or previous['selection_split'] != 'validation':
        raise ValueError('Baseline must fit train only and select on validation')
    rows, audit = audit_training_data()
    if audit['status'] != 'passed':
        raise ValueError(audit['errors'])
    weights, weight_info = load_training_weights(rows, audit)
    assert_training_context_matches(previous, audit, weight_info)
    settings = previous['settings']
    pipelines = build_candidates(settings)
    if [name for name, _ in pipelines] != list(candidates):
        raise ValueError('Candidate set/order differs from the baseline')
    for name, pipeline in pipelines:
        if pipeline.named_steps['model'].get_params(deep=False) != candidates[name]['model_parameters']:
            raise ValueError(f'Model parameters differ from the baseline: {name}')

    run_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S_%fZ') + '_model_thresholds_' + uuid.uuid4().hex[:8]
    out = {key: ROOT / value / run_id for key, value in paths['outputs'].items()}
    for folder in out.values():
        folder.mkdir(parents=True, exist_ok=False)
    exp, metric_dir, model_dir, figure_dir = (out[k] for k in
        ('experiments_dir', 'metrics_dir', 'models_dir', 'figures_dir'))
    print(f'Run: {run_id}', flush=True)
    write_json(exp / 'data_audit.json', audit)
    write_json(exp / 'training_weighting.json', weight_info)
    frames = {k: pd.DataFrame(v) for k, v in rows.items()}
    x = {k: v[list(FEATURE_COLUMNS)].astype(np.float64) for k, v in frames.items()}
    y = {k: v.status.map(LABEL_MAP).to_numpy(dtype=np.int64) for k, v in frames.items()}
    probabilities, curves, selected, reproduction, fit_records = {}, {}, [], {}, []
    with threadpool_limits(settings['native_threads']):
        for name, pipeline in pipelines:
            print(f'Reproducing {name} ...', flush=True)
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter('always')
                started = perf_counter()
                fit_with_sample_weights(pipeline, x['train'], y['train'], weights)
                fit_seconds = perf_counter() - started
                # A fixed tree summation order makes probability thresholds
                # stable across repeated predictions and saved-model reloads.
                # Training still uses the baseline's n_jobs setting.
                if isinstance(pipeline.named_steps['model'], RandomForestClassifier):
                    pipeline.named_steps['model'].set_params(n_jobs=1)
                started = perf_counter()
                p = pipeline.predict_proba(x['validation'])[:, list(pipeline.classes_).index(1)]
                predict_seconds = perf_counter() - started
            measured, _ = validation_metrics(y['validation'], p, 0.5)
            reproduction[name] = {k: {'previous': candidates[name][k], 'reproduced': v,
                'delta': v - candidates[name][k],
                'absolute_tolerance': 1e-6 if k in ('roc_auc', 'average_precision') else 1e-12,
                'matches': bool(np.isclose(v, candidates[name][k], rtol=0,
                    atol=1e-6 if k in ('roc_auc', 'average_precision') else 1e-12))}
                for k, v in measured.items()}
            write_json(exp / 'baseline_reproduction.json', reproduction)
            if not all(r['matches'] for r in reproduction[name].values()):
                raise AssertionError(f'Recorded validation metrics were not reproduced: {name}')
            curve = threshold_curve(y['validation'], p)
            probabilities[name], curves[name] = p, curve
            for cap in CAPS:
                result = select_threshold(curve, cap)
                actual, _ = validation_metrics(y['validation'], p, result['threshold'])
                if any(result[k] != actual[k] for k in ('tn', 'fp', 'fn', 'tp')):
                    raise AssertionError('Threshold decision boundary mismatch')
                if actual['fp'] > result['allowed_fp']:
                    raise AssertionError('FPR constraint violated')
                selected.append({'candidate': name, **result,
                    'fnr': 1.0 - result['recall'], 'roc_auc': measured['roc_auc'],
                    'average_precision': measured['average_precision']})
            model_path = model_dir / f'{name}.joblib'
            joblib.dump(pipeline, model_path, compress=3)
            restored = joblib.load(model_path)
            restored_p = restored.predict_proba(x['validation'])[:, list(restored.classes_).index(1)]
            if not np.allclose(p, restored_p, rtol=0, atol=1e-14):
                raise AssertionError(f'Reloaded model probabilities changed: {name}')
            for result in selected[-len(CAPS):]:
                if not np.array_equal(p >= result['threshold'], restored_p >= result['threshold']):
                    raise AssertionError(f'Reloaded model boundary predictions changed: {name}')
            fit_records.append({'candidate': name, 'threshold': 0.5, **measured,
                'fpr': measured['fp'] / (measured['tn'] + measured['fp']),
                'fnr': measured['fn'] / (measured['tp'] + measured['fn']),
                'fit_seconds': fit_seconds, 'validation_predict_seconds': predict_seconds,
                'warning_count': len(caught),
                'warnings': [{'category': w.category.__name__, 'message': str(w.message)} for w in caught],
                'training_model_parameters': candidates[name]['model_parameters'],
                'model_parameters': pipeline.named_steps['model'].get_params(deep=False),
                'model_path': str(model_path), 'model_sha256': digest(model_path),
                'reload_max_absolute_difference': float(np.max(np.abs(p - restored_p))),
                'reload_threshold_predictions_identical': True})
            print(f'  Baseline reproduced; 5% cap: {selected[-2]}', flush=True)

    # Same validation labels across candidates: max TP minimizes FN. Fixed order
    # resolves an exact TP/FP tie without relying on a noisy runtime measurement.
    winners = [max((r for r in selected if r['max_fpr'] == cap),
                   key=lambda r: (r['tp'], -r['fp'])) for cap in CAPS]
    recommended = next(r for r in winners if r['max_fpr'] == PROVISIONAL_CAP)
    pd.DataFrame(selected).to_csv(metric_dir / 'thresholds_by_model_and_fpr.csv', index=False, encoding='utf-8-sig')
    pd.DataFrame(winners).to_csv(metric_dir / 'best_by_fpr.csv', index=False, encoding='utf-8-sig')
    pd.DataFrame([{k: v for k, v in r.items() if k not in ('warnings', 'model_parameters', 'training_model_parameters')}
                  for r in fit_records]).to_csv(metric_dir / 'baseline_0_5.csv', index=False, encoding='utf-8-sig')
    pd.concat([curve.assign(candidate=name) for name, curve in curves.items()], ignore_index=True).to_csv(
        metric_dir / 'all_thresholds.csv', index=False, encoding='utf-8-sig')
    pd.DataFrame({'csv_line': np.arange(2, len(y['validation']) + 2),
                  'y_true': y['validation'], **probabilities}).to_csv(
        metric_dir / 'validation_probabilities.csv', index=False, encoding='utf-8-sig')
    # Binary float storage also permits an exact independent boundary audit.
    np.savez_compressed(metric_dir / 'validation_probabilities.npz', y_true=y['validation'], **probabilities)
    recommendation = {'status': 'validation_recommendation_only', 'max_fpr': PROVISIONAL_CAP,
        'decision_rule': 'phishing_probability >= threshold', 'positive_class': 1,
        'recommended': recommended, 'alternatives': winners,
        'model_path': str(model_dir / f"{recommended['candidate']}.joblib"),
        'within_model_rule': ['max TP', 'min FP', 'max threshold'],
        'between_model_rule': ['max TP', 'min FP', 'fixed baseline candidate order'],
        'limitation': 'Validation-selected estimates; not an unseen-test result or a deployment FPR guarantee'}
    write_json(exp / 'recommendation.json', recommendation)
    write_json(exp / 'candidates.json', fit_records)
    verify_weighting_files_unchanged(weight_info)
    if any(digest(v['path']) != v['sha256'] for v in audit['splits'].values()):
        raise AssertionError('Development inputs changed during the comparison')
    metadata = {'run_id': run_id, 'baseline_run': baseline_run, 'settings': settings,
        'baseline_metadata_sha256': digest(baseline_path), 'candidate_record_sha256': digest(candidate_path),
        'feature_names_in_order': list(FEATURE_COLUMNS), 'label_mapping': LABEL_MAP,
        'training_weighting': weight_info, 'data_sha256': previous['data_sha256'],
        'validation_weighted': False, 'threshold_selection_weighted': False,
        'fit_splits': ['train'], 'selection_split': 'validation',
        'refit_on_train_plus_validation': False, 'caps': CAPS, 'provisional_cap': PROVISIONAL_CAP,
        'baseline_reproduction_passed': True, 'dataset_csv_files_read': sorted(csv_reads),
        'baseline_reproduction_tolerances': {'confusion_matrix_metrics': 1e-12, 'roc_auc_and_ap': 1e-6},
        'rf_prediction_n_jobs': 1, 'rf_prediction_reason': 'Fixed probability summation order for stable threshold boundaries',
        'test_csv_loaded': False, 'external_test_csv_loaded': False, 'operating_policy_changed': False,
        'python': sys.version, 'python_executable': sys.executable, 'library_versions': versions,
        'source_sha256': {p: digest(ROOT / p) for p in
            ('scripts/compare_model_thresholds.py', 'src/models/thresholds.py', 'src/models/train.py',
             'src/models/estimators.py', 'src/data/training_data.py', 'src/features/url_features.py')},
        'command': f'.\\.venv\\Scripts\\python.exe scripts/compare_model_thresholds.py --baseline-run {baseline_run}',
        'outputs': {k: str(v) for k, v in out.items()}, 'recommendation': recommendation}
    write_json(exp / 'metadata.json', metadata)
    write_json(model_dir / 'metadata.json', metadata)

    os.environ.setdefault('MPLCONFIGDIR', str(exp / 'matplotlib_cache'))
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(10, 6))
    labels = ('LR C=0.1', 'LR C=1', 'RF depth=20', 'RF unlimited', 'HGB leaves=15', 'HGB leaves=31')
    for (name, curve), label in zip(curves.items(), labels):
        line, = ax.step(curve.fpr * 100, curve.recall * 100, where='post', label=label)
        points = [r for r in selected if r['candidate'] == name]
        ax.scatter([r['fpr'] * 100 for r in points], [r['recall'] * 100 for r in points],
                   color=line.get_color(), s=22)
    ax.axvline(PROVISIONAL_CAP * 100, color='gray', linestyle='--', linewidth=1)
    ax.set(xlim=(0, 10.5), ylim=(0, 100), xlabel='Normal false positive rate (%)',
           ylabel='Phishing recall (%)', title='Validation: recall under normal FPR constraints')
    ax.grid(alpha=0.25)
    ax.legend(loc='lower right')
    fig.tight_layout()
    fig.savefig(figure_dir / 'fpr_recall_comparison.png', dpi=180)
    plt.close(fig)
    lines = ['모델별 검증 임계값 비교', '', f'실행: {run_id}', f'기준 실행: {baseline_run}',
        metadata['command'], '',
        '기존 여섯 후보를 동일한 학습 데이터·가중치·설정·라이브러리 버전으로 재학습했습니다.',
        '임계값 0.5의 혼동행렬은 기존과 동일합니다. 파생 지표 허용 오차 1e-12, AUC/AP 허용 오차 1e-6.',
        f"RF는 학습 n_jobs={settings['rf_n_jobs']}, 예측 n_jobs=1로 확률 합산 순서를 고정했습니다. 순위 지표의 미세 차이는 baseline_reproduction.json에 기록합니다.",
        f"학습 {len(y['train']):,}개에만 fit, 검증 {len(y['validation']):,}개(정상 {int(sum(y['validation'] == 0)):,} / 피싱 {int(sum(y['validation'] == 1)):,})는 가중치 없이 평가했습니다.",
        '상한별 허용 FP: ' + ', '.join(f"{r['max_fpr']:.0%}={r['allowed_fp']}" for r in winners),
        '피싱 점수 >= 임계값이면 피싱. 동일 점수는 함께 처리합니다.',
        '각 모델에서 TP 최대 → FP 최소 → 임계값 최대. 모델 간 동률은 TP 최대 → FP 최소 → 기존 후보 순서.', '',
        '모델 | FPR 상한 | 임계값(정밀값) | 실제 FPR | Recall | FNR | Precision | F1 | FP | FN']
    for r in selected:
        lines.append(f"{r['candidate']} | {r['max_fpr']:.0%} | {r['threshold']:.17g} | "
            f"{r['fpr']:.4%} | {r['recall']:.4%} | {r['fnr']:.4%} | {r['precision']:.4%} | "
            f"{r['f1']:.6f} | {r['fp']} | {r['fn']}")
    lines += ['', '상한별 최적 모델:', *[json.dumps(r, ensure_ascii=False) for r in winners], '',
        f"5% 잠정 추천: {recommended['candidate']}, 임계값 {recommended['threshold']:.17g}",
        '추천 임계값은 recommendation.json의 정밀값을 사용하세요. pipeline.predict()는 이 임계값을 적용하지 않습니다.',
        '검증에서 선택한 결과이므로 최종 일반화 성능은 독립 테스트에서 확인해야 합니다.',
        '운영 정상 오탐률을 보장하지 않으며, URL 분류 성능과 후속 JS/API 분석을 포함한 전체 성능은 별도입니다.',
        '이 실행에서는 test.csv 및 external_test.csv에 접근하지 않았고 기존 모델·데이터·운영 정책을 변경하지 않았습니다.']
    (exp / 'report.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(json.dumps({'run_id': run_id, 'winners': winners, 'report': str(exp / 'report.txt')}, indent=2), flush=True)
    return metadata


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline-run', required=True)
    compare(parser.parse_args().baseline_run)
