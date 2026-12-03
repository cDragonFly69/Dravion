"""Record frozen settings inputs and update only this migration's upstream patch hashes."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = Path(__file__).resolve().parent
UPSTREAM = ROOT / "third_party/openmausbot-ui"
PATCHED = [
    "src/App.tsx", "src/state/store.tsx", "src/state/config-status.ts",
    "src/components/SettingsModal.tsx", "src/components/SettingsSimplePages.tsx",
    "src/components/SidebarProfileMenu.tsx", "src/components/Sidebar.tsx",
    "src/components/SettingsModal.simple.test.ts", "src/components/SettingsModal.groups.test.ts",
    "src/components/SettingsSimplePages.member.test.ts", "src/components/SidebarProfileMenu.test.ts",
]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


manifest_path = UPSTREAM / "patch-manifest.json"
manifest = json.loads(manifest_path.read_text())
baseline = json.loads((UPSTREAM / "source-manifest.json").read_text())["files"]
for path in PATCHED:
    entry = next((item for item in manifest["modifiedFiles"] if item["path"] == path), None)
    if entry is None:
        entry = {"path": path, "originalSHA256": baseline[path]}
        manifest["modifiedFiles"].append(entry)
    entry["currentSHA256"] = digest(UPSTREAM / path)
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")

handoff = json.loads((EVIDENCE / "handoff.json").read_text())
paths = [path for path in handoff["product_files"] if not path.endswith(" (deleted)")]
paths += ["third_party/openmausbot-ui/" + path for path in PATCHED]
paths += ["apps/desktop-client/scripts/" + path for path in handoff["smoke_files"] + handoff["smoke_consumers_updated"]]
paths += ["apps/desktop-client/test/projection.test.ts",
          "apps/desktop-client/renderer/DravionSettingsPages.test.tsx",
          "apps/desktop-client/renderer/DravionSettings.vitest.config.ts",
          "apps/desktop-client/renderer/settings-navigation.test.ts",
          "apps/desktop-client/renderer/AccountQuotaPage.test.tsx",
          "apps/desktop-client/renderer/local-plugins.test.tsx",
          "apps/desktop-client/renderer/connected-apps.test.tsx"]
inputs = [{"path": path, "sha256": digest(ROOT / path)} for path in sorted(set(paths))]
record = {"root": str(ROOT), "inputs": inputs, "deleted": ["apps/desktop-client/renderer/workspace-pages.ts"],
          "note": "Scope fingerprints preserve concurrent changes in shared files; not a reverse patch."}
assert not (ROOT / record["deleted"][0]).exists()
(EVIDENCE / "frozen-inputs.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({"recordedInputs": len(inputs), "updatedPatchEntries": len(PATCHED)}))
