"""JS 정적 모델 추론 (실행 없이 코드만 분석).

필요 파일
- $MODEL_DIR/js_static.bin, js_static.json  (v3: CompPhish + PhreshPhish, 확장 토큰)
- static_model/scorer.py, js_features.py, js_features_v2.py

학습 데이터 범위(인라인 스크립트, 300KB 이하) 밖의 스크립트는 점수에서 제외한다.
"""
import os
import re
from pathlib import Path

MODEL_DIR = Path(os.environ.get("MODEL_DIR", "/models"))
BIN = MODEL_DIR / "js_static.bin"
MAX_SCORE_BYTES = int(os.environ.get("JS_MAX_SCORE_BYTES", "300000"))   # 학습 때 기준과 동일
_scorer = None

# 사이트 자체 코드가 아닌 공용 외부 스크립트 (점수 근거가 되지 않음)
THIRD_PARTY_SIGNS = {
    "gtm": ("Copyright 2012 Google Inc", "googletagmanager", "gtm.configContainerId"),
    "gtag": ("gtag/js", "google-analytics.com", "GoogleAnalyticsObject"),
    "cloudflare": ("_cf_chl_opt", "cdn-cgi/challenge-platform"),
    "adobe": ("_satellite", "adobedtm"),
}
_DATA_ONLY = re.compile(r"^[\s\"']*(eyJ[A-Za-z0-9+/=]{100,}|[\[{][\s\S]*[\]}])[\s\"';]*$")


def _load():
    global _scorer
    if _scorer is None and BIN.exists():
        from .scorer import JSStaticScorer
        _scorer = JSStaticScorer(str(BIN), use_pool=False)
    return _scorer


def _skip_reason(code):
    if len(code.encode("utf-8", "ignore")) > MAX_SCORE_BYTES:
        return "too_large"
    head = code[:5000]
    for name, signs in THIRD_PARTY_SIGNS.items():
        if any(s in head for s in signs):
            return "third_party_" + name
    if _DATA_ONLY.match(code[:200000]):
        return "data_only"
    return None


def score_js_dir(js_dir):
    files = sorted(Path(js_dir).glob("*.js"))
    scorer = _load()
    if scorer is None:
        return {"status": "model_missing", "files": len(files)}

    scripts, skipped = [], {}
    for f in files:
        try:
            code = f.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        reason = _skip_reason(code)
        if reason:
            skipped[reason] = skipped.get(reason, 0) + 1
            continue
        scripts.append({"src": f.stem, "code": code})

    r = scorer.score_page(scripts)
    failed = r["n_files"] - r["n_scored"]
    agg = r["aggregate"]
    if agg is None:
        return {"status": "no_scorable_js", "files": len(files), "failed": failed, "skipped": skipped}

    top = [{"sha256": t["src"], "score": t["score"]} for t in r["top_files"]]
    return {
        "status": "ok",
        "score_max": agg["max"],
        "score_mean": agg["mean"],
        "threshold": scorer.file_threshold,
        "suspicious": agg["max"] >= scorer.file_threshold,
        "files": len(files),
        "failed": failed,
        "skipped": skipped,          # 예: {"too_large": 2, "third_party_gtm": 1}
        "top_scripts": top,
    }