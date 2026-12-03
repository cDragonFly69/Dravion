"""Install the fixed, account-free local translator into Dravion's app data."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit

REPOSITORY = "mlx-community/Qwen3-4B-Instruct-2507-4bit"
REVISION = "50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b"
WEIGHTS_SHA256 = "2a73c6c248601ab904e035548abd8e6abb65ea27dcb5f342fb0a8910eb44173f"
WEIGHTS_BYTES = 2_263_022_417
CHUNK_BYTES = 16 * 1024 * 1024
FILES = {
    "README.md": "7b17ce562d7ea121c86d2ffdf660eed3726ac5b52cacfa9f1de11a65969f5657",
    "added_tokens.json": "c0284b582e14987fbd3d5a2cb2bd139084371ed9acbae488829a1c900833c680",
    "chat_template.jinja": "40c21f34cf67d8c760ef72f8ad3ae5afad514299d4b06e91dd9a8d705af7b541",
    "config.json": "574349e5a343236546fda55e4744a76e181f534182d7dc60ff1bad7e7a502849",
    "generation_config.json": "835fffe355c9438e7a25be099b3fccaa98350b83451f9fd2d99512e74f1ade48",
    "merges.txt": "8831e4f1a044471340f7c0a83d7bd71306a5b867e95fd870f74d0c5308a904d5",
    "model.safetensors": WEIGHTS_SHA256,
    "model.safetensors.index.json": "388d811b8b7c2608dd04cce1bcb04a8bf715d19b42790894e6d3427ff429a777",
    "special_tokens_map.json": "76862e765266b85aa9459767e33cbaf13970f327a0e88d1c65846c2ddd3a1ecd",
    "tokenizer.json": "aeb13307a71acd8fe81861d94ad54ab689df773318809eed3cbe794b4492dae4",
    "tokenizer_config.json": "4397cc477eb6d79715ccd2000accd6b3531928f30029665832fa1b255f24d2b9",
    "vocab.json": "ca10d7e9fb3ed18575dd1e277a2579c16d108e32f27439684afa0e10b1440910",
}


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path.home() / "Library/Application Support/Dravion/translation/qwen3-4b-2507")
    parser.add_argument("--proxy", help="Explicit download proxy; credentials are not saved")
    parser.add_argument("--evidence", type=Path, required=True)
    args = parser.parse_args()
    if platform.system() != "Darwin" or platform.machine() != "arm64":
        raise RuntimeError("This verified installation targets Apple silicon Macs")
    if int(platform.mac_ver()[0].split(".")[0]) < 26:
        raise RuntimeError("The pinned MLX runtime requires macOS 26 or later")
    if args.proxy:
        proxy = urlsplit(args.proxy)
        if proxy.username or proxy.password or proxy.scheme not in {"http", "https"}:
            raise ValueError("Use an HTTP(S) proxy without credentials in its URL")
    root = args.directory.expanduser().resolve()
    model = root / "model"
    model.mkdir(parents=True, exist_ok=True)
    args.evidence.mkdir(parents=True, exist_ok=True)
    curl = ["curl", "-fsSL", "--connect-timeout", "30", "--max-time", "180"]
    if args.proxy:
        curl += ["--proxy", args.proxy]
    base = f"https://huggingface.co/{REPOSITORY}/resolve/{REVISION}/"

    def download(name):
        target = model / name
        if target.exists() and digest(target) == FILES[name]:
            return
        temporary = model / (name + ".download")
        subprocess.run(curl + ["--output", str(temporary), base + name + "?download=true"], check=True)
        if digest(temporary) != FILES[name]:
            raise RuntimeError("Download checksum mismatch: " + name)
        temporary.replace(target)

    weights = model / "model.safetensors"
    if not weights.exists() or digest(weights) != WEIGHTS_SHA256:
        chunks = root / "download-chunks"
        chunks.mkdir(exist_ok=True)
        def download_chunk(start):
            end = min(start + CHUNK_BYTES, WEIGHTS_BYTES) - 1
            target = chunks / str(start)
            if target.exists() and target.stat().st_size == end - start + 1:
                return target
            for attempt in range(3):
                temporary = chunks / (str(start) + ".part")
                result = subprocess.run(curl + ["--range", f"{start}-{end}", "--output", str(temporary),
                    "--write-out", "%{http_code}", base + f"model.safetensors?download=true&part={start}"],
                    capture_output=True, text=True)
                if result.returncode == 0 and result.stdout == "206" and temporary.stat().st_size == end - start + 1:
                    temporary.replace(target)
                    print(json.dumps({"downloadedChunk": start, "bytes": target.stat().st_size}), flush=True)
                    return target
                print(json.dumps({"failedChunk": start, "attempt": attempt + 1, "exitCode": result.returncode,
                                  "status": result.stdout, "error": result.stderr[-200:]}), flush=True)
                if attempt < 2:
                    time.sleep(attempt + 1)
            raise RuntimeError(f"Model download failed at byte {start}")

        with ThreadPoolExecutor(max_workers=4) as pool:
            parts = list(pool.map(download_chunk, range(0, WEIGHTS_BYTES, CHUNK_BYTES)))
        assembled = model / "model.safetensors.download"
        with assembled.open("wb") as dest:
            for part in parts:
                with part.open("rb") as source:
                    shutil.copyfileobj(source, dest)
        if digest(assembled) != WEIGHTS_SHA256:
            raise RuntimeError("Complete model checksum mismatch; no model was activated")
        assembled.replace(weights)
        shutil.rmtree(chunks)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(download, [name for name in FILES if name != "model.safetensors"]))
    runtime = root / "runtime"
    if not (runtime / "pyvenv.cfg").exists():
        subprocess.run([sys.executable, "-m", "venv", str(runtime)], check=True)
    python = runtime / "bin/python3"
    requirements = Path(__file__).resolve().parents[1] / "apps/desktop-client/local-translation/requirements.txt"
    install = [str(python), "-m", "pip", "--isolated", "install", "--index-url", "https://pypi.org/simple",
               "--cert", "/etc/ssl/cert.pem", "--only-binary=:all:", "-r", str(requirements)]
    if args.proxy:
        install += ["--proxy", args.proxy]
    subprocess.run(install, check=True)
    packages = json.loads(subprocess.check_output([str(python), "-m", "pip", "list", "--format=json"], text=True))
    receipt = {"model": "Qwen3-4B-Instruct-2507-4bit", "revision": REVISION, "repository": REPOSITORY,
               "networkNeededForInference": False, "accountRequired": False, "packages": packages,
               "files": [{"path": name, "sha256": digest(model / name), "bytes": (model / name).stat().st_size} for name in FILES]}
    (args.evidence / "installation.json").write_text(json.dumps(receipt, indent=2) + "\n")
    with tempfile.NamedTemporaryFile(mode="w", dir=root, delete=False) as staged:
        json.dump({"model": receipt["model"], "revision": REVISION}, staged)
    Path(staged.name).replace(root / "ready.json")
    print(json.dumps({"installed": True, "model": receipt["model"], "directory": str(root)}), flush=True)


if __name__ == "__main__":
    main()
