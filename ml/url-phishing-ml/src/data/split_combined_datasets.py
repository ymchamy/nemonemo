"""Split five URL datasets into domain-disjoint train/validation/test sets.

Offline, standard-library-only preparation. Keeps the 73-column lexical
schema and original feature strings. Class weights are computed on train only.
Does not train models, alter source files, or overwrite earlier splits/configs.

Run from the project root:
  python -m src.data.split_combined_datasets
"""
from __future__ import annotations

import argparse
import csv
import json
import math
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit
import re

from ..features.url_features import FEATURE_COLUMNS
from .registered_domain import RegisteredDomainResolver
from .split_datasets import (LABELS, SPLITS, WEIGHTS, allocate_groups, assert_disjoint,
                             deduplicate, load_csv, sha256, write_csv)
from .group_source_balance import rebalance_sources

PROJECT = Path(__file__).resolve().parents[2]
DEFAULT_INPUTS = (
    PROJECT / "data/source_datasets/url_lexical_training.csv",
    PROJECT / "data/source_datasets/openphish_lexical_20261029.csv",
    PROJECT / "data/source_datasets/legitimate_lexical_20261029.csv",
    PROJECT / "data/source_datasets/phishing_additional_20261031.csv",
    PROJECT / "data/source_datasets/legitimate_additional_20261031.csv",
)
EXPECTED_HEADER = ["url", *FEATURE_COLUMNS, "status"]
UNRESERVED = frozenset("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")


def canonical_key(url):
    """Audit duplicate spellings; no URL or feature values are rewritten."""
    p = urlsplit(url)
    if p.scheme.lower() not in {"http", "https"} or not p.hostname:
        raise ValueError("Expected an absolute HTTP(S) URL")
    if url != url.strip() or any(c.isspace() or ord(c) < 32 or ord(c) == 127 for c in url):
        raise ValueError("Whitespace/control character in URL")
    host = p.hostname.lower().rstrip(".").encode("idna").decode("ascii")
    if host.startswith("www."):
        host = host[4:]
    port = p.port
    if (p.scheme.lower(), port) in {("http", 80), ("https", 443)}:
        port = None
    def escape(match):
        char = chr(int(match.group()[1:], 16))
        return char if char in UNRESERVED else match.group().upper()
    path = re.sub(r"%[0-9a-fA-F]{2}", escape, p.path or "/")
    return (host, port, p.username or "", p.password or "", path,
            tuple(sorted(parse_qsl(p.query, keep_blank_values=True))))


def json_file(path, value):
    with Path(path).open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write("\n")


def json_lines(path, records):
    with Path(path).open("x", encoding="utf-8", newline="\n") as stream:
        for record in records:
            stream.write(json.dumps(record, ensure_ascii=True, separators=(",", ":")) + "\n")


def audit_canonical(datasets):
    owners, unavailable = {}, []
    within = Counter()
    for name, records in datasets.items():
        for record in records:
            try:
                key = canonical_key(record["row"]["url"])
            except (ValueError, UnicodeError) as exc:
                unavailable.append({"split": name, "source_file": record["source_file"],
                                    "source_row": record["source_row"], "reason": str(exc),
                                    "exact_and_domain_checks_retained": True})
                continue
            if key in owners:
                if owners[key] != name:
                    raise ValueError("Canonical URL leaked across splits")
                within[name] += 1
            else:
                owners[key] = name
    return {"cross_split_overlap": 0, "within_split_variant_rows": dict(within),
            "canonical_unavailable": unavailable,
            "policy": "Only exact duplicate URLs are removed. Spelling variants remain within the same domain split; malformed historical URLs retain exact/domain checks."}


def load_train_sample_weights(train_path, weights_path, metadata_path=None):
    """Read weights only after checking row order, labels and optional train hash.

    For the current project's features/scale/model Pipeline, pass the returned
    list to pipeline.fit(X_train, y_train, model__sample_weight=weights).
    Do not also enable balanced class_weight.
    """
    train_path, weights_path = Path(train_path), Path(weights_path)
    if metadata_path is not None:
        metadata = json.loads(Path(metadata_path).read_text(encoding="utf-8"))
        if sha256(train_path) != metadata["train_csv_sha256"] or sha256(weights_path) != metadata["sample_weights_csv_sha256"]:
            raise ValueError("Training CSV/weights hash differs from weight metadata")
    with train_path.open(encoding="utf-8-sig", newline="") as a, weights_path.open(encoding="utf-8-sig", newline="") as b:
        train_rows, weight_rows = list(csv.DictReader(a)), list(csv.DictReader(b))
    if len(train_rows) != len(weight_rows) or not train_rows:
        raise ValueError("Training and weights row counts differ or are empty")
    counts = Counter(row["status"] for row in train_rows)
    if set(counts) != set(LABELS):
        raise ValueError("Both classes must be represented")
    weights = []
    for number, (row, weighted) in enumerate(zip(train_rows, weight_rows), 1):
        if weighted["training_row"] != str(number) or weighted["url"] != row["url"] or weighted["status"] != row["status"]:
            raise ValueError("Training and weights ordering/label mismatch")
        value = float(weighted["sample_weight"])
        expected = len(train_rows) / (2 * counts[row["status"]])
        if not math.isfinite(value) or value <= 0 or not math.isclose(value, expected, rel_tol=1e-12):
            raise ValueError("Invalid balanced training weight")
        weights.append(value)
    return weights


def build_combined_splits(inputs, output_dir, psl_path, seed=42):
    inputs, output_dir = [Path(p) for p in inputs], Path(output_dir)
    if output_dir.exists():
        raise FileExistsError("Output exists; choose a new versioned directory")
    if len(inputs) != 5 or len({p.name for p in inputs}) != 5:
        raise ValueError("Expected five distinctly named source CSVs")
    all_records, source_metadata = [], []
    for path in inputs:
        before = sha256(path)
        header, records = load_csv(path, EXPECTED_HEADER)
        if sha256(path) != before:
            raise ValueError("Source changed while reading")
        source_metadata.append({"name": path.name, "path": str(path.resolve()), "rows": len(records),
                                "label_counts": dict(Counter(r["row"]["status"] for r in records)), "sha256": before})
        all_records.extend(records)
    records, duplicates = deduplicate(all_records)
    resolver = RegisteredDomainResolver(psl_path)
    for record in records:
        record["group"] = resolver.group_key(record["row"]["url"])
    datasets, targets = allocate_groups(records, seed)
    original_label_counts = {name: Counter(r["row"]["status"] for r in values) for name, values in datasets.items()}
    datasets, source_balance_report = rebalance_sources(datasets, seed=seed)
    if original_label_counts != {name: Counter(r["row"]["status"] for r in values) for name, values in datasets.items()}:
        raise ValueError("Source balancing changed the primary class allocation")
    assert_disjoint(datasets)
    canonical_audit = audit_canonical(datasets)
    total_labels = Counter(r["row"]["status"] for r in records)
    if sum(map(len, datasets.values())) != len(records) or len(records) + len(duplicates) != len(all_records):
        raise ValueError("Row reconciliation failed")
    if any(Counter(r["row"]["status"] for r in datasets[name])[label] != targets[label][index]
           for index, name in enumerate(SPLITS) for label in LABELS):
        # Whole-domain groups can prevent exact ratios on other datasets.
        exact_targets = False
    else:
        exact_targets = True
    for source in source_metadata:
        if sha256(source["path"]) != source["sha256"]:
            raise ValueError("Source changed during processing")
    output_dir.mkdir(parents=True)
    outputs, summaries, assignments, source_summaries = {}, [], [], []
    for name in SPLITS:
        selected = datasets[name]
        path = output_dir / (name + ".csv")
        write_csv(path, EXPECTED_HEADER, (record["row"] for record in selected))
        labels = Counter(r["row"]["status"] for r in selected)
        domains = {r["group"] for r in selected}
        outputs[path.name] = {"rows": len(selected), "label_counts": dict(labels),
                              "domain_groups": len(domains), "ip_groups": sum(d.startswith("ip:") for d in domains),
                              "sha256": sha256(path)}
        summaries.append({"split": name, "rows": len(selected), "legitimate": labels["legitimate"],
                          "phishing": labels["phishing"], "domain_groups": len(domains),
                          "pool_percent": round(100 * len(selected) / len(records), 6),
                          "phishing_percent": round(100 * labels["phishing"] / len(selected), 6)})
        for number, record in enumerate(selected, 1):
            assignments.append({"split": name, "output_row": number, "url": record["row"]["url"],
                                "status": record["row"]["status"], "domain_group": record["group"],
                                "source_file": record["source_file"], "source_row": record["source_row"]})
        for source in source_metadata:
            members = [r for r in selected if r["source_file"] == source["name"]]
            label_counts = Counter(r["row"]["status"] for r in members)
            source_summaries.append({"split": name, "source_file": source["name"], "rows": len(members),
                                     "legitimate": label_counts["legitimate"], "phishing": label_counts["phishing"]})
    train = datasets["train"]
    train_counts = Counter(r["row"]["status"] for r in train)
    class_weights = {label: len(train) / (len(LABELS) * train_counts[label]) for label in LABELS}
    weight_path = output_dir / "train_sample_weights.csv"
    write_csv(weight_path, ["training_row", "url", "status", "domain_group", "sample_weight"],
              ({"training_row": index, "url": r["row"]["url"], "status": r["row"]["status"],
                "domain_group": r["group"], "sample_weight": format(class_weights[r["row"]["status"]], ".17g")}
               for index, r in enumerate(train, 1)))
    weight_metadata = {"strategy": "balanced", "formula": "n_train / (n_classes * class_count)",
                       "fit_split": "train", "label_mapping": {"legitimate": 0, "phishing": 1},
                       "train_rows": len(train), "train_class_counts": dict(train_counts),
                       "weights_by_status": class_weights,
                       "weights_by_encoded_label": {"0": class_weights["legitimate"], "1": class_weights["phishing"]},
                       "weighted_class_mass": {label: train_counts[label] * class_weights[label] for label in LABELS},
                       "apply_only_to_train": True, "combine_with_class_weight": False,
                       "train_csv_sha256": outputs["train.csv"]["sha256"],
                       "sample_weights_csv_sha256": sha256(weight_path),
                       "pipeline_fit_parameter": "model__sample_weight",
                       "activation": "Loaded and validated through configs/paths.json by the training code, then passed to the train-only fit as model__sample_weight.",
                       "purpose": "Equalize class contributions to training loss without deleting phishing rows or duplicating normal rows."}
    json_file(output_dir / "class_weights.json", weight_metadata)
    loaded_weights = load_train_sample_weights(output_dir / "train.csv", weight_path, output_dir / "class_weights.json")
    weighted_counts = {label: math.fsum(w for r, w in zip(train, loaded_weights) if r["row"]["status"] == label) for label in LABELS}
    if any(not math.isclose(value, len(train) / 2, rel_tol=1e-12) for value in weighted_counts.values()):
        raise ValueError("Balanced training mass assertion failed")
    write_csv(output_dir / "split_summary.csv", list(summaries[0]), summaries)
    write_csv(output_dir / "source_summary.csv", list(source_summaries[0]), source_summaries)
    json_lines(output_dir / "row_assignments.jsonl", assignments)
    json_lines(output_dir / "excluded_rows.jsonl", duplicates)
    json_file(output_dir / "source_balance_report.json", source_balance_report)
    group_members = defaultdict(list)
    for r in records:
        group_members[r["group"]].append(r)
    manifest = {"created_at_utc": datetime.now(timezone.utc).isoformat(), "version": "combined-20261031-v1",
                "seed": seed, "inputs": source_metadata, "outputs": outputs,
                "rows_before": len(all_records), "rows_after": len(records), "label_counts": dict(total_labels),
                "excluded_exact_duplicates": len(duplicates), "domain_groups": len(group_members),
                "mixed_label_domain_groups": sum(len({r["row"]["status"] for r in group}) > 1 for group in group_members.values()),
                "largest_domain_rows": max(map(len, group_members.values())),
                "target_ratios": dict(zip(SPLITS, (0.7, 0.15, 0.15))), "per_label_integer_targets": targets,
                "per_label_integer_targets_met": exact_targets,
                "columns": EXPECTED_HEADER, "feature_count": len(FEATURE_COLUMNS), "column_count": len(EXPECTED_HEADER),
                "grouping": resolver.metadata, "canonical_url_audit": canonical_audit,
                "source_balance_report": source_balance_report,
                "train_weight_metadata": "class_weights.json", "train_weights": "train_sample_weights.csv",
                "input_hashes_unchanged": True, "pairwise_url_overlap": 0, "pairwise_domain_group_overlap": 0,
                "pairwise_canonical_url_overlap": 0, "feature_values_preserved": True,
                "training_performed": False, "resampling_performed": False,
                "notes": ["All five source files participate, including the two former 300-row external-test sources.",
                          "This is a new evaluation design. Previous trained models may have seen URLs now assigned to test; do not report their score here as an independent test.",
                          "Exact URL duplicates are removed; conflicting feature or label rows fail.",
                          "ICANN registered domain or canonical IP is indivisible. PRIVATE suffix rules are ignored conservatively.",
                          "Class ratios are preserved in all splits. Class weights are computed using train only; validation/test have no sampling or weights.",
                          "No scaling, imputation, feature selection, threshold selection, or model fitting was performed.",
                          "Fit future preprocessing only on train. Tune model and thresholds using validation; use test after the choices are fixed.",
                          "Labels from ranked public websites are weak benign labels; provider phishing labels and source/time shifts remain relevant.",
                          "A mixed-source random domain split is not a pure future-time test."]}
    for source in source_metadata:
        if sha256(source["path"]) != source["sha256"]:
            raise ValueError("Source changed before finalizing manifest")
    json_file(output_dir / "split_manifest.json", manifest)
    print(json.dumps({"output_dir": str(output_dir), "splits": summaries, "class_weights": class_weights,
                      "source_balance": source_balance_report}, ensure_ascii=True, indent=2))
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inputs", type=Path, nargs=5, default=DEFAULT_INPUTS)
    parser.add_argument("--output-dir", type=Path, default=PROJECT / "data/processed")
    parser.add_argument("--psl", type=Path, default=PROJECT / "data/reference/public_suffix_list_20261029.dat")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    build_combined_splits(args.inputs, args.output_dir, args.psl, args.seed)


if __name__ == "__main__":
    main()
