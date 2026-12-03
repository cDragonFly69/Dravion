import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const evidence = dirname(fileURLToPath(import.meta.url));
const root = resolve(evidence, "../../../..");
const sourcePath = join(root, "apps/desktop-client/scripts/smoke-queue-actions.ts");
const original = readFileSync(sourcePath, "utf8");
const hash = value => createHash("sha256").update(value).digest("hex");
assert.equal(hash(original), "00ace617242fe9f0004496a8c38f356e1b45b0d1fb257d6b81c858ee7020e63c");
let source = original;
const changes = [];
function replace(before, after) {
  assert.equal(source.split(before).length, 2, "Expected exactly one fixture replacement: " + before);
  source = source.replace(before, after);
  changes.push({ before, after });
}
replace('from "../host/workspace-runtime"', 'from "../../../../apps/desktop-client/host/workspace-runtime"');
replace('from "../host/server"', 'from "../../../../apps/desktop-client/host/server"');
replace('from "../shared/native-snapshot"', 'from "../../../../apps/desktop-client/shared/native-snapshot"');
replace('from "../../../third_party/openmausbot-ui/src/lib/composer-attachments"', 'from "../../../../third_party/openmausbot-ui/src/lib/composer-attachments"');
replace('resolve(import.meta.dirname, "../../..")', 'resolve(import.meta.dirname, "../../../..")');
replace('let hold = true;', 'let hold = true;\nlet closeWindowOnManualStop = false;\nlet expectedManualAttempt = "";\nlet manualCancelCount = 0;');
replace('    releases.delete(id); finish({ state: "cancelled", text: "已停止", usage: null });',
  '    if (closeWindowOnManualStop) {\n      assert.ok(requests.includes("POST /api/bots/assistant/interrupt"), "必须先收到真实停止请求");\n      assert.equal(id, expectedManualAttempt);\n      manualCancelCount++;\n      fixtureNow = new Date(fixtureNow.getTime() + 60_001);\n      closeWindowOnManualStop = false;\n    }\n    releases.delete(id); finish({ state: "cancelled", text: "已停止", usage: null });');
replace('\n  fixtureNow = new Date(fixtureNow.getTime() + 60_001);', '\n  closeWindowOnManualStop = true;\n  expectedManualAttempt = [...releases.keys()][0]!;\n  const expectedStopWork = calls.find(work => work.currentAttemptId === expectedManualAttempt)!;\n  const callsBeforeManualStop = calls.length;');
replace('  await queued(main, blocked.assignmentIDs[0]!).getByRole("button", { name: /停止|Stop/ }).click();',
  '  const stopResponse = page.waitForResponse(response => response.url().endsWith("/api/bots/assistant/interrupt"));\n  await queued(main, blocked.assignmentIDs[0]!).getByRole("button", { name: /停止|Stop/ }).click();\n  const stopped = await stopResponse;\n  assert.equal(stopped.status(), 200);\n  const stopRequest = stopped.request().postDataJSON();\n  assert.equal(stopRequest.threadId, mainThread);\n  assert.equal(stopRequest.turnId, expectedManualAttempt);\n  assert.equal(stopRequest.queueId, blocked.assignmentIDs[0]);\n  const stopResult = await stopped.json();\n  assert.notEqual(stopResult.outcome, "already-stopped");');
replace('  assert.ok(!(await main.innerText()).includes("正在停止"));',
  '  assert.ok(!(await main.innerText()).includes("正在停止"));\n  assert.equal(closeWindowOnManualStop, false, "停止进程已在关闭时段下完成");\n  assert.equal(manualCancelCount, 1);\n  assert.equal(requests.filter(request => request === "POST /api/bots/assistant/interrupt").length, 1);\n  assert.equal(calls.length, callsBeforeManualStop);\n  assert.equal(runtime.host.engine.work(expectedStopWork.assignmentID).result.execution, "cancelled");\n  assert.equal(runtime.host.engine.work(blocked.assignmentIDs[0]!).state, "queued");\n  assert.equal(runtime.host.engine.work(blocked.assignmentIDs[0]!).callState, "idle");\n  await writeFile(join(output, "manual-stop-proof.json"), JSON.stringify({ stopRequest, stopResult, status: stopped.status(), manualCancelCount, callsBeforeManualStop, callsAfterManualStop: calls.length, nextWorkState: "queued", nextCallState: "idle", currentExecution: "cancelled" }, null, 2));');
const script = join(evidence, "packaged-queue-deterministic.ts");
writeFileSync(script, source);
writeFileSync(join(evidence, "queue-fixture-amendment.json"), JSON.stringify({
  reason: "The original fixture advanced time before a real click; the host 1-second model-window tick could stop the running work first.",
  preserved: "Real button click and HTTP interrupt; current call cancels; next queued work stays behind model-hours gate; all original assertions retained.",
  original: "apps/desktop-client/scripts/smoke-queue-actions.ts", originalSHA256: hash(original),
  supplementalScript: "packaged-queue-deterministic.ts", supplementalSHA256: hash(source),
  candidateAndFrozenInputsModified: false, changes,
}, null, 2) + "\n");
const result = spawnSync(process.execPath, ["--import", "tsx", script], { cwd: root, stdio: "inherit", timeout: 60_000 });
assert.equal(hash(readFileSync(sourcePath)), hash(original), "Original frozen smoke must remain unchanged");
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
