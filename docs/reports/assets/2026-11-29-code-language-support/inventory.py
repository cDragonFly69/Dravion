"""Read bundled extension manifests and grammar files; do not execute extensions."""

import argparse
import hashlib
import json
from pathlib import Path


def inventory(directory):
    runtime = Path(directory).resolve()
    metadata = json.loads((runtime / "runtime.json").read_text())
    extensions = []
    for manifest in sorted((runtime / "lib/vscode/extensions").glob("*/package.json")):
        package = json.loads(manifest.read_text())
        contributions = package.get("contributes", {})
        grammars = []
        for grammar in contributions.get("grammars", []):
            grammar_file = (manifest.parent / grammar["path"]).resolve()
            grammar_file.relative_to(runtime)
            grammars.append({
                "language": grammar.get("language"),
                "scopeName": grammar["scopeName"],
                "path": grammar_file.relative_to(runtime).as_posix(),
                "sha256": hashlib.sha256(grammar_file.read_bytes()).hexdigest(),
            })
        extensions.append({
            "id": package["publisher"] + "." + package["name"],
            "version": package["version"],
            "manifestSha256": hashlib.sha256(manifest.read_bytes()).hexdigest(),
            "languages": [entry["id"] for entry in contributions.get("languages", [])],
            "grammars": grammars,
            "debuggers": [entry["type"] for entry in contributions.get("debuggers", [])],
            "nodeEntry": package.get("main"),
            "webEntry": package.get("browser"),
        })
    if not extensions:
        raise ValueError(f"No bundled extension manifests in {runtime}")
    languages = sorted({language for extension in extensions for language in extension["languages"]})
    grammars = {grammar["language"] for extension in extensions for grammar in extension["grammars"] if grammar["language"]}
    return {
        "runtime": str(runtime),
        "version": metadata["version"],
        "codeVersion": metadata["codeVersion"],
        "target": metadata["target"],
        "extensionCount": len(extensions),
        "languageModeCount": len(languages),
        "grammarLanguageCount": len(grammars),
        "languageModes": languages,
        "modesWithoutDirectGrammar": sorted(set(languages) - grammars),
        "extensions": extensions,
    }


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("directories", nargs="+")
args = parser.parse_args()
results = [inventory(directory) for directory in args.directories]
comparison = None if len(results) < 2 else all(result["extensions"] == results[0]["extensions"] for result in results[1:])
print(json.dumps({"scope": "static-bundled-extension-inventory", "results": results, "extensionPayloadsMatch": comparison}, ensure_ascii=False, indent=2))
if comparison is False:
    raise SystemExit("Bundled extension manifests or grammar contents differ between runtimes")
