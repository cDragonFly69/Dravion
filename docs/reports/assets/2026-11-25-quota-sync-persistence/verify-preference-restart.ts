import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../apps/desktop-client/host/server";
import { skillState } from "../../../../apps/desktop-client/test/workspace-skills.fixture";

const key = "dravion.accountQuota.polling", token = randomUUID();
const root = await mkdtemp(join(tmpdir(), "dravion-quota-preference-restart-"));
const output = import.meta.dirname;
let runtime: WorkspaceRuntime | undefined;
let server: Awaited<ReturnType<typeof startHostServer>> | undefined;
const origins: string[] = [], readings: string[] = [];
async function start() {
  runtime = new WorkspaceRuntime({ root, fixture: true, agents: new Map(), initialState: skillState() });
  server = await startHostServer({ runtime, root, renderer: root, token });
  origins.push(server.origin);
}
async function stop() {
  await server?.close(); server = undefined;
  await runtime?.close(); runtime = undefined;
}
async function save(value: string) {
  const response = await fetch(server!.origin + "/api/dravion/command", { method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ method: "ui.set", params: { key, value } }) });
  assert.equal(response.status, 200); await response.json();
}
try {
  await start();
  for (const value of ["true", "false"]) {
    await save(value); await stop(); await start();
    assert.notEqual(origins.at(-1), origins.at(-2), "Restart must use a different browser origin");
    const response = await fetch(server!.origin + "/api/dravion/snapshot", { headers: { Authorization: "Bearer " + token } });
    assert.equal(response.status, 200);
    const snapshot = await response.json(); assert.equal(snapshot.ui[key], value); readings.push(snapshot.ui[key]);
  }
  await writeFile(join(output, "http-restart.json"), JSON.stringify({ passed: true, fixture: true, usedRealModel: false,
    scope: "real workspace SQLite and authenticated HTTP; browser empty-storage restoration covered separately",
    origins, readings }, null, 2) + "\n");
} finally {
  await stop(); await rm(root, { recursive: true, force: true });
  await writeFile(join(output, "http-restart-cleanup.json"), JSON.stringify({ servicesClosed: !server && !runtime, directoryRemoved: !existsSync(root) }, null, 2) + "\n");
}
