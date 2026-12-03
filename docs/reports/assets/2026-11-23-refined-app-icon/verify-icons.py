"""Recheck the generated icon containers against the canonical PNG and manifest."""
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = Path(__file__).resolve().parent
# Lanczos downsampling reaches the outer pixel at 16–32 px with alpha at most 4/255.
MAX_DOWNSAMPLE_EDGE_ALPHA = 4
manifest = json.loads((EVIDENCE / "generation.json").read_text())
canonical = Image.open(ROOT / "assets/brand/png/dravion-app-icon@2x.png").convert("RGBA")
checks = []


def check_image(label, image, size):
    image = image.convert("RGBA")
    expected = canonical.resize((size, size), Image.Resampling.LANCZOS)
    alpha = image.getchannel("A")
    edges = [alpha.crop(box).getextrema()[1] for box in (
        (0, 0, size, 1), (0, size - 1, size, size),
        (0, 0, 1, size), (size - 1, 0, size, size),
    )]
    assert image.size == (size, size), label
    assert image.tobytes() == expected.tobytes(), f"Pixel mismatch in {label}"
    assert max(edges) <= (MAX_DOWNSAMPLE_EDGE_ALPHA if size < 48 else 0), label
    assert all(alpha.getpixel(point) == 0 for point in (
        (0, 0), (size - 1, 0), (0, size - 1), (size - 1, size - 1))), label
    checks.append({"image": label, "size": image.size, "pixelsMatchCanonical": True,
                   "edgeMaximumAlpha": edges, "alphaBounds": alpha.getbbox()})


for relative, fingerprint in manifest["outputs"].items():
    path = ROOT / relative
    assert hashlib.sha256(path.read_bytes()).hexdigest() == fingerprint, relative
    with Image.open(path) as image:
        if image.format == "ICO":
            assert image.ico.sizes() == {(size, size) for size in (16, 24, 32, 48, 64, 128, 256)}
            for size in sorted(image.ico.sizes()):
                check_image(f"{relative}@{size[0]}", image.ico.getimage(size), size[0])
        elif image.format == "ICNS":
            sizes = image.info["sizes"]
            # Pillow reads the eight PNG entries. iconutil separately checks the legacy ARGB pair.
            assert {width * scale for width, height, scale in sizes} == {32, 64, 128, 256, 512, 1024}
            for width, height, scale in sizes:
                check_image(f"{relative}@{width}x{scale}", image.icns.getimage((width, height, scale)), width * scale)
        else:
            check_image(relative, image, image.width)

source = ROOT / manifest["source"]
assert hashlib.sha256(source.read_bytes()).hexdigest() == manifest["sourceSHA256"]
assert manifest["sourceSHA256"] == "14c2c93c274c4dc60a2753f6970843efa2dc0c3b2f2a6ce48a2e2563ea7e141e"
original = ROOT / "assets/brand/dravion-app-icon-source.png"
assert hashlib.sha256(original.read_bytes()).hexdigest() == "06d60ad4614a37f62377069ee3c84f562b17cd690a42c85408f5f2a0805281fd"
roundtrip = json.loads((EVIDENCE / "icns-roundtrip.json").read_text())
assert roundtrip["icnsSHA256"] == manifest["outputs"]["platforms/desktop/Assets/AppIcon.icns"]
assert len(roundtrip["images"]) == 10
assert all(image["maxVisibleChannelDifference"] == 0 for image in roundtrip["images"].values())
record = {"status": "passed", "sourceBytesPreserved": True, "previousSourceBytesPreserved": True,
          "outputFiles": len(manifest["outputs"]), "decodedImages": len(checks),
          "nativeICNSRoundtripImages": len(roundtrip["images"]), "checks": checks}
(EVIDENCE / "validation.json").write_text(json.dumps(record, indent=2) + "\n")
print(json.dumps({key: value for key, value in record.items() if key != "checks"}))
