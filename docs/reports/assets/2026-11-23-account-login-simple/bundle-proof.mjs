// Reuses the prior signed-bundle proof; validates this task's package and can expose its renderer to the existing smoke.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractAll, extractFile, listPackage } from "@electron/asar";

const output = dirname(fileURLToPath(import.meta.url));
const repository = resolve(output, "../../../..");
const app = resolve(process.argv[2] ?? "/Applications/Dravion.app");
const label = process.argv[3] ?? "installed-proof";
assert.match(label, /^[a-z0-9-]+$/);
const receipts = process.env.DRAVION_PROOF_RECEIPTS ?? "package-final";
assert.match(receipts, /^[a-z0-9-]+$/);
const expected = JSON.parse(readFileSync(join(output, receipts, "build.json"), "utf8"));
const sources = JSON.parse(readFileSync(join(output, receipts, "source-after-build.json"), "utf8"));
const archive = join(app, "Contents/Resources/app.asar");
const digest = value => createHash("sha256").update(value).digest("hex");
const hash = file => digest(readFileSync(file));
assert.equal(hash(archive), expected.appArchiveSHA256);
assert.equal(hash(join(app, "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost")), expected.nativeHostSHA256);
const reviewed = JSON.parse(readFileSync(join(output, "post-build-verification-changes.json"), "utf8"));
assert.equal(reviewed.builtInputSHA256, expected.sourceInputSHA256);
assert.equal(sources.combined, expected.sourceInputSHA256);
assert.deepEqual(Object.keys(reviewed.files).sort(), ["scripts/desktop-state-audit.py", "scripts/desktop-state-audit.test.py"]);
const changes = Object.fromEntries(Object.entries(sources.files).flatMap(([file, builtSHA256]) => {
  const currentSHA256 = hash(join(repository, file));
  return currentSHA256 === builtSHA256 ? [] : [[file, { builtSHA256, currentSHA256 }]];
}));
assert.deepEqual(changes, reviewed.files);
const manifest = JSON.parse(readFileSync(join(repository, "apps/desktop-client/package.json"), "utf8"));
assert.deepEqual(manifest.build.files, ["dist/**/*", "package.json", "LICENSES/**/*"]);
const archivedFiles = listPackage(archive);
assert.ok(!archivedFiles.some(name => /\/desktop-state-audit(?:\.test)?\.py$/.test(name)));
const files = archivedFiles.filter(name => name.startsWith("/dist/renderer/"))
  .filter(name => statSync(join(repository, "apps/desktop-client", name.slice(1))).isFile());
let rendererFilesVerified = 0;
for (const file of files) {
  const contents = extractFile(archive, file.slice(1));
  assert.equal(digest(contents), hash(join(repository, "apps/desktop-client", file.slice(1))));
  rendererFilesVerified++;
}
const decode = text => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
const ui = decode(files.filter(name => /\/App-[^/]+\.js$/.test(name)).map(name => extractFile(archive, name.slice(1)).toString("utf8")).join("\n"));
const host = decode(extractFile(archive, "dist/electron/main.cjs").toString("utf8"));
const features = {
  compactAccountCards: ui.includes("dv-subscription-account"),
  checkLoginButton: ui.includes("检查登录状态"),
  otherConnectionsCollapsed: ui.includes("其他模型连接"),
  legacyAccountFormRemoved: !ui.includes("套餐（手填）") && !ui.includes("本地登录端点") && !ui.includes("编辑账号档案"),
  codexOfficialUsage: host.includes("codexAccountUsageSchema") && host.includes("usage: observed.usage"),
};
assert.ok(Object.values(features).every(Boolean));
execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "pipe" });
const build = execFileSync("/usr/libexec/PlistBuddy", ["-c", "Print :CFBundleVersion", join(app, "Contents/Info.plist")], { encoding: "utf8" }).trim();
assert.equal(build, expected.build);
const record = { result: "passed", app, build, appArchiveSHA256: hash(archive), strictSignatureVerified: true,
  sourceInputsMatchExceptReviewedVerificationScripts: true, reviewedPostBuildChanges: changes,
  verificationScriptsExcludedFromArchive: true, rendererFilesVerified, features };
writeFileSync(join(output, label + ".json"), JSON.stringify(record, null, 2) + "\n");
console.log(JSON.stringify(record));
if (process.argv.includes("--extract-renderer")) {
  const extracted = resolve(repository, ".build/account-login-simple-20261123/archive-" + record.appArchiveSHA256.slice(0, 12));
  extractAll(archive, extracted);
  console.log("PACKAGED_RENDERER=" + join(extracted, "dist/renderer"));
}
