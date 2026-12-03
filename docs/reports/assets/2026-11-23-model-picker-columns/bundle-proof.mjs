import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractFile, listPackage } from "@electron/asar";

const evidence = dirname(fileURLToPath(import.meta.url));
const repository = resolve(evidence, "../../../..");
assert.ok(process.argv[2] && process.argv[3], "Pass the app bundle and verified build receipt directory");
const app = resolve(process.argv[2]);
const receipts = resolve(process.argv[3]);
const label = process.argv[4] ?? "candidate-proof";
assert.match(label, /^[a-z0-9-]+$/);
const readJSON = path => JSON.parse(readFileSync(path, "utf8"));
const hash = path => createHash("sha256").update(readFileSync(path)).digest("hex");
const build = readJSON(join(receipts, "build.json"));
const sources = readJSON(join(receipts, "source-after-build.json"));
const reviewed = readJSON(join(evidence, "source-review.json"));
const archive = join(app, "Contents/Resources/app.asar");
assert.equal(hash(archive), build.appArchiveSHA256);
assert.equal(build.sourceInputsStableDuringBuild, true);
assert.equal(sources.combined, build.sourceInputSHA256);
for (const [path, digest] of Object.entries(reviewed.productionFiles)) {
  assert.equal(sources.files[path], digest, "Build differs from reviewed source: " + path);
  assert.equal(hash(join(repository, path)), digest, "Source changed after review: " + path);
}
const files = listPackage(archive);
const readAssets = extension => files.filter(path => path.startsWith("/dist/renderer/assets/") && path.endsWith(extension))
  .map(path => extractFile(archive, path.slice(1)).toString("utf8")).join("\n");
const ui = readAssets(".js");
const css = readAssets(".css");
const features = {
  verticalClientRail: ui.includes("dv-source-client-mark"),
  searchAndRefresh: ui.includes("dv-source-search-row"),
  separateThinkingColumn: ui.includes("dv-source-effort-heading"),
  modelSelectionCheck: ui.includes("dv-source-model-check"),
  compactGrid: /grid-template-columns:48px minmax\(0,\s*1fr\) 142px/.test(css),
  compactNarrowGrid: /grid-template-columns:40px minmax\(0,\s*1fr\) 108px/.test(css),
};
assert.ok(Object.values(features).every(Boolean), JSON.stringify(features));
const plist = join(app, "Contents/Info.plist");
const bundleVersion = execFileSync("/usr/libexec/PlistBuddy", ["-c", "Print :CFBundleVersion", plist], { encoding: "utf8" }).trim();
assert.equal(bundleVersion, build.build);
execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "pipe" });
const result = { result: "passed", app, receipts, build: bundleVersion, appArchiveSHA256: hash(archive),
  strictSignatureVerified: true, reviewedProductionFileCount: Object.keys(reviewed.productionFiles).length,
  authorizedIncrement: reviewed.authorizedIncrement, features };
writeFileSync(join(evidence, label + ".json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
