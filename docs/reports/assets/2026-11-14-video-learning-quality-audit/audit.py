"""Read-only source and dependency audit for the desktop video-learning path."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import plistlib
import shutil


def inspect(root):
    checks = {
        "newDesktopMediaBridgeUnimplemented": (
            "apps/desktop-client/native/Sources/DravionDesktopHost/DesktopBrowser.swift",
            "新壳仅支持页面媒体与视频帧读取；媒体下载和转录桥尚未接入。",
        ),
        "mediaPipelineDefaultDisabled": (
            "platforms/desktop/Sources/RelayCore/Browser/BrowserTools.swift",
            "public var supportsMediaPipeline: Bool { false }",
        ),
        "providerRequiresMediaSupport": (
            "platforms/desktop/Sources/RelayCore/Providers.swift",
            "let browser, browser.supportsMediaPipeline, let scope = request.browserScope",
        ),
        "videoGateCountsFramesOnly": (
            "platforms/desktop/Sources/RelayCore/Knowledge/SourceLearning.swift",
            "< min(3, Int(ceil($0.value)))",
        ),
        "mainDocumentTimeoutTenSeconds": (
            "apps/desktop-client/electron/browser.ts",
            "const LOAD_TIMEOUT_MS = 10_000;",
        ),
        "browserOpenWaitEightSeconds": (
            "apps/desktop-client/electron/browser.ts",
            "const AUTO_READ_OPEN_MS = 8_000;",
        ),
        "nativeBridgeTimeoutTwelveSeconds": (
            "apps/desktop-client/native/Sources/DravionDesktopHost/DesktopBrowser.swift",
            "config.timeoutIntervalForRequest = 12; config.timeoutIntervalForResource = 12",
        ),
    }
    results = {}
    for name, (relative, needle) in checks.items():
        path = root / relative
        text = path.read_text()
        lines = [index for index, line in enumerate(text.splitlines(), 1) if needle in line]
        results[name] = {
            "file": relative,
            "sourceSHA256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "matches": bool(lines),
            "lines": lines,
            "sourcePattern": needle,
        }
    application = Path("/Applications/Dravion.app")
    sidecars = application / "Contents/Resources/dravion/sidecars"
    model = Path.home() / "Library/Application Support/RelayNative/media/models/ggml-base.bin"
    configured_model = os.environ.get("DRAVION_WHISPER_MODEL")
    with (application / "Contents/Info.plist").open("rb") as stream:
        info = plistlib.load(stream)
    return {
        "date": "2026-11-14",
        "kind": "read-only source and dependency inspection; no runtime quality claim",
        "installedBuild": info["CFBundleVersion"],
        "sourceChecks": results,
        "dependencies": {
            "currentShellPATH": {
                name: shutil.which(name) is not None
                for name in ("ffmpeg", "ffprobe", "whisper-cli", "yt-dlp")
            },
            "installedWhisperSidecar": (sidecars / "whisper-cli").is_file(),
            "defaultWhisperModel": model.is_file(),
            "explicitWhisperModelInCurrentShell": bool(configured_model),
            "explicitWhisperModelReadable": (
                os.access(configured_model, os.R_OK) if configured_model else None
            ),
        },
        "privateDataRead": False,
        "modelCalls": 0,
        "productionFilesModified": False,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[4]
    result = inspect(root)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"output": str(args.output), "sourceChecks": len(result["sourceChecks"]),
                      "allPatternsFound": all(row["matches"] for row in result["sourceChecks"].values())}))


if __name__ == "__main__":
    main()
