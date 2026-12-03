import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as asar from "@electron/asar";

// This evidence recipe amends one CSS token in the verified installed package.
// It deliberately does not build the concurrently edited application sources.
const root = process.cwd();
const base = "/Applications/Dravion.app";
const evidence = resolve(process.argv[2]);
const output = resolve(process.argv[3]);
const beforeSource = resolve(process.argv[4]);
assert.ok(!existsSync(output), "Candidate must be new");
await mkdir(evidence, { recursive: true });
const sourcePath = "apps/desktop-client/renderer/composer.css";
const source = await readFile(join(root, sourcePath), "utf8");
const prior = await readFile(beforeSource, "utf8");
const oldValue = "light-dark(#a85610, #ffa85c)";
const newValue = "light-dark(#b84b0a, #ff8a34)";
assert.equal(prior.split(oldValue).length, 2);
assert.equal(source, prior.replace(oldValue, newValue), "Source change must be exactly the requested color token");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const archiveRelative = "Contents/Resources/app.asar";
const nativeRelative = "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost";
const baseArchive = join(base, archiveRelative);
const baseArchiveSHA256 = sha(await readFile(baseArchive));
const baseNativeSHA256 = sha(await readFile(join(base, nativeRelative)));
const expectedBase = JSON.parse(await readFile(join(root, "docs/reports/assets/2026-11-20-composer-permission-orange/style-package/build.json"), "utf8"));
assert.equal(baseArchiveSHA256, expectedBase.appArchiveSHA256);
assert.equal(baseNativeSHA256, expectedBase.nativeHostSHA256);
execFileSync("codesign", ["--verify", "--deep", "--strict", base], { stdio: "pipe" });
const inputs = [sourcePath, "apps/desktop-client/scripts/smoke-appearance.mjs", "apps/desktop-client/scripts/macos-sign.mjs",
  "apps/desktop-client/scripts/macos-bundle.py", "platforms/desktop/Scripts/bundle.py",
  "docs/reports/assets/2026-11-20-composer-permission-orange/revision-2/package-style-only.mjs",
  "docs/reports/assets/2026-11-20-composer-permission-orange/revision-2/before-composer.css"];
const files = Object.fromEntries(await Promise.all(inputs.map(async name => [name, sha(await readFile(join(root, name)))])));
const combined = sha(JSON.stringify(files));
await writeFile(join(evidence, "source-inputs.json"), JSON.stringify({ files, combined,
  scope: "Selected CSS amendment and verification/signing inputs; other workspace sources are not built" }, null, 2) + "\n");
const entries = asar.listPackage(baseArchive).map(name => name.replace(/^\//, ""));
const packedFiles = entries.filter(name => !asar.statFile(baseArchive, name).files);
assert.ok(packedFiles.every(name => !asar.statFile(baseArchive, name).unpacked));
const cssFiles = packedFiles.filter(name => /^dist\/renderer\/assets\/App-.*\.css$/.test(name));
assert.equal(cssFiles.length, 1);
const cssPath = cssFiles[0];
const previousCss = asar.extractFile(baseArchive, cssPath).toString("utf8");
const oldToken = "--dv-full-access-color: " + oldValue;
const newToken = "--dv-full-access-color: " + newValue;
assert.equal(previousCss.split(oldToken).length, 2);
const updatedCss = previousCss.replace(oldToken, newToken);
const temp = await mkdtemp(join(tmpdir(), "dravion-style-package-"));
const started = Date.now();
try {
  await mkdir(dirname(output), { recursive: true });
  execFileSync("ditto", [base, output], { stdio: "pipe" });
  assert.equal(sha(await readFile(join(output, archiveRelative))), baseArchiveSHA256);
  asar.extractAll(baseArchive, temp);
  await writeFile(join(temp, cssPath), updatedCss);
  const candidateArchive = join(output, archiveRelative);
  await asar.createPackage(temp, candidateArchive);
  const candidateFiles = asar.listPackage(candidateArchive).map(name => name.replace(/^\//, ""))
    .filter(name => !asar.statFile(candidateArchive, name).files);
  assert.deepEqual(candidateFiles.slice().sort(), packedFiles.slice().sort());
  const archiveChanges = packedFiles.filter(name => !asar.extractFile(baseArchive, name).equals(asar.extractFile(candidateArchive, name)));
  assert.deepEqual(archiveChanges, [cssPath]);
  const archiveHeaderSHA256 = sha(asar.getRawHeader(candidateArchive).headerString);
  const revision = new Date().toISOString();
  const python = "import json,plistlib,sys\nfrom pathlib import Path\np=Path(sys.argv[1]); v=plistlib.loads(p.read_bytes())\nv['ElectronAsarIntegrity']['Resources/app.asar']['hash']=sys.argv[2]\nv['DravionStyleRevision']=sys.argv[3]\np.write_bytes(plistlib.dumps(v))\nprint(json.dumps({k:v[k] for k in ('CFBundleVersion','CFBundleShortVersionString','CFBundleIdentifier')}))";
  const identity = JSON.parse(execFileSync("python3", ["-c", python, join(output, "Contents/Info.plist"), archiveHeaderSHA256, revision], { encoding: "utf8" }));
  const { sign } = await import(pathToFileURL(join(root, "apps/desktop-client/scripts/macos-sign.mjs")));
  await sign({ app: output, platform: "darwin", type: "development" });
  execFileSync("codesign", ["--verify", "--deep", "--strict", output], { stdio: "pipe" });
  assert.equal(sha(await readFile(join(output, nativeRelative))), baseNativeSHA256);
  assert.equal(sha(await readFile(baseArchive)), baseArchiveSHA256, "Installed base changed while packaging");
  for (const [name, hash] of Object.entries(files)) assert.equal(sha(await readFile(join(root, name))), hash, name);
  const record = {
    version: identity.CFBundleShortVersionString, build: identity.CFBundleVersion, bundleID: identity.CFBundleIdentifier,
    buildKind: "verified-installed-package-css-amendment", styleRevision: revision,
    previousInstalledBuild: expectedBase.build, baseAppArchiveSHA256: baseArchiveSHA256,
    appArchiveSHA256: sha(await readFile(candidateArchive)), nativeHostSHA256: baseNativeSHA256,
    baseStrictSignatureVerified: true, strictSignatureVerified: true, archiveFilesCompared: packedFiles.length,
    archiveChanges, cssTokenChange: { before: oldToken, after: newToken },
    sourceInputsStableDuringBuild: true, sourceInputCount: inputs.length, sourceInputSHA256: combined,
    sourceInputScope: "Only the CSS token and listed signing/verification inputs; concurrent source changes excluded",
    preservedBaseBuildNumber: true, nativeExecutableByteIdentical: true,
    package: { command: process.argv, exitCode: 0, seconds: (Date.now() - started) / 1000 }
  };
  await writeFile(join(evidence, "build.json"), JSON.stringify(record, null, 2) + "\n");
  console.log(JSON.stringify(record));
} finally {
  await rm(temp, { recursive: true, force: true });
}
