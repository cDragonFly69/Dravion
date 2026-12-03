import { spawn } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { modelPolicyPermits } from "../../../../apps/desktop-client/host/workspace-admission.ts";

const database = new DatabaseSync(join(homedir(), "Library/Application Support/RelayNative/workspace.sqlite"), { readOnly: true });
const stored = database.prepare("SELECT body FROM records WHERE family = ? AND id = ?").get("desktop:state", "current");
if (!stored) throw new Error("Desktop state is unavailable");
const state = JSON.parse(String(stored.body));
const active = database.prepare("SELECT body FROM records WHERE family = ?").all("work:assignment")
  .map(row => JSON.parse(String(row.body))).filter(work => work.state !== "settled" || work.callState !== "idle");
database.close();
if (active.length) throw new Error("The desktop has active or unconfirmed work; live verification was not started");
const connections = new Map(state.connections.map(connection => [connection.id, connection]));
const role = state.roles.find(role => {
  const connection = connections.get(role.connectionID);
  return role.enabled && !role.paused && typeof role.model === "string" && role.model.trim().length > 0
    && connection?.kind === "codex-cli" && !connection.codexAccountID
    && !connection.baseURL && !connection.keyEnvironment && !connection.hasSecret && !role.ccSwitchProviderID
    && state.modelPolicies.filter(policy => policy.connectionID === role.connectionID)
      .every(policy => modelPolicyPermits(policy, new Date()));
});
if (!role) throw new Error("No enabled official Codex employee is available in its configured model window");
const connection = connections.get(role.connectionID);
const directory = await mkdtemp(join(tmpdir(), "dravion-codex-subagents-"));
const evidence = new URL("./live-codex-subagents-result.json", import.meta.url);
const env = { ...process.env };
for (const key of Object.keys(env)) if (/^(?:CODEX_|OPENAI_|CHATGPT_)/.test(key) && key !== "CODEX_HOME") delete env[key];
for (const key of ["CLAUDECODE", "ELECTRON_RUN_AS_NODE", "NODE_OPTIONS"]) delete env[key];
const disabled = ["apps", "plugins", "remote_plugin", "hooks", "memories", "goals", "skill_mcp_dependency_install", "shell_tool", "unified_exec", "view_image", "code_mode", "code_mode_host", "browser_use", "browser_use_external", "computer_use", "in_app_browser", "in_app_local_automation", "image_generation"];
const settings = { "agents.enabled": true, "agents.max_threads": 2, "features.multi_agent": true, approval_policy: "never", web_search: "disabled",
  project_doc_max_bytes: 0, "features.skip_host_skill_discovery": true, "skills.include_instructions": false, "cloud.skills.enabled": false,
  "shell_environment_policy.inherit": "none", ...Object.fromEntries(disabled.map(feature => ["features." + feature, false])) };
if (role.effort && role.effort !== "default") settings.model_reasoning_effort = role.effort;
const args = Object.entries(settings).flatMap(([key, value]) => ["-c", `${key}=${JSON.stringify(value)}`]);
args.push("exec", "--ephemeral", "--json", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check", "--sandbox", "read-only", "-C", directory);
if (role.model) args.push("--model", role.model);
args.push("-");
const prompt = "Use exactly two native subagents concurrently. Ask one to calculate 3 times 7 and reply only FIRST=21; ask the other to calculate 8 times 9 and reply only SECOND=72. Wait for both agents to finish and inspect both results. Do not spawn additional agents or use files, shell, browsers, network tools, credentials, or any other tool. Report only TEST_OK if both results were confirmed; otherwise report the failure.";
const events = [], children = new Set(), completed = new Map();
let buffer = "", stderr = "", diagnostic = "", terminal, timedOut = false;
const child = spawn(connection.binaryPath || "codex", args, { cwd: directory, env, stdio: ["pipe", "pipe", "pipe"], detached: true });
const finish = new Promise(resolve => { child.once("error", error => resolve({ error: error.message })); child.once("exit", (code, signal) => resolve({ code, signal })); });
const timeout = setTimeout(() => { timedOut = true; try { process.kill(-child.pid, "SIGKILL"); } catch {} }, 150_000);
function consume(line) {
  let event;
  try { event = JSON.parse(line); } catch { return; }
  if (event.type === "turn.completed" || event.type === "turn.failed") terminal = event.type;
  if (event.type === "turn.failed" || event.type === "error") diagnostic = JSON.stringify(event.error ?? event.message ?? "");
  const item = event.item;
  if (!item || !["collab_tool_call", "collabAgentToolCall", "subAgentActivity"].includes(item.type)) return;
  const ids = item.receiver_thread_ids ?? item.receiverThreadIds ?? (item.agentThreadId ? [item.agentThreadId] : []);
  if (String(item.tool ?? item.kind).toLowerCase().includes("spawn") || item.kind === "started") for (const id of ids) children.add(id);
  for (const [id, value] of Object.entries(item.agents_states ?? item.agentsStates ?? {})) {
    if (value?.status === "completed") completed.set(id, { first: String(value.message ?? "").includes("FIRST=21"), second: String(value.message ?? "").includes("SECOND=72") });
  }
  events.push({ type: item.type, tool: item.tool ?? item.kind ?? "", status: item.status ?? "", receiverCount: ids.length,
    completedCount: [...completed.values()].length });
}
child.stdout.setEncoding("utf8");
child.stdout.on("data", chunk => { buffer += chunk; const lines = buffer.split("\n"); buffer = lines.pop(); for (const line of lines) consume(line); });
child.stderr.setEncoding("utf8"); child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-8000); });
child.stdin.end(prompt);
const result = await finish; clearTimeout(timeout);
if (buffer) consume(buffer);
const statuses = [...completed.values()];
const passed = result.code === 0 && terminal === "turn.completed" && children.size >= 2 && completed.size >= 2
  && statuses.some(value => value.first) && statuses.some(value => value.second);
const failure = timedOut ? "timeout" : /429|too many requests|rate.limit/i.test(stderr + diagnostic) ? "rate_limit"
  : /403|forbidden/i.test(stderr + diagnostic) ? "forbidden" : result.error ? "launch_failed" : passed ? null : "missing_verified_child_receipts";
const summary = { status: passed ? "passed" : "failed", transport: "codex-exec-ephemeral", usedConfiguredModel: !!role.model,
  respectsConfiguredModelWindow: true, readOnly: true, toolSurface: "native subagents only", timedOut,
  exitCode: result.code ?? null, terminal: terminal ?? null, spawnedChildren: children.size, completedChildren: completed.size,
  firstResultVerified: statuses.some(value => value.first), secondResultVerified: statuses.some(value => value.second), failure, events };
await writeFile(evidence, JSON.stringify(summary, null, 2) + "\n");
await rm(directory, { recursive: true, force: true });
console.log(JSON.stringify(summary));
if (!passed) process.exitCode = 1;
