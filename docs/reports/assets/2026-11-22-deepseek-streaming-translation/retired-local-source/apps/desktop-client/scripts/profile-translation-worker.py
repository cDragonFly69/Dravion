"""Measure the installed worker; model retention is a diagnostic comparison only.

Reuses the worker's main/emit and MLX LM's public GenerationResponse metrics.
No inference implementation or production lifecycle is replaced on disk.
"""
import argparse
import io
import json
import os
import resource
import runpy
import sys
import time

MAX_DIAGNOSTIC_REQUESTS = 8


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--worker", required=True)
    parser.add_argument("--model", required=True)
    parser.add_argument("--reuse", action="store_true")
    options = parser.parse_args()
    requests = json.load(sys.stdin)
    if not isinstance(requests, list) or not 1 <= len(requests) <= MAX_DIAGNOSTIC_REQUESTS:
        raise ValueError("Expected one to eight diagnostic requests")
    worker = runpy.run_path(options.worker)
    sys.addaudithook(worker["offline"])
    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1",
                      HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false")
    imported = time.perf_counter()
    import mlx.core as mx
    import mlx_lm
    from mlx_lm.sample_utils import make_sampler  # Include the production import.
    import_seconds = time.perf_counter() - imported
    original_load, original_stream = mlx_lm.load, mlx_lm.stream_generate
    original_emit = worker["emit"]
    retained, metrics = None, {}

    def load(*args, **kwargs):
        nonlocal retained
        started = time.perf_counter()
        reused = options.reuse and retained is not None
        result = retained if reused else original_load(*args, **kwargs)
        metrics.update(loadSeconds=time.perf_counter() - started, modelReused=reused,
                       activeBytesAfterLoad=mx.get_active_memory())
        if options.reuse:
            retained = result
        return result

    def stream(*args, **kwargs):
        started = time.perf_counter()
        for part in original_stream(*args, **kwargs):
            if "firstTokenSeconds" not in metrics:
                metrics["firstTokenSeconds"] = time.perf_counter() - started
            metrics.update(promptTokens=part.prompt_tokens, generationTokens=part.generation_tokens,
                           promptSeconds=part.prompt_tokens / part.prompt_tps,
                           generationTokensPerSecond=part.generation_tps,
                           finishReason=part.finish_reason)
            yield part

    def emit(event, **fields):
        if event == "partial" and "firstPartialSeconds" not in metrics:
            metrics["firstPartialSeconds"] = time.perf_counter() - metrics["started"]
        original_emit(event, **fields)

    mlx_lm.load, mlx_lm.stream_generate = load, stream
    worker["main"].__globals__["emit"] = emit
    sys.argv = [options.worker, "--model", options.model]
    for index, request in enumerate(requests):
        mx.reset_peak_memory()
        metrics = {"event": "metrics", "index": index, "started": time.perf_counter(),
                   "importSeconds": import_seconds if index == 0 else 0}
        sys.stdin = io.TextIOWrapper(io.BytesIO((json.dumps(request) + "\n").encode()))
        if worker["main"]() != 0:
            raise RuntimeError("The installed worker did not complete translation")
        metrics.update(requestSeconds=time.perf_counter() - metrics.pop("started"),
                       mlxPeakBytes=mx.get_peak_memory(), mlxActiveBytes=mx.get_active_memory(),
                       mlxCacheBytes=mx.get_cache_memory(), processPeakRSSBytes=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss)
        print(json.dumps(metrics), file=sys.stderr, flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
