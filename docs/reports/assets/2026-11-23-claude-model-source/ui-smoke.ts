// Reuses the isolated Chrome / HTTP / real-process harness from ../2026-11-23-claude-oauth-callback/ui-smoke.ts.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser } from "playwright";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../apps/desktop-client/host/server";
import { openAccountMenu, openWorkspacePage } from "../../../../apps/desktop-client/scripts/account-navigation.mjs";
import { runProcess } from "../../../../platforms/desktop-windows/electron/core/process";
import type { ClaudeAccount } from "../../../../apps/desktop-client/shared/claude-accounts";

const repository = resolve(import.meta.dirname, "../../../..");
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? import.meta.dirname);
assert.ok(process.env.DRAVION_SMOKE_RENDERER, "Select the renderer extracted from the signed package");
const renderer = resolve(process.env.DRAVION_SMOKE_RENDERER);
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-machine-login-ui-")));
const home = join(root, "home"), directory = join(home, ".claude"), binary = join(root, "synthetic-claude.mjs");
const implementation = join(root, "fixture-claude.mjs"), trace = join(root, "process-events.jsonl");
await mkdir(directory, { recursive: true, mode: 0o700 }); await mkdir(output, { recursive: true });
await writeFile(join(root, "fixture-guard"), "synthetic-offline-cli");
await copyFile(join(repository, "apps/desktop-client/test/fixtures/claude-cli.mjs"), implementation);
// The reused fixture requires an explicit directory; this offline wrapper mirrors the CLI's documented HOME default.
await writeFile(binary, '#!/usr/bin/env node\nimport { join } from "node:path";\n'
  + 'process.env.CLAUDE_CONFIG_DIR ??= join(process.env.HOME, ".claude");\nawait import('
  + JSON.stringify(pathToFileURL(implementation).href) + ');\n'); await chmod(binary, 0o700);
const configuration = { identity: "external-owner", mode: "manual-login", loginCompleted: false };
await writeFile(join(directory, "fixture-settings.json"), JSON.stringify(configuration));
const environment = () => ({ HOME: home, PATH: [dirname(process.execPath), "/usr/bin", "/bin"].join(delimiter), DRAVION_CLAUDE_FIXTURE_ROOT: root });
let now = new Date("2026-11-23T03:00:00.000Z");
const runtime = new WorkspaceRuntime({ root, now: () => now, agents: new Map(), initialState: {
  version: 2, connections: [], roles: [], projects: [], runs: [], routing: {}, modelPolicies: [], modelAvailability: [],
}, claude: { process: runProcess, proxyPorts: [], environment } });
const events = (): { kind: string; pid: number }[] => !existsSync(trace) ? []
  : readFileSync(trace, "utf8").trim().split("\n").filter(Boolean).map(line => JSON.parse(line));
const alive = (pid: number) => { try { process.kill(pid, 0); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ESRCH") return false; throw error; } };
const advance = () => { now = new Date(now.getTime() + 31_000); };
const externalLogin = async () => {
  const result = await runProcess({ command: binary, args: ["auth", "login", "--claudeai"], cwd: directory, env: environment(),
    input: "synthetic-auth-code#fixture-state-external-owner\n", timeoutMs: 8000 });
  assert.equal(result.code, 0);
};
let browser: Browser | undefined, server: Awaited<ReturnType<typeof startHostServer>> | undefined;
const checks: string[] = [], pageErrors: string[] = [];
let passed = false;
try {
  const account = await runtime.request<ClaudeAccount>("claude.account.create", { name: "本机官方登录同步", useDefaultLogin: true, binaryPath: binary });
  assert.equal(account.configDir, directory); assert.equal(account.auth, "signed_out");
  const token = randomBytes(24).toString("hex");
  server = await startHostServer({ runtime, root, renderer, token });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, colorScheme: "light", extraHTTPHeaders: { Authorization: "Bearer " + token } });
  await context.route("**/*", route => new URL(route.request().url()).origin === server!.origin ? route.continue() : route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(8000); page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(server.origin); await openWorkspacePage(page, "connections");
  const panel = page.getByRole("region", { name: "Claude 账号", exact: true }), statuses = panel.locator(".dv-claude-statuses");
  await statuses.getByText("未登录", { exact: true }).waitFor(); await statuses.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, "waiting-for-official-login.png"), animations: "disabled" });
  checks.push("未登录状态真实可见，页面没有把旧账号元数据当成有效授权");

  await externalLogin(); advance();
  await statuses.getByText("已观察到登录", { exact: true }).waitFor();
  const observed = runtime.claudeAccounts.get(account.id); assert.equal(observed.identitySource, "cli-id");
  await page.screenshot({ path: join(output, "external-login-synced-light.png"), animations: "disabled" });
  checks.push("外部离线 CLI 完成登录后，宿主定时检测并经 HTTP 事件流自动更新界面，无手动检测或重载");

  await writeFile(join(directory, "fixture-settings.json"), JSON.stringify(configuration)); advance();
  await statuses.getByText("需要重新登录", { exact: true }).waitFor();
  await page.screenshot({ path: join(output, "external-logout-synced.png"), animations: "disabled" });
  await externalLogin(); advance(); await statuses.getByText("已观察到登录", { exact: true }).waitFor();
  assert.equal(runtime.claudeAccounts.get(account.id).identityRevision, observed.identityRevision);
  checks.push("外部退出同步为需要重新登录，同一身份重新登录后恢复观察状态且不改变身份版本");

  await page.getByRole("button", { name: "关闭 Dravion 功能", exact: true }).click();
  await openAccountMenu(page); await page.getByRole("menuitem", { name: "设置", exact: true }).click();
  await page.getByRole("radio", { name: "深色", exact: true }).click(); await page.keyboard.press("Escape");
  await openWorkspacePage(page, "connections"); await statuses.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, "external-login-synced-dark.png"), animations: "disabled" });
  const catalog = await runtime.request<{ groups: { models: { id: string }[] }[] }[]>("model.catalog");
  assert.deepEqual(catalog[0]!.groups[0]!.models.map(model => model.id), ["", "fable", "opus", "sonnet"]);
  assert.equal(events().filter(event => event.kind === "model").length, 0);
  assert.equal(runtime.host.engine.works().length, 0); assert.deepEqual(pageErrors, []);
  checks.push("浅深色均显示同步身份；目录保留官方 CLI 别名，没有模型调用、旧消息重发或页面异常");
  passed = true;
} catch (error) {
  await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: join(output, "failure.png"), animations: "disabled" });
  throw error;
} finally {
  await browser?.close(); await server?.close(); await runtime.close();
  const leakedProcesses = events().filter(event => event.kind === "command" && alive(event.pid)).map(event => event.pid);
  await writeFile(join(output, "ui-smoke.json"), JSON.stringify({ passed, renderer, evidence: "真实 Chrome / HTTP 事件流 / SQLite / 离线 CLI 子进程，时钟每次推进 31 秒",
    realAuthentication: false, realModelCalls: 0, checks, pageErrors, leakedProcesses, browserClosed: true, serverClosed: true }, null, 2) + "\n");
  await rm(root, { recursive: true, force: true }); assert.deepEqual(leakedProcesses, []);
}
console.log(JSON.stringify({ passed, checks, output }));
