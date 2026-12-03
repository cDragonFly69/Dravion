import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { WorkspaceDatabase, WorkspaceEngine } from "@dravion/workspace-core";
import { workspaceProgress } from "../../../../apps/desktop-client/host/workspace-execution-projection.ts";

// Seed a fresh database with cumulative, synthetic native progress. Never open the user's workspace.
const root = mkdtempSync(join(tmpdir(), "dravion-contention-"));
const database = new WorkspaceDatabase({ root, mode: "create", workspaceID: "contention-fixture" });
const engine = new WorkspaceEngine({ database,
  freeze: request => ({ employeeID: request.employeeID, connectionID: "fixture", agentKey: "fixture",
    modelID: "fixture", workspaceDirectory: root, readOnly: true, permissionRevision: "v1",
    sessionScope: request.channelID, configuration: {} }),
  admit: (binding, active) => {
    if (active.some(work => work.binding.workspaceDirectory === binding.workspaceDirectory)) throw Error("directory busy");
  },
});
const post = id => engine.post({ commandID: id, channelID: "dm:" + id, employeeID: id, text: "synthetic", completionPolicy: "turn" });
const sample = "a".repeat(48 * 1024);
const history = [];
const stamp = new Date().toISOString();
const progress = (work, id) => ({ type: "native-progress", progress: { attemptID: work.currentAttemptId,
  steps: [{ id: String(id), date: stamp, kind: "text", text: sample }] } });
try {
  for (let turn = 0; turn < 4; turn++) {
    let work = post("history-" + turn);
    work = engine.claim("execute:" + work.currentAttemptId).work;
    database.atomic(() => {
      for (let index = 0; index < 96; index++) database.appendEvent("execution.progress", work.assignmentID, stamp,
        { attemptID: work.currentAttemptId, payload: progress(work, index) });
    });
    history.push(engine.finish(work.assignmentID, work.currentAttemptId, { state: "ended", text: "done", usage: null }));
  }
  const first = post("member-one"), running = engine.claim("execute:" + first.currentAttemptId).work;
  const queued = post("member-two");
  database.atomic(() => {
    for (let index = 255; index >= 0; index--) database.put("benchmark:large", String(index), { sample });
  });
  const sql = "SELECT id, revision, body FROM records WHERE family = ? ORDER BY rowid";
  const file = join(root, "workspace.sqlite");
  const reader = new DatabaseSync(file, { readOnly: true });
  let queryPlan;
  try { queryPlan = reader.prepare("EXPLAIN QUERY PLAN " + sql).all("benchmark:large").map(row => row.detail); }
  finally { reader.close(); }
  const stats = execFileSync("sqlite3", ["-readonly", "-batch", "-cmd", ".mode off", "-cmd", ".stats on",
    file, sql.replace("?", "'benchmark:large'")], { encoding: "utf8" }).split("\n")
    .filter(line => /Sort Operations|[Tt]emporary data spilled|Bytes sent to write|Bytes written to storage/i.test(line));
  const all = [...history, running];
  for (const work of all) workspaceProgress(engine, work);
  const read = database.aggregateEvents.bind(database);
  let eventsRead = 0, nativeProgressRead = 0;
  database.aggregateEvents = (...args) => {
    const page = read(...args);
    eventsRead += page.length;
    nativeProgressRead += page.filter(event => event.payload?.payload?.type === "native-progress").length;
    return page;
  };
  const milliseconds = [], rounds = 8;
  for (let index = 0; index < rounds; index++) {
    const start = performance.now();
    assert.throws(() => engine.claim("execute:" + queued.currentAttemptId), /directory busy/);
    engine.progress(running.assignmentID, running.currentAttemptId, progress(running, index));
    for (const work of all) {
      const current = workspaceProgress(engine, work);
      assert.equal(current.steps.at(-1).id, work === running ? String(index) : "95");
    }
    milliseconds.push(Number((performance.now() - start).toFixed(2)));
  }
  assert.equal(engine.work(queued.assignmentID).state, "queued");
  if (process.argv.includes("--check")) {
    assert.equal(nativeProgressRead, rounds);
    assert.ok(queryPlan.every(step => !step.includes("TEMP B-TREE")));
  }
  console.log(JSON.stringify({ synthetic: true, command: "node --import tsx docs/reports/assets/2026-11-26-delegation-freeze/progress-contention.mjs",
    historicalNativeProgress: 384, rounds, eventsRead, nativeProgressRead, syntheticTextBytesRead: nativeProgressRead * sample.length,
    queueState: "queued", historicalAndLiveStepsVerified: true, milliseconds, familyRows: 256,
    familyQueryPlan: queryPlan, familyReadSQLiteCLIStats: stats }, null, 2));
} finally {
  database.close();
  rmSync(root, { recursive: true, force: true });
}
