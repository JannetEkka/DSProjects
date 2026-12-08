"""Thin wrapper over SIE Serverless that logs every call (model, primitive, time).

The log is shown in the UI and in the README's run report, so a judge sees SIE at work.
The key is read from SIE_API_KEY; in the cloud session a proxy injects it.
"""

from __future__ import annotations

import hashlib
import json
import os
import time
from pathlib import Path
from typing import Any

from sie_sdk import SIEClient

BASE_URL = os.environ.get("SIE_BASE_URL", "https://api.superlinked.com")
CACHE_DIR = Path(os.environ.get("BAKAYA_CACHE", Path(__file__).resolve().parent.parent / ".cache"))

MODELS = {
    "ocr": "lightonai/LightOnOCR-3-4B:markdown",
    "doc": "docling",
    "fields": "fastino/gliner2-large-v1",
    "ner_multi": "urchade/gliner_multi-v2.1",
    "translate": "tencent/Hy-MT2-1.8B",
    "classify": "knowledgator/gliclass-instruct-large-v1.0",
    "rerank": "Qwen/Qwen3-Reranker-4B",
    "injection": "fastino/gliguard-LLMGuardrails-300M",
    "guard": "Qwen/Qwen3Guard-Gen-4B",
    "writer": "google/gemma-4-31B-it:h100-96k-hires-out8k-no-spec",
}


class SIE:
    def __init__(self, use_cache: bool = True) -> None:
        self.client = SIEClient(BASE_URL, api_key=os.environ.get("SIE_API_KEY", "proxy-injected"))
        self.log: list[dict[str, Any]] = []
        self.use_cache = use_cache
        CACHE_DIR.mkdir(parents=True, exist_ok=True)

    def _key(self, *parts: Any) -> Path:
        h = hashlib.sha256(json.dumps(parts, default=lambda b: hashlib.sha256(b).hexdigest()
                                      if isinstance(b, bytes) else str(b), sort_keys=True).encode()).hexdigest()
        return CACHE_DIR / f"{h[:24]}.json"

    def _call(self, primitive: str, model: str, purpose: str, fn, cache_parts: tuple) -> Any:
        path = self._key(primitive, model, *cache_parts)
        start = time.time()
        cached = self.use_cache and path.exists()
        if cached:
            out = json.loads(path.read_text())
        else:
            out = fn()
            out = json.loads(json.dumps(out, default=str))
            path.write_text(json.dumps(out, ensure_ascii=False))
        self.log.append({"primitive": primitive, "model": model, "purpose": purpose,
                         "ms": round((time.time() - start) * 1000), "cached": cached})
        return out

    def extract(self, model_key: str, item: dict, purpose: str, **kw) -> Any:
        model = MODELS[model_key]
        return self._call("extract", model, purpose,
                          lambda: self.client.extract(model, item, **kw), (item, kw))

    def score(self, query: str, items: list[dict], purpose: str, instruction: str | None = None) -> Any:
        model = MODELS["rerank"]
        kw = {"instruction": instruction} if instruction else {}
        return self._call("score", model, purpose,
                          lambda: self.client.score(model, {"text": query}, items, **kw), (query, items, instruction))

    def chat(self, model_key: str, messages: list[dict], purpose: str, max_tokens: int = 400) -> str:
        model = MODELS[model_key]

        def run():
            r = self.client.chat_completions(model=model, messages=messages,
                                             max_completion_tokens=max_tokens, temperature=0)
            return r
        out = self._call("generate", model, purpose, run, (messages, max_tokens))
        return _chat_text(out)


def _chat_text(r: Any) -> str:
    if isinstance(r, dict):
        if "choices" in r:
            return r["choices"][0]["message"]["content"] or ""
        if "text" in r:
            return r["text"]
    return str(r)
