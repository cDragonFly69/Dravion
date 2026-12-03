import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as wait } from "node:timers/promises";
import type { WorkspaceAgent } from "@dravion/runtime-host";
import { NativeRuntime } from "../../../../apps/desktop-client/host/native-runtime";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { WorkspaceNativeAgent } from "../../../../apps/desktop-client/host/workspace-native-agent";
import type { DesktopState } from "../../../../apps/desktop-client/host/workspace-data";

// Only the lead's proposal/summary are scripted. Member admission and the member's
// native fixture execution use the same workspace, capability and scheduling paths as the app.
if (!process.argv[2]) throw new Error("Pass the verified macOS application bundle");
const resources = resolve(process.argv[2], "Contents/Resources/dravion");
const root = await mkdtemp(join(tmpdir(), "dravion-followup-doubao-"));
let runtime: WorkspaceRuntime | undefined;
const system = new NativeRuntime({ mode: "system", root, fixture: true, sidecars: join(resources, "sidecars"),
  executable: join(resources, "Dravion Desktop Host.app/Contents/MacOS/DravionDesktopHost") });
try {
  const state = await system.request<DesktopState>("system.initial");
  const baseRole = state.roles.find(role => role.id === "engineer")!;
  const codex = state.connections.find(connection => connection.kind === "codex-cli")!;
  const connection = { ...codex, id: "fixture-doubao", kind: "doubao-app", name: "豆包样例", appConversationID: "fixture-conversation", transport: "cli" };
  const native = new WorkspaceNativeAgent(system);
  assert.equal(await native.supportsProjectRead(connection, []), true);
  assert.equal(await native.supportsProjectRead(connection, ["Read"]), false);
  const research = { ...baseRole, id: "researcher", name: "豆包调研", connectionID: connection.id, model: "", toolAllowlist: [] };
  // This existing native fixture returns a text plan for a read-only attempt and writes a file for a writable one.
  const proposal = { name: "隔离资料核对", goal: "核对给定文字", tasks: [{ employeeID: research.id, task: "FIXTURE_LONG_TASK：仅返回核对计划。" }] };
  const lead: WorkspaceAgent = {
    supportsTools: () => false, supportsProjectRead: native.supportsProjectRead.bind(native),
    async run(work, session, emit) {
      emit({ type: "started", nativeSessionID: session ?? "fixture-lead" });
      const text = work.binding.details?.projectTeamPhase === "summary" ? "核对已汇总。" : "<dravion-project-team>" + JSON.stringify(proposal) + "</dravion-project-team>";
      return { state: "ended", text, usage: null, nativeSessionID: session ?? "fixture-lead" };
    },
    async cancel() {},
  };
  runtime = new WorkspaceRuntime({ root, system, fixture: true, platform: "darwin",
    initialState: { ...state, roles: [{ ...baseRole, connectionID: codex.id }, research], connections: [codex, connection] },
    agents: new Map([["codex-cli", lead], ["doubao-app", native]]) });
  const path = join(root, "project"); await mkdir(path);
  await runtime.request("project.save", { id: "materials", name: "隔离项目", path, expectedBranch: "", testCommand: "", testTimeoutSeconds: 5 });
  await runtime.request("role.project", { id: baseRole.id, projectID: "materials" });
  await runtime.request("message.send", { channelID: "dm:" + baseRole.id, sendID: "fixture-proposal", text: "请邀请豆包调研核对给定资料。" });
  const deadline = Date.now() + 20_000;
  while (!runtime.snapshot().projectTeam?.runs.some(run => run.state === "completed") && Date.now() < deadline) await wait(50);
  const team = runtime.snapshot().projectTeam?.runs[0];
  const member = runtime.host.engine.works().find(work => work.ownerEmployeeId === research.id);
  assert.equal(team?.state, "completed", JSON.stringify(runtime.snapshot().projectTeam));
  assert.equal(team.callsUsed, 3);
  assert.equal(member?.binding.readOnly, true);
  assert.equal(member.binding.agentKey, "doubao-app");
  assert.equal(member.result.execution, "ended");
  assert.deepEqual(await readdir(path), []);
  console.log(JSON.stringify({ fixture: true, realModelCalls: 0, readOnly: true, exactAllowlist: false,
    member: member.binding.agentKey, memberExecution: member.result.execution, projectFilesWritten: 0, calls: team.callsUsed, team: team.state }));
} finally {
  try { if (runtime) await runtime.close(); else await system.close(); }
  finally { await rm(root, { recursive: true, force: true }); }
}
