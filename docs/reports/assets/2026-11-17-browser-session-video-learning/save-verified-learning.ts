/** Import an already verified model result through the existing native single writer.
 * Run only after Dravion has exited and its active/unconfirmed work count is zero.
 * This does not replace the real browser/model learning acceptance check.
 */
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { NativeRuntime } from "../../../../apps/desktop-client/host/native-runtime";

const { values } = parseArgs({ options: {
  host: { type: "string" }, data: { type: "string" }, sidecars: { type: "string" },
  result: { type: "string" }, body: { type: "string" }, record: { type: "string" },
  "browser-state": { type: "string" },
} });
for (const key of ["host", "data", "sidecars", "result", "body", "record", "browser-state"] as const) {
  assert.ok(values[key], `Missing --${key}`);
}
assert.ok(["enabled", "disabled", "uninstalled"].includes(values["browser-state"]!));
const learning = JSON.parse(await readFile(values.result!, "utf8"));
assert.equal(learning.result, "passed");
assert.equal(learning.usedRealModel, true);
assert.equal(learning.card.id, learning.receipt.cardID);
assert.match(learning.receipt.sha256, /^[a-f0-9]{64}$/);
const body = (await readFile(values.body!, "utf8")).trim();
assert.ok(body.includes(learning.source), "Reviewed card must retain its verified source.");
assert.ok(body.startsWith("# " + learning.card.title + "\n"));
const runtime = new NativeRuntime({ executable: values.host!, root: values.data!, sidecars: values.sidecars! });
try {
  await runtime.ready;
  const before: any = await runtime.request("snapshot");
  assert.equal(before.running.length, 0, "Stop active work before importing.");
  const catalog: any[] = await runtime.request("plugins.catalog");
  const browser = catalog.find(row => row.package.id === "browser");
  assert.ok(browser);
  const intent = values["browser-state"]!;
  assert.equal(browser.state === "uninstalled", intent === "uninstalled", "Plugin installation changed since preflight.");
  if (intent !== "uninstalled") {
    await runtime.request("plugins.install", { id: "browser" });
    await runtime.request("plugins.enabled", { id: "browser", enabled: intent === "enabled" });
  }
  const updated: any[] = await runtime.request("plugins.catalog");
  const current = updated.find(row => row.package.id === "browser");
  assert.equal(current.state, intent);
  if (intent !== "uninstalled") assert.ok(current.package.tools.includes("learning_submit"));
  const remembered: any = await runtime.request("knowledge.remember", { text: body });
  const read: any = await runtime.request("knowledge.read", { id: remembered.id });
  assert.equal(read.card.title, learning.card.title);
  assert.equal(read.card.body, body);
  assert.equal(read.card.id, read.receipt.cardID);
  assert.match(read.receipt.sha256, /^[a-f0-9]{64}$/);
  const after: any = await runtime.request("snapshot");
  assert.deepEqual(after.messages, before.messages, "Import must not modify user conversations.");
  const record = {
    result: "passed", mode: "import-reviewed-real-model-result", source: learning.source,
    originalModel: learning.selectedModel, originalModelReceipt: learning.receipt,
    importedBodySHA256: createHash("sha256").update(body).digest("hex"),
    title: read.card.title, receipt: read.receipt, userChatsModified: false,
    browser: { previousState: browser.state, intendedState: intent, state: current.state,
      version: current.package.version, fingerprint: current.fingerprint },
    writtenThrough: "knowledge.remember", readBackThrough: "knowledge.read",
  };
  await writeFile(values.record!, JSON.stringify(record, null, 2) + "\n", { mode: 0o600 });
  console.log(JSON.stringify(record));
} finally {
  await runtime.close();
}
