"""Reduce source/label imbalance using whole-domain swaps, without row changes.

Only domains with identical (legitimate, phishing) row counts may be exchanged.
Consequently every split retains its row counts, class counts and domain count.
The objective is a soft preference: integer source quotas and indivisible domains
can prevent an exact optimum. Eight deterministic passes bound the search.
"""
from collections import Counter, defaultdict
import math
import random

from .split_datasets import LABELS, SPLITS, integer_targets

MAX_PASSES = 8
EPSILON = 1e-12


def rebalance_sources(datasets, seed=42):
    """Return new split lists and an audit report; never mutate input records.

    Records have ``row``, ``group`` and ``source_file`` fields, as returned by
    split_datasets.allocate_groups. Source-row provenance and all features remain
    on the original record objects. This routine neither learns from features nor
    changes labels, URLs, domain membership, or the overall class imbalance.
    """
    if set(datasets) != set(SPLITS):
        raise ValueError("Expected exactly train, validation and test datasets")
    groups = defaultdict(list)
    assignment = {}
    strata_set = set()
    original = {name: list(datasets[name]) for name in SPLITS}
    for split, name in enumerate(SPLITS):
        for record in original[name]:
            group = record["group"]
            label, source = record["row"]["status"], record["source_file"]
            if not isinstance(group, str) or not group:
                raise ValueError("Every record must have a nonempty domain group")
            if label not in LABELS or not isinstance(source, str) or not source:
                raise ValueError("Every record must have a known label and source")
            if group in assignment and assignment[group] != split:
                raise ValueError("A domain group already occurs in multiple splits")
            assignment[group] = split
            groups[group].append(record)
            strata_set.add((source, label))
    strata = sorted(strata_set)
    stratum_index = {value: index for index, value in enumerate(strata)}
    counts = [[0] * len(strata) for _ in SPLITS]
    # class vector -> source/label signature -> three lists of domain IDs.
    buckets = defaultdict(dict)
    for group in sorted(groups):
        members = groups[group]
        labels = Counter(record["row"]["status"] for record in members)
        class_vector = tuple(labels[label] for label in LABELS)
        source_vector = [0] * len(strata)
        for record in members:
            source_vector[stratum_index[(record["source_file"], record["row"]["status"])]] += 1
        signature = tuple(source_vector)
        buckets[class_vector].setdefault(signature, [[] for _ in SPLITS])[assignment[group]].append(group)
        for index, amount in enumerate(signature):
            counts[assignment[group]][index] += amount
    before = [row[:] for row in counts]
    targets = [integer_targets(sum(counts[s][i] for s in range(3))) for i in range(len(strata))]

    def objective(matrix):
        return sum((matrix[s][i] - targets[i][s]) ** 2 / max(targets[i][s], 1)
                   for s in range(3) for i in range(len(strata)))

    def source_table(matrix):
        table = {}
        for i, (source, label) in enumerate(strata):
            table.setdefault(source, {})[label] = {name: matrix[s][i] for s, name in enumerate(SPLITS)}
        return table

    def class_table(data):
        return {name: dict((label, sum(r["row"]["status"] == label for r in data[name]))
                           for label in LABELS) for name in SPLITS}

    rng = random.Random(seed)
    for class_vector in sorted(buckets):
        for signature in sorted(buckets[class_vector]):
            for members in buckets[class_vector][signature]:
                rng.shuffle(members)
    objective_before = objective(before)
    swaps = batches = passes = 0
    stop_reason = "pass_limit"
    for _ in range(MAX_PASSES):
        passes += 1
        changed = False
        for class_vector in sorted(buckets, key=lambda v: (-sum(v), v)):
            signatures = sorted(buckets[class_vector])
            for first_index, first in enumerate(signatures):
                for second in signatures[first_index + 1:]:
                    differences = [(i, second[i] - first[i]) for i in range(len(strata))
                                   if first[i] != second[i]]
                    for left in range(3):
                        for right in range(3):
                            if left == right:
                                continue
                            first_bucket = buckets[class_vector][first][left]
                            second_bucket = buckets[class_vector][second][right]
                            available = min(len(first_bucket), len(second_bucket))
                            if not available:
                                continue
                            # Cost of exchanging t pairs is linear*t + quadratic*t^2.
                            # Optimizing the integer t batches equivalent group swaps.
                            linear = 2 * sum(d * ((counts[left][i] - targets[i][left]) / max(targets[i][left], 1)
                                                  - (counts[right][i] - targets[i][right]) / max(targets[i][right], 1))
                                             for i, d in differences)
                            quadratic = sum(d * d * (1 / max(targets[i][left], 1) + 1 / max(targets[i][right], 1))
                                            for i, d in differences)
                            optimum = -linear / (2 * quadratic)
                            choices = {1, available, max(1, min(available, math.floor(optimum))),
                                       max(1, min(available, math.ceil(optimum)))}
                            amount = min(choices, key=lambda t: (linear * t + quadratic * t * t, t))
                            if linear * amount + quadratic * amount * amount >= -EPSILON:
                                continue
                            for _ in range(amount):
                                first_group, second_group = first_bucket.pop(), second_bucket.pop()
                                buckets[class_vector][first][right].append(first_group)
                                buckets[class_vector][second][left].append(second_group)
                                assignment[first_group], assignment[second_group] = right, left
                            for i, difference in differences:
                                counts[left][i] += amount * difference
                                counts[right][i] -= amount * difference
                            swaps += amount
                            batches += 1
                            changed = True
        if not changed:
            stop_reason = "no_improving_swap"
            break
    result = {name: [] for name in SPLITS}
    if swaps:
        for name in SPLITS:
            for record in original[name]:
                result[SPLITS[assignment[record["group"]]]].append(record)
        for split, name in enumerate(SPLITS):
            random.Random(seed + split).shuffle(result[name])
    else:
        result = {name: records[:] for name, records in original.items()}
    objective_after = objective(counts)
    classes_before, classes_after = class_table(original), class_table(result)
    rows_before = {name: len(original[name]) for name in SPLITS}
    rows_after = {name: len(result[name]) for name in SPLITS}
    group_counts_before = {name: len({r["group"] for r in original[name]}) for name in SPLITS}
    group_counts_after = {name: len({r["group"] for r in result[name]}) for name in SPLITS}
    if (classes_before != classes_after or rows_before != rows_after or group_counts_before != group_counts_after
            or objective_after > objective_before + EPSILON):
        raise RuntimeError("Source balancing violated a preserved split invariant")
    result_groups = [{r["group"] for r in result[name]} for name in SPLITS]
    if any(result_groups[i] & result_groups[j] for i in range(3) for j in range(i + 1, 3)):
        raise RuntimeError("Source balancing introduced a shared domain group")
    if Counter(id(r) for name in SPLITS for r in original[name]) != Counter(id(r) for name in SPLITS for r in result[name]):
        raise RuntimeError("Source balancing changed the record multiset")
    report = {
        "seed": seed, "method": "whole-domain swaps with identical class-count vectors",
        "objective": "sum((source_label_count - integer_target)^2 / max(integer_target, 1))",
        "source_label_targets": source_table([[targets[i][s] for i in range(len(strata))] for s in range(3)]),
        "source_counts_before": source_table(before), "source_counts_after": source_table(counts),
        "objective_before": objective_before, "objective_after": objective_after,
        "objective_reduction": objective_before - objective_after,
        "num_swaps": swaps, "num_group_moves": 2 * swaps, "num_batches": batches,
        "passes_completed": passes, "max_passes": MAX_PASSES, "stop_reason": stop_reason,
        "class_counts_before": classes_before, "class_counts_after": classes_after,
        "row_counts_before": rows_before, "row_counts_after": rows_after,
        "domain_counts_before": group_counts_before, "domain_counts_after": group_counts_after,
        "class_vector_bucket_count": len(buckets),
        "source_signature_bucket_count": sum(len(v) for v in buckets.values()),
        "guaranteed_global_optimum": False,
        "notes": ["The objective is a soft source/label preference, not a required quota.",
                  "Only equal-class-count domain pairs can move; larger joint moves are not searched.",
                  "Records and feature values are preserved; class imbalance is not resampled."]}
    return result, report
