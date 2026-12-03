"""One offline translation per process; the desktop owns cancellation and lifetime.

MLX LM's public load/stream_generate API is reused, without its HTTP server.
See docs/source-provenance.md for the fixed model and dependency versions.
"""
import argparse
import json
import os
from pathlib import Path
import sys
import time

MAX_INPUT_BYTES = 512_000
MAX_PROMPT_TOKENS = 12_288
MAX_OUTPUT_TOKENS = 8_192
MAX_OUTPUT_CHARACTERS = 32_000


def offline(event, _args):
    if event in {"socket.connect", "socket.bind", "socket.getaddrinfo"}:
        raise RuntimeError("Translation workers cannot access the network")


def emit(event, **fields):
    print(json.dumps({"event": event, **fields}, ensure_ascii=False), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=Path, required=True)
    options = parser.parse_args()
    model_directory = options.model.resolve(strict=True)
    if not (model_directory / "model.safetensors").is_file():
        raise ValueError("Local model weights are missing")
    raw = sys.stdin.buffer.readline(MAX_INPUT_BYTES + 1)
    if len(raw) > MAX_INPUT_BYTES or not raw.endswith(b"\n"):
        raise ValueError("Invalid translation request size")
    request = json.loads(raw)
    if not isinstance(request, dict) or set(request) != {"prompt"}:
        raise ValueError("Invalid translation request")
    prompt = request["prompt"]
    if not isinstance(prompt, str) or not prompt.strip():
        raise ValueError("Empty translation request")

    os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1",
                      HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false")
    sys.addaudithook(offline)
    from mlx_lm import load, stream_generate
    from mlx_lm.sample_utils import make_sampler

    model, tokenizer = load(str(model_directory), tokenizer_config={
        "local_files_only": True, "trust_remote_code": False})
    tokens = tokenizer.apply_chat_template([{"role": "user", "content": prompt}],
                                          tokenize=True, add_generation_prompt=True)
    if len(tokens) > MAX_PROMPT_TOKENS:
        emit("error", code="input_too_long")
        return 1
    output, last_emit, reason = "", time.monotonic(), None
    for part in stream_generate(model, tokenizer, prompt=tokens, max_tokens=MAX_OUTPUT_TOKENS,
                                sampler=make_sampler(temp=0)):
        output += part.text
        if len(output) > MAX_OUTPUT_CHARACTERS:
            emit("error", code="output_too_long")
            return 1
        reason = part.finish_reason
        if output and time.monotonic() - last_emit >= 0.05:
            emit("partial", text=output)
            last_emit = time.monotonic()
    if reason != "stop" or not output.strip():
        emit("error", code="incomplete")
        return 1
    emit("done", text=output.strip())
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as error:
        # Do not serialize prompts, model internals or local paths into the UI.
        print(type(error).__name__ + ": " + str(error), file=sys.stderr)
        emit("error", code="engine_failed")
        sys.exit(1)
