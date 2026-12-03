import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractAll, extractFile, listPackage } from "@electron/asar";

const output = dirname(fileURLToPath(import.meta.url));
const repository = resolve(output, "../../../..");
const app = resolve(process.argv[2] ?? "/Applications/Dravion.app");
const label = process.argv[3] ?? "installed-proof";
assert.match(label, /^[a-z0-9-]+$/);
const archive = join(app, "Contents/Resources/app.asar");
const hash = file => createHash("sha256").update(readFileSync(file)).digest("hex");
// esbuild's default output uses Unicode escapes; raw UTF-8 searches miss compiled diagnostics.
const decode = text => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
const host = decode(extractFile(archive, "dist/electron/main.cjs").toString("utf8"));
const files = listPackage(archive).filter(name => /^\/dist\/renderer\/assets\/App-[^/]+\.js$/.test(name));
const ui = decode(files.map(name => extractFile(archive, name.slice(1)).toString("utf8")).join("\n"));
const changes = JSON.parse(readFileSync(join(output, "source-changes.json"), "utf8"));
const features = {
  machineLoginSync: host.includes("syncMachineLogin"),
  backgroundLoginSync: host.includes("refreshClaudeLogin"),
  repeatedModelErrorSuppressed: host.includes('matchesFinal && step.kind === "error"'),
  stateMatching: host.includes("function claudeLoginCode("),
  matchingFailure: host.includes("授权码与本次登录不匹配"),
  finalStatusCheck: host.includes("所选账号目录仍未报告登录"),
  staticSubmissionReceipt: ui.includes("授权码已提交。"),
  noStaleProgressReceipt: !ui.includes("已提交授权码，正在由官方 CLI 核对登录。"),
  taskSourcesUnchanged: Object.entries(changes).every(([name, record]) => hash(join(repository, name)) === record.afterSHA256),
};
const build = execFileSync("/usr/libexec/PlistBuddy", ["-c", "Print :CFBundleVersion", join(app, "Contents/Info.plist")], { encoding: "utf8" }).trim();
execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "pipe" });
const record = { app, build, appArchiveSHA256: hash(archive), strictSignatureVerified: true, features, rendererFiles: files };
writeFileSync(join(output, label + ".json"), JSON.stringify(record, null, 2) + "\n");
console.log(JSON.stringify(record));
assert.ok(Object.values(features).every(Boolean), "The bundle must contain the final verified authorization implementation");
if (process.argv.includes("--extract-renderer")) {
  const directory = resolve(repository, ".build/claude-model-source-20261123", "archive-" + record.appArchiveSHA256.slice(0, 12));
  extractAll(archive, directory);
  console.log("PACKAGED_RENDERER=" + join(directory, "dist/renderer"));
}
