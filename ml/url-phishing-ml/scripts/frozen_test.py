"""Separate processes for pre-test freeze and inference-only held-out evaluation."""
import argparse
from collections import Counter
from contextlib import ExitStack
import csv
from datetime import datetime, timezone
import hashlib
import importlib.metadata
import io
import json
import os
from pathlib import Path
import shutil
import sys
from time import perf_counter
from unittest.mock import patch
import uuid
import warnings

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, average_precision_score, confusion_matrix,
                             precision_recall_fscore_support, roc_auc_score)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from src.data.registered_domain import RegisteredDomainResolver


def now():
    return datetime.now(timezone.utc).isoformat()


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def hashed_text(value):
    return hashlib.sha256(value.encode('utf-8')).hexdigest()


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def write_json(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')


def run_path(parent, name):
    if not name or Path(name).name != name or name in ('.', '..') or any(c in name for c in '/\\:'):
        raise ValueError('Invalid run name')
    return ROOT / parent / name


class DataAccessGuard:
    def __init__(self, phase, protected_models=None):
        self.phase = phase
        self.data_prefix = str(ROOT / 'data').casefold() + os.sep
        self.models_prefix = str(protected_models).casefold() + os.sep if protected_models else None
        self.csv_reads = set()
        self.first_test_open_at = None

    def __call__(self, event, args):
        if event != 'open' or not isinstance(args[0], (str, bytes, os.PathLike)):
            return
        path = os.path.abspath(os.fsdecode(args[0]))
        name = os.path.basename(path).casefold()
        writing = args[2] & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_TRUNC | os.O_APPEND)
        if self.models_prefix and path.casefold().startswith(self.models_prefix) and writing:
            raise RuntimeError('Frozen model or manifest modification forbidden')
        if self.phase == 'freeze' and name in ('test.csv', 'external_test.csv'):
            raise RuntimeError('Test access forbidden until freeze is complete')
        if name == 'external_test.csv':
            raise RuntimeError('External test is outside this evaluation')
        if path.casefold().startswith(self.data_prefix):
            if writing:
                raise RuntimeError('Dataset mutation forbidden')
            if name.endswith('.csv'):
                allowed = {'train.csv', 'validation.csv', 'train_sample_weights.csv'} if self.phase == 'freeze' else {'test.csv'}
                if name not in allowed:
                    raise RuntimeError('Dataset CSV is outside this phase: ' + name)
                self.csv_reads.add(path)
                if name == 'test.csv' and self.first_test_open_at is None:
                    self.first_test_open_at = now()


def score(y, p, threshold):
    labels = (p >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(y, labels, labels=[0, 1]).ravel()
    precision, recall, f1, _ = precision_recall_fscore_support(y, labels, average='binary', pos_label=1, zero_division=0)
    return {'accuracy': float(accuracy_score(y, labels)), 'precision': float(precision),
            'recall': float(recall), 'f1': float(f1), 'roc_auc': float(roc_auc_score(y, p)),
            'average_precision': float(average_precision_score(y, p)),
            'tn': int(tn), 'fp': int(fp), 'fn': int(fn), 'tp': int(tp),
            'normal_fpr': float(fp / (tn + fp)), 'phishing_fnr': float(fn / (fn + tp))}, labels


def freeze(baseline_run, hgb_run):
    guard = DataAccessGuard('freeze')
    sys.addaudithook(guard)
    # Training capabilities are imported only in this pre-test process.
    from src.data.training_data import audit_training_data, load_training_weights
    from src.features.url_features import FEATURE_COLUMNS
    from src.models.estimators import build_candidates
    from src.models.train import (assert_training_context_matches, fit_with_sample_weights,
                                  verify_weighting_files_unchanged)

    baseline_dir = run_path('reports/experiments', baseline_run)
    baseline = read_json(baseline_dir / 'metadata.json')
    candidates = read_json(baseline_dir / 'candidates.json')
    hgb_dir = run_path('models', hgb_run)
    hgb = read_json(hgb_dir / 'metadata.json')
    data, audit = audit_training_data()
    if audit['status'] != 'passed':
        raise ValueError(audit['errors'])
    weights, weight_info = load_training_weights(data, audit)
    assert_training_context_matches(baseline, audit, weight_info)
    assert_training_context_matches(hgb, audit, weight_info)
    if baseline['feature_names_in_order'] != list(FEATURE_COLUMNS) or hgb['feature_names_in_order'] != list(FEATURE_COLUMNS):
        raise ValueError('Feature order mismatch')
    settings = baseline['settings']
    generated = dict(build_candidates(settings))
    if list(generated) != [r['candidate'] for r in candidates]:
        raise ValueError('Candidate plan no longer matches the prior run')
    run_id = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S_%fZ') + '_frozen_' + uuid.uuid4().hex[:8]
    folder = run_path('models', run_id)
    exp = run_path('reports/experiments', run_id)
    folder.mkdir(parents=True, exist_ok=False)
    exp.mkdir(parents=True, exist_ok=False)
    print('Freeze run:', run_id, flush=True)
    frames = {k: pd.DataFrame(v) for k, v in data.items()}
    x = {k: v[list(FEATURE_COLUMNS)].astype(float) for k, v in frames.items()}
    y = {k: v.status.map(baseline['label_mapping']).to_numpy(dtype=int) for k, v in frames.items()}
    existing = {
        'random_forest_depthNone': (run_path('models', baseline_run) / 'pipeline.joblib', baseline),
        'hist_gradient_boosting_leaves31': (hgb_dir / 'pipeline.joblib', hgb),
    }
    models, rules, checks = [], [], []
    with threadpool_limits(settings['native_threads']):
        for old in candidates:
            name = old['candidate']
            pipeline = generated[name]
            if pipeline.named_steps['model'].get_params(deep=False) != old['model_parameters']:
                raise ValueError('Candidate settings changed: ' + name)
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter('always')
                start = perf_counter()
                if name in existing:
                    source, source_meta = existing[name]
                    if sha(source) != source_meta['model_sha256']:
                        raise ValueError('Saved model hash mismatch')
                    pipeline = joblib.load(source)
                    origin = 'reused_saved_model'
                else:
                    fit_with_sample_weights(pipeline, x['train'], y['train'], weights)
                    origin = 'reproduced_from_train_before_any_test_access'
                fit_seconds = 0.0 if name in existing else perf_counter() - start
                p = pipeline.predict_proba(x['validation'])[:, list(pipeline.classes_).index(1)]
            if caught:
                raise RuntimeError('Unexpected reproduction warning: ' + str([str(w.message) for w in caught]))
            measured, _ = score(y['validation'], p, .5)
            tolerances = {k: (1e-6 if k in ('roc_auc', 'average_precision') else 1e-12)
                          for k in old if k in measured}
            differences = {k: measured[k] - old[k] for k in tolerances}
            if not all(abs(differences[k]) <= tolerance for k, tolerance in tolerances.items()):
                write_json(exp / 'reproduction_failure.json', {'candidate': name, 'differences': differences,
                           'tolerances': tolerances, 'test_opened': False})
                raise AssertionError('Validation reproduction differs: ' + name)
            path = folder / (name + '.joblib')
            if name in existing:
                shutil.copyfile(existing[name][0], path)
            else:
                joblib.dump(pipeline, path, compress=3)
            restored = joblib.load(path)
            restored_p = restored.predict_proba(x['validation'])[:, list(restored.classes_).index(1)]
            if not np.allclose(p, restored_p, rtol=1e-12, atol=1e-15):
                raise AssertionError('Reload mismatch')
            for threshold in ([.5, .8] if name == 'hist_gradient_boosting_leaves31' else [.5]):
                assert np.array_equal(p >= threshold, restored_p >= threshold)
                metrics, _ = score(y['validation'], restored_p, threshold)
                rule_id = name + ('_t080' if threshold == .8 else '_t050')
                rules.append({'rule_id': rule_id, 'candidate': name, 'threshold': threshold,
                              'validation_metrics': metrics,
                              'role': 'prior_validation_recommendation' if threshold == .8 else 'fixed_candidate_comparison'})
            models.append({'candidate': name, 'filename': path.name, 'sha256': sha(path),
                           'parameters': pipeline.named_steps['model'].get_params(deep=False),
                           'origin': origin, 'reproduction_fit_seconds': fit_seconds})
            checks.append({'candidate': name, 'prior_validation_metrics_match_within_tolerance': True,
                           'metric_differences': differences, 'absolute_tolerances': tolerances,
                           'reload_labels_identical': True,
                           'max_reload_probability_difference': float(np.max(np.abs(p-restored_p)))})
            print(name, origin, 'validation reproduced', flush=True)
    # These choices are sealed before test.csv is ever opened.
    paths = read_json(ROOT / 'configs/paths.json')
    split_manifest_path = ROOT / paths['data']['split_manifest']
    split = read_json(split_manifest_path)
    psl_path = ROOT / paths['data']['public_suffix_list']
    resolver = RegisteredDomainResolver(psl_path)
    provenance = {name: {'url_hashes': sorted({hashed_text(r['url']) for r in rows}),
                         'domain_hashes': sorted({hashed_text(resolver.group_key(r['url'])) for r in rows})}
                  for name, rows in data.items()}
    write_json(folder / 'development_membership.json', provenance)
    verify_weighting_files_unchanged(weight_info)
    if any(sha(v['path']) != v['sha256'] for v in audit['splits'].values()):
        raise ValueError('Development data changed during preparation')
    test_path = (ROOT / paths['data']['test']).resolve()
    if test_path.name != 'test.csv':
        raise ValueError('Expected test.csv')
    freeze_manifest = {
        'run_id': run_id, 'frozen_at_utc': now(), 'baseline_run': baseline_run, 'hgb_run': hgb_run,
        'models': models, 'evaluation_rules': rules,
        'pretest_recommended_rule': 'hist_gradient_boosting_leaves31_t080',
        'posttest_model_selection_allowed': False, 'posttest_threshold_adjustment_allowed': False,
        'test_driven_training_allowed': False,
        'feature_names_in_order': list(FEATURE_COLUMNS), 'label_mapping': baseline['label_mapping'],
        'positive_class': 1, 'threshold_rule': 'phishing_probability >= threshold',
        'training_weighting': weight_info, 'fit_splits': ['train'], 'evaluation_weighted': False,
        'native_threads': settings['native_threads'], 'random_state': 42,
        'development_sha256': baseline['data_sha256'],
        'membership_file': 'development_membership.json', 'membership_sha256': sha(folder / 'development_membership.json'),
        'expected_test': {'path': str(test_path), **split['outputs']['test.csv']},
        'psl': {'path': str(psl_path), 'sha256': sha(psl_path)},
        'split_manifest_sha256': sha(split_manifest_path), 'reproduction_checks': checks,
        'dataset_csv_reads_before_freeze': sorted(guard.csv_reads), 'test_opened_before_freeze': False,
        'python': sys.version, 'versions': {name: importlib.metadata.version(name) for name in
                    ('numpy', 'pandas', 'scikit-learn', 'joblib', 'scipy', 'threadpoolctl')},
        'evaluation_code_sha256': sha(Path(__file__)),
    }
    write_json(folder / 'freeze_manifest.json', freeze_manifest)
    checksum = sha(folder / 'freeze_manifest.json')
    (folder / 'freeze.sha256').write_text(checksum + '\n', encoding='utf-8')
    write_json(exp / 'freeze_receipt.json', {'frozen_at_utc': freeze_manifest['frozen_at_utc'],
               'manifest_sha256': checksum, 'model_count': len(models), 'rule_count': len(rules),
               'test_opened': False, 'freeze_folder': str(folder)})
    print(json.dumps({'freeze_run': run_id, 'manifest_sha256': checksum,
                      'model_count': len(models), 'rule_count': len(rules)}, indent=2), flush=True)


def prohibit_fit(*args, **kwargs):
    raise RuntimeError('All fitting is forbidden in the held-out evaluation process')


def evaluate(freeze_run):
    folder = run_path('models', freeze_run)
    exp = run_path('reports/experiments', freeze_run)
    guard = DataAccessGuard('evaluate', folder)
    sys.addaudithook(guard)
    frozen = read_json(folder / 'freeze_manifest.json')
    frozen_sha = sha(folder / 'freeze_manifest.json')
    if frozen_sha != (folder / 'freeze.sha256').read_text(encoding='utf-8').strip():
        raise ValueError('Freeze manifest integrity check failed')
    if frozen['evaluation_code_sha256'] != sha(Path(__file__)):
        raise ValueError('Evaluation code changed after freeze')
    for name, version in frozen['versions'].items():
        if importlib.metadata.version(name) != version:
            raise ValueError('Environment changed after freeze: ' + name)
    if frozen['posttest_model_selection_allowed'] or frozen['test_driven_training_allowed'] or frozen['posttest_threshold_adjustment_allowed']:
        raise ValueError('Unsafe evaluation policy')
    if sha(folder / frozen['membership_file']) != frozen['membership_sha256']:
        raise ValueError('Development membership changed')
    membership = read_json(folder / frozen['membership_file'])
    if sha(frozen['psl']['path']) != frozen['psl']['sha256']:
        raise ValueError('PSL changed')
    for entry in frozen['models']:
        if Path(entry['filename']).name != entry['filename'] or sha(folder / entry['filename']) != entry['sha256']:
            raise ValueError('Frozen model hash mismatch')
    # Exclusive marker prevents accidentally evaluating the same freeze repeatedly.
    with (exp / 'test_evaluation_started.json').open('x', encoding='utf-8') as stream:
        json.dump({'started_at_utc': now(), 'freeze_manifest_sha256': frozen_sha}, stream)
    metrics_dir = run_path('reports/metrics', freeze_run)
    metrics_dir.mkdir(parents=True, exist_ok=False)
    expected = frozen['expected_test']
    with ExitStack() as stack:
        for cls in (Pipeline, ColumnTransformer, StandardScaler, LogisticRegression,
                    RandomForestClassifier, HistGradientBoostingClassifier):
            stack.enter_context(patch.object(cls, 'fit', prohibit_fit))
        for cls in (Pipeline, ColumnTransformer, StandardScaler):
            stack.enter_context(patch.object(cls, 'fit_transform', prohibit_fit))
        # The first and only read of held-out bytes happens after freeze and fit blocking.
        raw = Path(expected['path']).read_bytes()
        if hashlib.sha256(raw).hexdigest() != expected['sha256']:
            raise ValueError('Test CSV differs from the pre-test expected hash')
        reader = csv.DictReader(io.StringIO(raw.decode('utf-8-sig'), newline=''))
        if reader.fieldnames != ['url', *frozen['feature_names_in_order'], 'status']:
            raise ValueError('Test schema/order mismatch')
        rows = list(reader)
        if len(rows) != expected['rows'] or Counter(r['status'] for r in rows) != expected['label_counts']:
            raise ValueError('Test counts or labels mismatch')
        if any(None in r or any(v is None for v in r.values()) for r in rows):
            raise ValueError('Malformed test rows')
        urls = [r['url'] for r in rows]
        if len(urls) != len(set(urls)):
            raise ValueError('Duplicate test URLs')
        resolver = RegisteredDomainResolver(frozen['psl']['path'])
        groups = {resolver.group_key(u) for u in urls}
        if len(groups) != expected['domain_groups']:
            raise ValueError('Test domain group count mismatch')
        url_hashes, domain_hashes = {hashed_text(u) for u in urls}, {hashed_text(g) for g in groups}
        overlaps = {split: {'urls': len(url_hashes & set(v['url_hashes'])),
                            'domains': len(domain_hashes & set(v['domain_hashes']))} for split, v in membership.items()}
        if any(any(v.values()) for v in overlaps.values()):
            raise ValueError('Test overlaps development splits; no evaluation performed')
        frame = pd.DataFrame(rows)
        x = frame[frozen['feature_names_in_order']].astype(float)
        if not np.isfinite(x.to_numpy()).all():
            raise ValueError('Nonfinite test features')
        y = frame.status.map(frozen['label_mapping']).to_numpy(dtype=int)
        audit = {'status': 'passed', 'rows': len(rows), 'labels': dict(Counter(frame.status)),
                 'test_sha256': expected['sha256'], 'domain_groups': len(groups),
                 'test_vs_development_overlaps': overlaps, 'feature_count': len(x.columns),
                 'schema_matches': True, 'numeric_and_finite': True, 'duplicate_urls': 0}
        write_json(exp / 'test_data_audit.json', audit)
        predictions = {'csv_line': np.arange(2, len(rows) + 2), 'url': urls, 'y_true': y}
        probabilities, timings, model_checks, results = {}, {}, [], []
        with threadpool_limits(frozen['native_threads']):
            for entry in frozen['models']:
                pipeline = joblib.load(folder / entry['filename'])
                before = joblib.hash(pipeline)
                with warnings.catch_warnings(record=True) as caught:
                    warnings.simplefilter('always')
                    start = perf_counter()
                    p = pipeline.predict_proba(x)[:, list(pipeline.classes_).index(1)]
                    seconds = perf_counter() - start
                if joblib.hash(pipeline) != before:
                    raise AssertionError('Estimator state mutated during inference')
                if not np.isfinite(p).all() or np.any((p < 0) | (p > 1)):
                    raise ValueError('Invalid test probabilities')
                probabilities[entry['candidate']] = p
                timings[entry['candidate']] = (seconds, [{'category': w.category.__name__, 'message': str(w.message)} for w in caught])
                predictions[entry['candidate'] + '_probability'] = p
                model_checks.append({'candidate': entry['candidate'], 'in_memory_state_unchanged': True,
                                     'file_sha256_unchanged': sha(folder / entry['filename']) == entry['sha256']})
            for rule in frozen['evaluation_rules']:
                p = probabilities[rule['candidate']]
                measured, labels = score(y, p, rule['threshold'])
                seconds, warning_info = timings[rule['candidate']]
                results.append({'rule_id': rule['rule_id'], 'candidate': rule['candidate'],
                                'threshold': rule['threshold'], **measured, 'prediction_seconds': seconds,
                                'warning_count': len(warning_info), 'warnings': warning_info,
                                'role_fixed_before_test': rule['role']})
                predictions[rule['rule_id'] + '_prediction'] = labels
    # No selection, optimization, refit, or weight updates occur after scores exist.
    if sha(folder / 'freeze_manifest.json') != frozen_sha or not all(c['file_sha256_unchanged'] for c in model_checks):
        raise AssertionError('Frozen artifacts changed')
    pd.DataFrame([{k: v for k, v in r.items() if k != 'warnings'} for r in results]).to_csv(
        metrics_dir / 'test_metrics.csv', index=False, encoding='utf-8-sig')
    pd.DataFrame(predictions).to_csv(metrics_dir / 'test_predictions.csv', index=False, encoding='utf-8-sig')
    write_json(metrics_dir / 'test_metrics.json', results)
    integrity = {'status': 'passed', 'frozen_at_utc': frozen['frozen_at_utc'],
                 'first_test_open_at_utc': guard.first_test_open_at, 'completed_at_utc': now(),
                 'freeze_manifest_sha256': frozen_sha, 'model_checks': model_checks,
                 'evaluation_dataset_csv_reads': sorted(guard.csv_reads),
                 'all_fit_methods_blocked': True, 'test_used_for_learning': False,
                 'test_used_for_threshold_tuning': False, 'posttest_model_selection': False,
                 'pretest_recommended_rule_unchanged': frozen['pretest_recommended_rule'],
                 'score_weighting': 'none'}
    write_json(exp / 'evaluation_integrity.json', integrity)
    lines = ['동결 후보 모델의 독립 테스트 평가', '', f'Freeze ID: {freeze_run}',
             f"동결 완료: {frozen['frozen_at_utc']}", f'첫 test.csv 읽기: {guard.first_test_open_at}',
             f"동결 명세 SHA-256: {frozen_sha}",
             f"테스트: {len(rows)}행, 정상 {int(sum(y==0))}, 피싱 {int(sum(y==1))}.",
             '동결: 6개 모델, 기본 임계값 0.5; 기존 검증 권고 HGB31 임계값 0.80 별도 비교(총 7개 판정).',
             '저장된 RF(None)/HGB31을 재사용. 나머지 4개는 테스트 접근 전 train과 기존 가중치로 재현.',
             '기존 validation 혼동행렬 및 판정 지표 일치, ROC-AUC/AP 차이 1e-6 이내 확인 후 동결. 수치 차이는 명세에 기록.',
             '허용 오차는 테스트를 보기 전에 정했습니다. train+validation 통합 재학습 없음.',
             '평가는 별도 프로세스에서 실행. fit/fit_transform 호출 및 동결 모델 파일 쓰기를 차단.',
             '테스트 지표는 비가중, 피싱=1 양성. 판정은 확률 >= 사전 고정 임계값.', '',
             '후보 | 임계값 | Accuracy | Precision | Recall | F1 | ROC-AUC | AP | FPR | TN FP FN TP | 예측 초']
    for r in results:
        lines.append(f"{r['candidate']} | {r['threshold']:.2f} | " + ' | '.join(f"{r[k]:.6f}" for k in
            ('accuracy','precision','recall','f1','roc_auc','average_precision','normal_fpr')) +
            f" | {r['tn']} {r['fp']} {r['fn']} {r['tp']} | {r['prediction_seconds']:.6f}")
    lines += ['', '제시 순서는 사전 동결한 후보 순서이며 테스트 순위로 모델을 재선택하지 않았습니다.',
              '검증에서 권고한 HGB31/0.80 판정도 그대로 유지했습니다. 성능 수치에 따라 임계값을 조정하지 않았습니다.',
              '모든 모델의 파일 해시와 추론 전후 메모리 상태가 동일합니다. 테스트 데이터/결과는 학습에 사용하지 않았습니다.',
              '이 결과는 같은 출처들을 통합 후 도메인 분리한 내부 테스트 성능입니다. 별도 외부/미래 시점 검증은 아닙니다.',
              '후보를 여러 개 보고했으므로 이후 이 점수로 재선택/튜닝하면 이 테스트셋은 더 이상 독립 최종 평가용이 아닙니다.',
              f'모델 및 동결 명세: {folder}', f'지표/예측: {metrics_dir}']
    (exp / 'test_report.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(pd.DataFrame([{k: r[k] for k in ('candidate','threshold','accuracy','precision','recall','f1','normal_fpr','fp','fn','roc_auc','average_precision')} for r in results]).to_string(index=False))
    print('Evaluation completed; frozen models unchanged:', freeze_run, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    freeze_parser = commands.add_parser('freeze')
    freeze_parser.add_argument('--baseline-run', required=True)
    freeze_parser.add_argument('--hgb-run', required=True)
    test_parser = commands.add_parser('evaluate')
    test_parser.add_argument('--freeze-run', required=True)
    args = parser.parse_args()
    if args.command == 'freeze':
        freeze(args.baseline_run, args.hgb_run)
    else:
        evaluate(args.freeze_run)
