import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { extractFile, listPackage, statFile } from "@electron/asar";

const evidence = dirname(fileURLToPath(import.meta.url));
const repository = resolve(evidence, "../../../..");
const [appArgument, rendererArgument] = process.argv.slice(2);
assert.ok(appArgument && rendererArgument, "Pass candidate app and a new extracted renderer directory");
const app = resolve(appArgument), renderer = resolve(rendererArgument);
assert.ok(!existsSync(renderer), "Do not overwrite an existing extraction");
const read = path => JSON.parse(readFileSync(path, "utf8"));
const digest = data => createHash("sha256").update(data).digest("hex");
const hash = path => digest(readFileSync(path));
const build = read(join(evidence, "package/build.json"));
const before = read(join(evidence, "package/source-before-build.json"));
const after = read(join(evidence, "package/source-after-build.json"));
assert.deepEqual(after.files, before.files);
assert.equal(after.combined, build.sourceInputSHA256);
const reviews = {
  proxy: read(join(evidence, "source-review.json")).files,
  queue: read(join(evidence, "../2026-11-23-queue-actions/source-final.json")).files,
  quota: read(join(evidence, "../2026-11-23-provider-quota-approved/frozen-inputs.json")),
};
const documentationRegistries = new Set([
  "third_party/openmausbot-ui/DRAVION-PATCHES.md",
  "third_party/openmausbot-ui/patch-manifest.json",
]);
for (const files of Object.values(reviews)) for (const [path, entry] of Object.entries(files)) {
  const expected = typeof entry === "string" ? entry : entry.sha256;
  if (!documentationRegistries.has(path))
    assert.equal(after.files[path], expected, "Built source differs from reviewed baseline: " + path);
  assert.equal(hash(join(repository, path)), expected, "Source changed after review: " + path);
}
const archive = join(app, "Contents/Resources/app.asar");
assert.equal(hash(archive), build.appArchiveSHA256);
assert.equal(hash(join(app, "Contents/Resources/dravion/Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost")), build.nativeHostSHA256);
execFileSync("codesign", ["--verify", "--deep", "--strict", app], { stdio: "pipe" });
const files = {};
for (const name of listPackage(archive).filter(path => path.startsWith("/dist/renderer/"))) {
  if (statFile(archive, name.slice(1)).files) continue;
  const relative = name.slice("/dist/renderer/".length);
  assert.ok(relative && !relative.split("/").includes(".."));
  const bytes = extractFile(archive, name.slice(1)), target = join(renderer, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  files[relative] = digest(bytes);
  assert.equal(hash(target), files[relative]);
}
assert.ok(Object.keys(files).length > 0);
const result = { result: "passed", build: build.build, archive, appArchiveSHA256: build.appArchiveSHA256,
  nativeHostSHA256: build.nativeHostSHA256, strictSignatureVerified: true, sourceInputsStable: true,
  sourceInputCount: Object.keys(after.files).length,
  documentationRegistriesCheckedAgainstCurrentOnly: [...documentationRegistries],
  reviewedCounts: Object.fromEntries(Object.entries(reviews).map(([key, value]) => [key, Object.keys(value).length])),
  renderer, rendererExactMatch: true, rendererFileCount: Object.keys(files).length, files };
writeFileSync(join(evidence, "candidate-proof.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ ...result, files: undefined }));
