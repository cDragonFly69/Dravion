// Reuses the signed bundle and source-fingerprint verification from the account delivery.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractAll, extractFile, listPackage } from "@electron/asar";

const evidence = resolve(process.env.DRAVION_NAV_EVIDENCE ?? dirname(fileURLToPath(import.meta.url)));
const repository = resolve(evidence, "../../../..");
const app = resolve(process.argv[2] ?? "/Applications/Dravion.app");
assert.ok(process.argv[3], "Pass the verified build receipt directory");
const receipts = resolve(process.argv[3]);
const label = process.argv[4] ?? "installed-proof";
assert.match(label, /^[a-z0-9-]+$/);
const readJSON = path => JSON.parse(readFileSync(path, "utf8"));
const digest = value => createHash("sha256").update(value).digest("hex");
const hash = path => digest(readFileSync(path));
const expected = readJSON(join(receipts, "build.json"));
const sources = readJSON(join(receipts, "source-after-build.json"));
const task = readJSON(join(evidence, "source-review.json"));
const archive = join(app, "Contents/Resources/app.asar");
assert.equal(hash(archive), expected.appArchiveSHA256);
assert.equal(hash(join(app, "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost")), expected.nativeHostSHA256);
assert.equal(expected.sourceInputsStableDuringBuild, true);
assert.equal(sources.combined, expected.sourceInputSHA256);
for (const [name, reviewed] of Object.entries(task.productionFiles)) {
  assert.equal(sources.files[name], reviewed, "Reviewed feature source absent from build: " + name);
  assert.equal(hash(join(repository, name)), reviewed, "Feature source changed after review: " + name);
}
const decode = text => text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
const files = listPackage(archive);
const ui = decode(files.filter(name => /^\/dist\/renderer\/assets\/App-[^/]+\.js$/.test(name))
  .map(name => extractFile(archive, name.slice(1)).toString("utf8")).join("\n"));
const host = decode(extractFile(archive, "dist/electron/main.cjs").toString("utf8"));
const features = {
  navigation: ui.includes("dv-message-navigation"),
  preview: ui.includes("消息预览"),
  bookmarkFilter: ui.includes("只看书签"),
  savedBookmarks: ui.includes("bookmarkMessageIds") && host.includes("bookmarkMessageIds"),
  historyCursorGuard: ui.includes("消息历史分页游标重复"),
  hostOwnershipCheck: host.includes("书签消息不存在于当前会话"),
};
assert.ok(Object.values(features).every(Boolean), JSON.stringify(features));
const plist = join(app, "Contents/Info.plist");
const info = key => execFileSync("/usr/libexec/PlistBuddy", ["-c", "Print :" + key, plist], { encoding: "utf8" }).trim();
assert.equal(info("CFBundleVersion"), expected.build);
const iconName = info("CFBundleIconFile");
const icon = join(app, "Contents/Resources", iconName.endsWith(".icns") ? iconName : iconName + ".icns");
assert.equal(hash(icon), hash(join(repository, "platforms/desktop/Assets/AppIcon.icns")));
execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "pipe" });
const record = { result: "passed", app, receipts, build: expected.build,
  appArchiveSHA256: hash(archive), iconSHA256: hash(icon), strictSignatureVerified: true,
  reviewedProductionFileCount: Object.keys(task.productionFiles).length, features };
if (process.argv.includes("--extract-renderer")) {
  const extracted = resolve(repository, ".build/chat-message-navigation-20261123/archive-" + record.appArchiveSHA256.slice(0, 12));
  extractAll(archive, extracted);
  record.extractedRenderer = join(extracted, "dist/renderer");
}
writeFileSync(join(evidence, label + ".json"), JSON.stringify(record, null, 2) + "\n");
console.log(JSON.stringify(record));
