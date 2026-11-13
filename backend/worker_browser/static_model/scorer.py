"""서버(browser 큐)에서 쓰는 JS 정적 점수기: 파일별 점수 → 페이지 점수(max / 평균 / 상위3 평균).

    scorer = JSStaticScorer("models/js_static.bin")
    result = scorer.score_page([{"src": url, "code": code}, ...])

Celery 주의: prefork 워커(기본값)는 데몬 프로세스라 자식 프로세스를 못 만든다.
  → 워커를 `--pool=threads` 또는 `--pool=solo`로 띄우거나, JSStaticScorer(..., use_pool=False).
"""
from __future__ import annotations

import hashlib, importlib, json, os, time
from multiprocessing import Pool, TimeoutError as MPTimeout
import fasttext


def _load_features(name):
    """모델 json 에 적힌 토큰화 모듈을 불러옴 (패키지 안이면 상대 경로로)."""
    if __package__:
        try:
            return importlib.import_module("." + name, __package__)
        except ImportError:
            pass
    return importlib.import_module(name)


class JSStaticScorer:
    def __init__(self, model_path, cfg_path=None, workers=4, file_timeout=10.0,
                 page_timeout=30.0, use_pool=True, topk=3):
        self.model = fasttext.load_model(model_path)
        cfg_path = cfg_path or os.path.splitext(model_path)[0] + ".json"
        self.cfg = json.load(open(cfg_path)) if os.path.exists(cfg_path) else {}
        self.file_threshold = self.cfg.get("file_threshold", 0.5)
        # 학습 때 쓴 토큰화 방식과 반드시 같아야 함 → 모델 json 의 "features" 를 따름
        self.F = _load_features(self.cfg.get("features", "js_features"))
        self.workers, self.file_timeout, self.page_timeout = workers, file_timeout, page_timeout
        self.use_pool, self.topk = use_pool, topk
        self._pool = Pool(workers) if use_pool else None

    # ---------- 파일 하나 ----------
    def _prob(self, tokens):
        # 리스트로 넣고 k=1: fastText 0.9.x + NumPy 2 에서 문자열 단건 predict는 에러,
        # k=2 확률은 값이 깨지는 버그가 있어서 이 방식으로 우회
        labels, probs = self.model.predict([self.F.to_line(tokens)], k=1)
        p = float(min(1.0, probs[0][0]))
        return p if labels[0][0] == "__label__bad" else 1.0 - p

    def _tokenize_all(self, codes):
        if not self.use_pool:
            return [(self.F.to_tokens(c), None) for c in codes]
        jobs = [self._pool.apply_async(self.F.to_tokens, (c,)) for c in codes]
        deadline, out, broken = time.time() + self.page_timeout, [], False
        for j in jobs:
            try:
                left = max(0.1, min(self.file_timeout, deadline - time.time()))
                out.append((j.get(timeout=left), None))
            except MPTimeout:
                out.append((None, "timeout")); broken = True
            except Exception:
                out.append((None, "error"))
        if broken:  # 멈춘 워커는 죽이고 풀 재생성
            self._pool.terminate(); self._pool = Pool(self.workers)
        return out

    # ---------- 페이지 전체 ----------
    def score_page(self, scripts: list[dict]) -> dict:
        """scripts: [{"src": 출처URL 또는 'inline#0', "code": 원문}, ...]"""
        uniq, seen = [], set()
        for s in scripts:  # 같은 파일이 여러 번 로드되면 한 번만 (평균 왜곡 방지)
            h = hashlib.sha256(s["code"].encode("utf-8", "ignore")).hexdigest()
            if h not in seen:
                seen.add(h); uniq.append({**s, "sha": h})

        per_file, todo = [], []
        for s in uniq:
            n = len(s["code"].encode("utf-8", "ignore"))
            if n < self.F.MIN_BYTES:
                per_file.append({"src": s["src"], "score": None, "status": "too_small"})
            elif n > self.F.MAX_BYTES:
                per_file.append({"src": s["src"], "score": None, "status": "too_large"})
            else:
                todo.append(s)

        for s, (toks, err) in zip(todo, self._tokenize_all([s["code"] for s in todo])):
            if toks is None:
                per_file.append({"src": s["src"], "score": None, "status": err or "parse_fail"})
            else:
                per_file.append({"src": s["src"], "score": round(self._prob(toks), 4),
                                 "status": "ok", "n_tokens": len(toks)})

        scores = sorted((f["score"] for f in per_file if f["score"] is not None), reverse=True)
        top = sorted((f for f in per_file if f["score"] is not None),
                     key=lambda f: f["score"], reverse=True)[:self.topk]
        agg = None
        if scores:
            agg = {"max": scores[0],
                   "mean": round(sum(scores) / len(scores), 4),
                   f"top{self.topk}_mean": round(sum(scores[:self.topk]) / min(len(scores), self.topk), 4),
                   "n_over_threshold": sum(s >= self.file_threshold for s in scores)}
        return {
            "n_files": len(uniq),
            "n_scored": len(scores),
            "n_parse_fail": sum(f["status"] == "parse_fail" for f in per_file),
            "aggregate": agg,              # 스크립트가 하나도 없거나 전부 실패하면 None
            "top_files": top,              # reasons[]에 "의심 스크립트: ..." 로 쓰기
            "per_file": per_file,
            "file_threshold": self.file_threshold,
        }

    def close(self):
        if self._pool:
            self._pool.terminate()
