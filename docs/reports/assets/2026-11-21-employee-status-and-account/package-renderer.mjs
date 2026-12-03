import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as asar from "@electron/asar";

// Adapted from the repository's 2026-11-20 verified style-package recipe.
// Inputs are a frozen, tested Vite output and the installed application baseline.
const root = process.cwd(), base = "/Applications/Dravion.app";
const evidence = resolve(process.argv[2]), output = resolve(process.argv[3]), renderer = resolve(process.argv[4]);
assert.ok(!existsSync(output), "Candidate must be new");
await mkdir(evidence, { recursive: true });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const archiveRelative = "Contents/Resources/app.asar";
const nativeRelative = "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost";
const baseArchive = join(base, archiveRelative), baseArchiveSHA256 = sha(await readFile(baseArchive));
const baseNativeSHA256 = sha(await readFile(join(base, nativeRelative)));
const expectedBase = JSON.parse(await readFile(join(root, "docs/reports/assets/2026-11-21-workspace-backdrop-dismiss/package/build.json"), "utf8"));
assert.equal(baseArchiveSHA256, expectedBase.appArchiveSHA256);
assert.equal(baseNativeSHA256, expectedBase.nativeHostSHA256);
execFileSync("codesign", ["--verify", "--deep", "--strict", base], { stdio: "pipe" });
const rendererRecord = JSON.parse(await readFile(join(dirname(evidence), "renderer-artifacts.json"), "utf8"));
const inputs = ["apps/desktop-client/renderer/EmployeeActivity.tsx", "apps/desktop-client/renderer/employee-workbench.css",
  "apps/desktop-client/scripts/smoke-sidebar-account.mjs", "apps/desktop-client/scripts/smoke-window-lifecycle.mjs",
  "apps/desktop-client/scripts/smoke-appearance.mjs", "apps/desktop-client/scripts/macos-sign.mjs",
  "apps/desktop-client/scripts/macos-bundle.py", "platforms/desktop/Scripts/bundle.py",
  "docs/reports/assets/2026-11-21-employee-status-and-account/package-renderer.mjs"];
const files = Object.fromEntries(await Promise.all(inputs.map(async name => [name, sha(await readFile(join(root, name)))])));
for (const [name, expected] of Object.entries(rendererRecord.files)) {
  const path = join(renderer, name), actual = sha(await readFile(path));
  assert.equal(actual, expected, name);
  assert.ok(path.startsWith(root + "/"));
  files[path.slice(root.length + 1)] = actual;
}
const combined = sha(JSON.stringify(files));
await writeFile(join(evidence, "source-inputs.json"), JSON.stringify({ files, combined,
  scope: "Tested compiled renderer, two status source files, signing and verification inputs; not a full workspace source build" }, null, 2) + "\n");
const packedFiles = archive => asar.listPackage(archive).map(name => name.replace(/^\//, ""))
  .filter(name => !asar.statFile(archive, name).files);
const before = packedFiles(baseArchive);
assert.ok(before.every(name => !asar.statFile(baseArchive, name).unpacked));
const temp = await mkdtemp(join(tmpdir(), "dravion-renderer-package-")), started = Date.now();
try {
  await mkdir(dirname(output), { recursive: true });
  execFileSync("ditto", [base, output], { stdio: "pipe" });
  asar.extractAll(baseArchive, temp);
  await rm(join(temp, "dist/renderer"), { recursive: true });
  await cp(renderer, join(temp, "dist/renderer"), { recursive: true });
  const candidateArchive = join(output, archiveRelative);
  await asar.createPackage(temp, candidateArchive);
  const after = packedFiles(candidateArchive), all = [...new Set([...before, ...after])];
  const changes = all.filter(name => !before.includes(name) || !after.includes(name)
    || !asar.extractFile(baseArchive, name).equals(asar.extractFile(candidateArchive, name)));
  assert.ok(changes.length > 0 && changes.every(name => name.startsWith("dist/renderer/")));
  for (const [name, expected] of Object.entries(rendererRecord.files)) assert.equal(sha(asar.extractFile(candidateArchive, "dist/renderer/" + name)), expected);
  const revision = new Date().toISOString();
  const python = "import json,plistlib,sys\nfrom pathlib import Path\np=Path(sys.argv[1]); v=plistlib.loads(p.read_bytes())\nv['ElectronAsarIntegrity']['Resources/app.asar']['hash']=sys.argv[2]\nv['DravionRendererRevision']=sys.argv[3]\np.write_bytes(plistlib.dumps(v))\nprint(json.dumps({k:v[k] for k in ('CFBundleVersion','CFBundleShortVersionString','CFBundleIdentifier')}))";
  const identity = JSON.parse(execFileSync("python3", ["-c", python, join(output, "Contents/Info.plist"), sha(asar.getRawHeader(candidateArchive).headerString), revision], { encoding: "utf8" }));
  const { sign } = await import(pathToFileURL(join(root, "apps/desktop-client/scripts/macos-sign.mjs")));
  await sign({ app: output, platform: "darwin", type: "development" });
  execFileSync("codesign", ["--verify", "--deep", "--strict", output], { stdio: "pipe" });
  assert.equal(sha(await readFile(join(output, nativeRelative))), baseNativeSHA256);
  assert.equal(sha(await readFile(baseArchive)), baseArchiveSHA256, "Installed base changed while packaging");
  for (const [name, hash] of Object.entries(files)) assert.equal(sha(await readFile(join(root, name))), hash, name);
  const record = { version: identity.CFBundleShortVersionString, build: identity.CFBundleVersion, bundleID: identity.CFBundleIdentifier,
    buildKind: "verified-installed-package-renderer-update", rendererRevision: revision,
    previousInstalledBuild: expectedBase.build, baseAppArchiveSHA256: baseArchiveSHA256,
    appArchiveSHA256: sha(await readFile(candidateArchive)), nativeHostSHA256: baseNativeSHA256,
    baseStrictSignatureVerified: true, strictSignatureVerified: true, archiveFilesCompared: all.length, archiveChanges: changes,
    sourceInputsStableDuringBuild: true, sourceInputCount: Object.keys(files).length, sourceInputSHA256: combined,
    sourceInputScope: "Frozen renderer artifacts and selected source/signing/verification inputs; concurrent workspace edits excluded",
    preservedBaseBuildNumber: true, nativeExecutableByteIdentical: true,
    package: { command: process.argv, exitCode: 0, seconds: (Date.now() - started) / 1000 } };
  await writeFile(join(evidence, "build.json"), JSON.stringify(record, null, 2) + "\n");
  console.log(JSON.stringify(record));
} finally {
  await rm(temp, { recursive: true, force: true });
}
