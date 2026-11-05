"""Reproducible, domain-disjoint 70:15:15 splits plus a fixed external test set.

Python 3.10+; standard library only. The domain parser is in src/data and the pinned Public Suffix List
is in data/reference. No network access is performed.

Usage:
  python -m src.data.split_datasets --output-dir data/processed_rerun --seed 42

The three input CSVs are read without modification. All 73 columns and feature
values are preserved. Exact duplicate URLs are removed; conflicting labels or
features fail instead of silently selecting a version. External data is held
out first. Every old row with an external ICANN registered-domain group is then
excluded. Whole domains are assigned to the three internal splits, balancing
both labels toward 70:15:15. Ratios may be approximate for indivisible groups.
"""
import argparse
import csv
import hashlib
import json
import math
import random
from collections import Counter, defaultdict
from datetime import datetime, timezone
from fractions import Fraction
from pathlib import Path

from .registered_domain import RegisteredDomainResolver

SOURCE_NAMES = (
    "url_lexical_training.csv",
    "openphish_lexical_20261029.csv",
    "legitimate_lexical_20261029.csv",
)
SPLITS = ("train", "validation", "test")
LABELS = ("legitimate", "phishing")
WEIGHTS = (70, 15, 15)


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def load_csv(path, expected_header=None):
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        header = reader.fieldnames
        if (not header or len(header) != 73 or header[0] != "url" or header[-1] != "status"
                or len(set(header)) != 73 or not all(name.startswith("lex_") for name in header[1:-1])):
            raise ValueError(f"Expected url + 71 lex_ columns + status: {path}")
        if expected_header is not None and header != expected_header:
            raise ValueError(f"CSV schema/order mismatch: {path}")
        records = []
        for number, row in enumerate(reader, start=1):
            if None in row or any(value is None for value in row.values()) or not row["url"]:
                raise ValueError(f"Malformed data row {number}: {path}")
            if row["status"] not in LABELS:
                raise ValueError(f"Unknown label at data row {number}: {path}")
            if not all(math.isfinite(float(row[name])) for name in header[1:-1]):
                raise ValueError(f"Non-finite feature at data row {number}: {path}")
            records.append({"row": row, "source_file": Path(path).name, "source_row": number})
    return header, records


def deduplicate(records):
    seen, unique, removed = {}, [], []
    for record in records:
        url = record["row"]["url"]
        if url in seen:
            first = seen[url]
            if first["row"] != record["row"]:
                raise ValueError("Duplicate URL has conflicting labels or feature values")
            removed.append({"reason": "exact_duplicate_url", "url": url,
                            "status": record["row"]["status"], "source_file": record["source_file"],
                            "source_row": record["source_row"], "kept_source_row": first["source_row"]})
        else:
            seen[url] = record
            unique.append(record)
    return unique, removed


def integer_targets(total):
    """Largest-remainder allocation; output sum equals total without float ties."""
    quotas = [Fraction(total * weight, 100) for weight in WEIGHTS]
    counts = [value.numerator // value.denominator for value in quotas]
    order = sorted(range(3), key=lambda index: (-(quotas[index] - counts[index]), index))
    for index in order[:total - sum(counts)]:
        counts[index] += 1
    return counts


def allocate_groups(records, seed):
    groups = defaultdict(list)
    for record in records:
        groups[record["group"]].append(record)
    if len(groups) < 3:
        raise ValueError("At least three domain groups are required")
    totals = Counter(record["row"]["status"] for record in records)
    targets = {label: integer_targets(totals[label]) for label in LABELS}
    vectors = {group: [sum(record["row"]["status"] == label for record in members)
                       for label in LABELS] for group, members in groups.items()}
    order = sorted(groups)
    rng = random.Random(seed)
    rng.shuffle(order)
    order.sort(key=lambda group: -len(groups[group]))  # Stable, randomized size ties.
    counts = [[0, 0] for _ in SPLITS]
    assignment = {}

    def change_cost(split, vector, direction=1):
        return sum(((counts[split][index] + direction * vector[index] - targets[label][split]) ** 2
                    - (counts[split][index] - targets[label][split]) ** 2)
                   / max(targets[label][split], 1)
                   for index, label in enumerate(LABELS))

    for group in order:
        vector = vectors[group]
        fitting = [split for split in range(3)
                   if all(counts[split][index] + vector[index] <= targets[label][split]
                          for index, label in enumerate(LABELS))]
        choices = fitting or list(range(3))
        tie_order = choices[:]
        rng.shuffle(tie_order)
        chosen = min(tie_order, key=lambda split: change_cost(split, vector))
        assignment[group] = chosen
        counts[chosen] = [counts[chosen][index] + vector[index] for index in range(2)]

    # Improve class-ratio deviations by whole-group moves only, never row moves.
    for _ in range(8):
        improved = False
        for group in reversed(order):
            source, vector = assignment[group], vectors[group]
            alternatives = [(change_cost(source, vector, -1) + change_cost(target, vector), target)
                            for target in range(3) if target != source]
            delta, target = min(alternatives)
            if delta < -1e-12:
                counts[source] = [counts[source][index] - vector[index] for index in range(2)]
                counts[target] = [counts[target][index] + vector[index] for index in range(2)]
                assignment[group] = target
                improved = True
        if not improved:
            break
    result = {name: [] for name in SPLITS}
    for record in records:
        result[SPLITS[assignment[record["group"]]]].append(record)
    if any(not result[name] for name in SPLITS):
        raise ValueError("Domain groups could not produce three nonempty splits")
    for index, name in enumerate(SPLITS):
        random.Random(seed + index).shuffle(result[name])
    return result, targets


def assert_disjoint(datasets):
    names = list(datasets)
    url_sets = {name: {record["row"]["url"] for record in records} for name, records in datasets.items()}
    group_sets = {name: {record["group"] for record in records} for name, records in datasets.items()}
    for name, records in datasets.items():
        if len(url_sets[name]) != len(records):
            raise ValueError(f"Duplicate URLs in {name}")
    for index, left in enumerate(names):
        for right in names[index + 1:]:
            if url_sets[left] & url_sets[right] or group_sets[left] & group_sets[right]:
                raise ValueError(f"URL/domain overlap between {left} and {right}")


def write_csv(path, header, rows):
    with Path(path).open("x", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=header)
        writer.writeheader()
        writer.writerows(rows)


def build_splits(input_dir, output_dir, psl_path, seed=42):
    input_dir, output_dir, psl_path = Path(input_dir), Path(output_dir), Path(psl_path)
    if output_dir.exists():
        raise FileExistsError("Choose a new output directory; existing results are never overwritten")
    paths = [input_dir / name for name in SOURCE_NAMES]
    input_hashes = {path.name: sha256(path) for path in paths}
    header, old_raw = load_csv(paths[0])
    _, new_phishing = load_csv(paths[1], header)
    _, new_legitimate = load_csv(paths[2], header)
    if len(new_phishing) != 300 or any(record["row"]["status"] != "phishing" for record in new_phishing):
        raise ValueError("Expected exactly 300 phishing rows in the OpenPhish file")
    if len(new_legitimate) != 300 or any(record["row"]["status"] != "legitimate" for record in new_legitimate):
        raise ValueError("Expected exactly 300 legitimate rows in the new legitimate file")
    old, duplicate_audit = deduplicate(old_raw)
    external, external_duplicates = deduplicate(new_phishing + new_legitimate)
    if external_duplicates or len(external) != 600:
        raise ValueError("External files must supply 600 unique URLs without conflicting labels")
    # Conflicting labels on a URL across sources must not be hidden by exclusions.
    all_unique = {record["row"]["url"]: record["row"] for record in old}
    for record in external:
        previous = all_unique.get(record["row"]["url"])
        if previous is not None and previous != record["row"]:
            raise ValueError("Cross-source URL has conflicting labels or feature values")
    resolver = RegisteredDomainResolver(psl_path)
    for record in old + external:
        record["group"] = resolver.group_key(record["row"]["url"])
    external_groups = {record["group"] for record in external}
    retained, excluded, overlap_groups = [], [], set()
    for record in old:
        if record["group"] in external_groups:
            overlap_groups.add(record["group"])
            excluded.append({"reason": "domain_in_external_test", "url": record["row"]["url"],
                             "status": record["row"]["status"], "domain_group": record["group"],
                             "source_file": record["source_file"], "source_row": record["source_row"]})
        else:
            retained.append(record)
    datasets, targets = allocate_groups(retained, seed)
    random.Random(seed + 3).shuffle(external)
    datasets["external_test"] = external
    assert_disjoint(datasets)
    if sum(len(datasets[name]) for name in SPLITS) + len(excluded) + len(duplicate_audit) != len(old_raw):
        raise ValueError("Input/output row reconciliation failed")
    if input_hashes != {path.name: sha256(path) for path in paths}:
        raise ValueError("An input file changed during processing")
    output_dir.mkdir(parents=True)
    summaries, output_hashes = [], {}
    for name, records in datasets.items():
        path = output_dir / (name + ".csv")
        write_csv(path, header, (record["row"] for record in records))
        output_hashes[path.name] = sha256(path)
        labels = Counter(record["row"]["status"] for record in records)
        summaries.append({"file": path.name, "rows": len(records), "legitimate": labels["legitimate"],
                          "phishing": labels["phishing"], "domain_groups": len({record["group"] for record in records}),
                          "internal_pool_percent": round(100 * len(records) / len(retained), 6) if name in SPLITS else "",
                          "phishing_percent": round(100 * labels["phishing"] / len(records), 6)})
    write_csv(output_dir / "split_summary.csv", list(summaries[0]), summaries)
    with (output_dir / "excluded_rows.jsonl").open("x", encoding="utf-8") as stream:
        for record in duplicate_audit + excluded:
            stream.write(json.dumps(record, ensure_ascii=False) + "\n")
    with (output_dir / "row_assignments.jsonl").open("x", encoding="utf-8") as stream:
        for name, records in datasets.items():
            for number, record in enumerate(records, start=1):
                stream.write(json.dumps({"split": name, "output_row": number, "url": record["row"]["url"],
                                         "status": record["row"]["status"], "domain_group": record["group"],
                                         "source_file": record["source_file"], "source_row": record["source_row"]}, ensure_ascii=False) + "\n")
    excluded_counts = Counter(record["status"] for record in excluded)
    manifest = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(), "seed": seed,
        "schema": header, "feature_count": 71, "column_count": 73,
        "source_hashes_unchanged": input_hashes, "dataset_hashes": output_hashes,
        "old_input_rows": len(old_raw), "exact_duplicate_rows_removed": len(duplicate_audit),
        "old_unique_rows": len(old), "external_domain_rows_removed": len(excluded),
        "external_domain_rows_removed_by_label": {label: excluded_counts[label] for label in LABELS},
        "overlapping_domain_groups_removed": len(overlap_groups),
        "internal_pool_rows": len(retained), "external_rows": len(external),
        "target_weights": dict(zip(SPLITS, WEIGHTS)), "per_label_integer_targets": targets,
        "splits": summaries, "pairwise_url_overlap": 0, "pairwise_domain_group_overlap": 0,
        "grouping": {
            "type": "registered domain (eTLD+1), PSL ICANN section only; IP literals grouped by canonical IP",
            "psl_file": psl_path.name, "psl_sha256": sha256(psl_path),
            "psl_source": "https://publicsuffix.org/list/public_suffix_list.dat",
            "private_suffix_policy": "Ignored conservatively: tenants of github.io/blogspot.com remain in the same group",
            "idna": "Python standard-library IDNA codec (IDNA 2003)",
        },
        "algorithm": "Seeded, largest-group-first class-balanced greedy allocation; up to 8 whole-group improvement passes; no model scores used",
        "processing": [
            "All feature values and status labels are preserved verbatim; no normalization, feature selection, model training or resampling was performed.",
            "External test is fixed at 300 OpenPhish positives + 300 weakly labelled legitimate candidates.",
            "Exact URL duplicates are removed before domain exclusions; conflicting rows cause failure.",
            "Both label proportions target 70:15:15; indivisible domain groups may prevent exact targets.",
            "IP addresses and registered domains are disjoint across all four datasets.",
            "The external legitimate labels are inferred from selection criteria, not independent security ground truth.",
        ],
    }
    with (output_dir / "split_manifest.json").open("x", encoding="utf-8") as stream:
        json.dump(manifest, stream, ensure_ascii=False, indent=2)
    return manifest


def main():
    folder = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--input-dir", type=Path, default=folder / "data" / "source_datasets")
    parser.add_argument("--output-dir", type=Path, default=folder / "data" / "processed_legacy")
    parser.add_argument("--psl", type=Path, default=folder / "data" / "reference" / "public_suffix_list_20261029.dat")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    manifest = build_splits(args.input_dir, args.output_dir, args.psl, args.seed)
    print(json.dumps({key: manifest[key] for key in ("old_input_rows", "exact_duplicate_rows_removed",
                     "old_unique_rows", "external_domain_rows_removed", "external_domain_rows_removed_by_label",
                     "overlapping_domain_groups_removed", "internal_pool_rows", "splits")}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
