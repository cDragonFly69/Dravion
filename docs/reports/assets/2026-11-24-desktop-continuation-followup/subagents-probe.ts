import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { WorkspaceWork } from "@dravion/workspace-core";
import { NativeRuntime } from "../../../../apps/desktop-client/host/native-runtime";
import { WorkspaceNativeAgent } from "../../../../apps/desktop-client/host/workspace-native-agent";

const output = resolve("docs/reports/assets/2026-11-24-desktop-continuation-followup");
const host = resolve(process.env.DRAVION_PROBE_NATIVE_HOST ?? "platforms/desktop/.build/out/Products/Debug/DravionDesktopHost");
const codex = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex";
const transport = process.env.DRAVION_PROBE_CODEX_TRANSPORT ?? "codexAppServer";
assert.ok(["codexAppServer", "cli"].includes(transport));
const hash = async (path: string) => createHash("sha256").update(await readFile(path)).digest("hex");
const inputHashes = { nativeHostSHA256: await hash(host), codexSHA256: await hash(codex) };
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-subagent-probe-")));
const requests: { model: unknown; tools: unknown; input: unknown }[] = [];
let parentRequests = 0;
const server = createServer(async (request, response) => {
  try {
    let body = "";
    for await (const chunk of request) { body += chunk; assert.ok(body.length < 4_000_000); }
    const input = JSON.parse(body);
    assert.equal(request.method, "POST"); assert.equal(request.url, "/v1/responses");
    requests.push({ model: input.model, tools: input.tools, input: input.input });
    const userText = input.input.filter((item: { role?: string }) => item.role === "user")
      .flatMap((item: { content?: { text?: string }[] }) => item.content ?? [])
      .map((item: { text?: string }) => item.text ?? "").join("\n");
    const child = userText.includes("CHILD_A") ? "FIRST=21" : userText.includes("CHILD_B") ? "SECOND=72" : undefined;
    const previous = JSON.stringify(input.input);
    const spawnResults = input.input.filter((item: { type?: string; call_id?: string }) =>
      item.type === "function_call_output" && item.call_id?.startsWith("call_spawn_"));
    const agentIDs = spawnResults.map((item: { output: string }) => JSON.parse(item.output).agent_id);
    const iteration = child ? -1 : parentRequests++;
    const calls = iteration === 0 ? ["A", "B"].map((name, index) => ({
      type: "function_call", id: `fc_spawn_${index}`, call_id: `call_spawn_${index}`,
      namespace: "multi_agent_v1", name: "spawn_agent", status: "completed",
      arguments: JSON.stringify({ message: `CHILD_${name}`, fork_context: false }),
    })) : iteration > 0 && !(previous.includes("FIRST=21") && previous.includes("SECOND=72")) ? [{
      type: "function_call", id: `fc_wait_${iteration}`, call_id: `call_wait_${iteration}`,
      namespace: "multi_agent_v1", name: "wait_agent", status: "completed",
      arguments: JSON.stringify({ targets: agentIDs, timeout_ms: 10000 }),
    }] : [];
    const text = child ?? "PROBE_OK";
    const message = { type: "message", id: `msg_fixture_${requests.length}`, role: "assistant", status: "completed",
      content: [{ type: "output_text", text, annotations: [] }] };
    const outputItems = calls.length ? calls : [message];
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    const emit = (event: Record<string, unknown>) => response.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
    emit({ type: "response.created", response: { id: `resp_fixture_${requests.length}`, object: "response", status: "in_progress", output: [] } });
    outputItems.forEach((item, index) => {
      emit({ type: "response.output_item.added", output_index: index, item: { ...item, status: "in_progress" } });
      if (item.type === "message") emit({ type: "response.output_text.delta", item_id: item.id, output_index: index, content_index: 0, delta: text });
      emit({ type: "response.output_item.done", output_index: index, item });
    });
    emit({ type: "response.completed", response: { id: `resp_fixture_${requests.length}`, object: "response", status: "completed", output: outputItems,
      usage: { input_tokens: 10, output_tokens: 3, total_tokens: 13, input_tokens_details: { cached_tokens: 0 } } } });
    response.end();
  } catch (error) { response.writeHead(400); response.end(String(error)); }
});
let runtime: NativeRuntime | undefined;
const quote = (value: string) => "'" + value.replaceAll("'", "'\"'\"'") + "'";
let port = 0;
try {
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as { port: number }).port;
  const home = join(root, "home"), codexHome = join(home, ".codex"), project = join(root, "project");
  await mkdir(codexHome, { recursive: true }); await mkdir(project);
  await writeFile(join(codexHome, "config.toml"), `model_provider = "fixture"
[model_providers.fixture]
name = "Synthetic loopback"
base_url = "http://127.0.0.1:${port}/v1"
wire_api = "responses"
env_key = "DRAVION_FIXTURE_KEY"
requires_openai_auth = false
`);
  const wrapper = join(root, "codex-fixture");
  await writeFile(wrapper, `#!/bin/sh\nexec /usr/bin/env -i ${["PATH=/usr/bin:/bin:/opt/homebrew/bin", "HOME=" + home,
    "CODEX_HOME=" + codexHome, "DRAVION_FIXTURE_KEY=synthetic-local-only"].map(quote).join(" ")} ${quote(codex)} "$@"\n`, { mode: 0o700 });
  runtime = new NativeRuntime({ executable: host, root: join(root, "data"), sidecars: root, mode: "system" });
  await runtime.ready;
  const role = { id: "fixture", name: "隔离员工", stage: "executor", connectionID: "fixture", model: "gpt-5.4", prompt: "隔离验收。",
    enabled: true, color: "mint", effort: "default", contextLimit: 128000, outputLimit: 4096 };
  const connection = { id: "fixture", name: "合成本机连接", kind: "codex-cli", transport, binaryPath: wrapper,
    models: ["gpt-5.4"], apiKind: "openai-compatible", baseURL: "", keyEnvironment: "", requiresAuth: false, hasSecret: false };
  const work = { currentAttemptId: randomUUID(), channelID: "dm:fixture", input: "Fixture: run two isolated child agents.",
    binding: { workspaceDirectory: project, readOnly: true, details: { role, connection, modelPolicy: { maxCallSeconds: 30 } } } } as WorkspaceWork;
  const progress: string[] = [];
  const result = await new WorkspaceNativeAgent(runtime).run(work, undefined, event => progress.push(event.type));
  assert.equal(result.state, "ended", result.text); assert.equal(result.text, "PROBE_OK");
  const messages = requests.map(request => request.input as { type?: string; role?: string; call_id?: string; output?: string; content?: { text?: string }[] }[]);
  const parent = messages.findLast(items => items.some(item => item.call_id === "call_spawn_0"))!;
  const spawned = parent.filter(item => item.type === "function_call_output" && item.call_id?.startsWith("call_spawn_"))
    .map(item => JSON.parse(item.output!).agent_id as string);
  assert.equal(new Set(spawned).size, 2);
  const notifications = parent.filter(item => item.role === "user").flatMap(item => item.content ?? []).map(item => item.text ?? "")
    .flatMap(text => [...text.matchAll(/<subagent_notification>\s*({.*?})\s*<\/subagent_notification>/gs)].map(match => JSON.parse(match[1]!)));
  assert.ok(notifications.some(notice => spawned.includes(notice.agent_path) && notice.status?.completed === "FIRST=21"));
  assert.ok(notifications.some(notice => spawned.includes(notice.agent_path) && notice.status?.completed === "SECOND=72"));
  const summary = { passed: true, transport: "workspace-native-agent/" + transport, realModelCalls: 0, syntheticRequests: requests.length,
    spawnedChildren: spawned.length, completedChildren: 2, childResults: ["FIRST=21", "SECOND=72"],
    allRequestsUsedConfiguredModel: requests.every(request => request.model === "gpt-5.4"),
    parentWaitedForBoth: parent.some(item => item.type === "function_call" && item.call_id?.startsWith("call_wait_")),
    acceptedEvent: progress.includes("started"), progressEvents: progress.filter(event => event === "progress").length, result: result.state, ...inputHashes };
  assert.equal(summary.allRequestsUsedConfiguredModel, true);
  assert.equal(summary.acceptedEvent, true);
  assert.equal(summary.parentWaitedForBoth, true);
  assert.deepEqual({ nativeHostSHA256: await hash(host), codexSHA256: await hash(codex) }, inputHashes);
  await writeFile(join(output, `subagents-${transport}.json`), JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary));
} finally {
  await runtime?.close();
  await new Promise<void>(resolve => { server.close(() => resolve()); server.closeAllConnections(); });
  await rm(root, { recursive: true, force: true });
  await writeFile(join(output, `subagents-${transport}-cleanup.json`), JSON.stringify({ nativeClosed: true, listenerClosed: !server.listening, port, fixtureRemoved: true }, null, 2) + "\n");
}
