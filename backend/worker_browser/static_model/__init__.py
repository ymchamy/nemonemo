"""JS 정적 모델 추론 (실행 없이 코드만 분석).

필요 파일
- $MODEL_DIR/js_static.bin   : fastText 모델 (v3: CompPhish + PhreshPhish, 확장 토큰)
- $MODEL_DIR/js_static.json  : {"file_threshold": 0.66, "features": "js_features_v2", ...}
- static_model/scorer.py, js_features.py, js_features_v2.py

토큰화 방식은 js_static.json 의 "features" 를 scorer.py 가 자동으로 따른다.
모델 파일이 없으면 수집 개수만 반환한다.
"""
import os
from pathlib import Path

MODEL_DIR = Path(os.environ.get("MODEL_DIR", "/models"))
BIN = MODEL_DIR / "js_static.bin"
_scorer = None


def _load():
    global _scorer
    if _scorer is None and BIN.exists():
        from .scorer import JSStaticScorer
        _scorer = JSStaticScorer(str(BIN), use_pool=False)   # Celery 워커 안이라 use_pool=False 필수
    return _scorer


def score_js_dir(js_dir):
    files = sorted(Path(js_dir).glob("*.js"))
    scorer = _load()
    if scorer is None:
        return {"status": "model_missing", "files": len(files)}

    scripts = []
    for f in files:
        try:
            scripts.append({"src": f.stem, "code": f.read_text(encoding="utf-8", errors="ignore")})
        except OSError:
            pass

    r = scorer.score_page(scripts)
    failed = r["n_files"] - r["n_scored"]          # 파싱 실패, 너무 작거나 큰 파일
    agg = r["aggregate"]
    if agg is None:
        return {"status": "no_scorable_js", "files": len(files), "failed": failed}

    top = [{"sha256": t["src"], "score": t["score"]} for t in r["top_files"]]
    return {
        "status": "ok",
        "score_max": agg["max"],                   # 0~1, 합산에는 이 값을 사용
        "score_mean": agg["mean"],
        "threshold": scorer.file_threshold,        # 0.66 (단독 판정용)
        "suspicious": agg["max"] >= scorer.file_threshold,
        "files": len(files),
        "failed": failed,
        "top_scripts": top,
    }v
