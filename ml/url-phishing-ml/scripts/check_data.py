"""Read-only train/validation and training-weights audit; no test CSV is opened."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.data.training_data import audit_training_data, load_training_weights


def main():
    rows, report = audit_training_data()
    if report["status"] == "passed":
        try:
            _, report["training_weights"] = load_training_weights(rows, report)
        except (ValueError, KeyError, OSError, TypeError) as exc:
            report["status"] = "failed"
            report["errors"].append(f"Training weights: {exc}")
            report["required_action"] = "Repair weight paths, hashes, row alignment or policy before training."
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if report["status"] == "passed" else 1


if __name__ == "__main__":
    sys.exit(main())
