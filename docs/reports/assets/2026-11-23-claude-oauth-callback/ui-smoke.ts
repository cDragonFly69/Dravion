import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { chmod, copyFile, mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, type Browser } from "playwright";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../apps/desktop-client/host/server";
import { openAccountMenu, openWorkspacePage } from "../../../../apps/desktop-client/scripts/account-navigation.mjs";
import { runProcess } from "../../../../platforms/desktop-windows/electron/core/process";
import type { ClaudeAccount } from "../../../../apps/desktop-client/shared/claude-accounts";

const repository = resolve(import.meta.dirname, "../../../..");
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? import.meta.dirname);
const renderer = resolve(process.env.DRAVION_SMOKE_RENDERER ?? join(repository, ".build/claude-oauth-callback-20261123/renderer"));
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-oauth-browser-")));
const home = join(root, "home"), binary = join(root, "synthetic-claude.mjs"), trace = join(root, "process-events.jsonl");
await mkdir(home, { mode: 0o700 }); await mkdir(output, { recursive: true });
await writeFile(join(root, "fixture-guard"), "synthetic-offline-cli");
await copyFile(join(repository, "apps/desktop-client/test/fixtures/claude-cli.mjs"), binary); await chmod(binary, 0o700);
const runtime = new WorkspaceRuntime({ root, agents: new Map(), initialState: {
  version: 2, connections: [], roles: [], projects: [], runs: [], routing: {}, modelPolicies: [], modelAvailability: [],
}, claude: { process: runProcess, proxyPorts: [], environment: () => ({ HOME: home,
  PATH: [dirname(process.execPath), "/usr/bin", "/bin"].join(delimiter), DRAVION_CLAUDE_FIXTURE_ROOT: root }) } });
const events = (): { kind: string; pid: number; args?: string[]; configDir?: string; cwd?: string }[] => !existsSync(trace) ? []
  : readFileSync(trace, "utf8").trim().split("\n").filter(Boolean).map(line => JSON.parse(line));
const alive = (pid: number) => {
  try { process.kill(pid, 0); return true; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ESRCH") return false; throw error; }
};
async function until(check: () => boolean, message: string) {
  for (let count = 0; count < 100; count++) { if (check()) return; await delay(50); }
  throw new Error("等待超时：" + message);
}
let browser: Browser | undefined, server: Awaited<ReturnType<typeof startHostServer>> | undefined;
const checks: string[] = [], pageErrors: string[] = [];
let passed = false;
try {
  const account = await runtime.request<ClaudeAccount>("claude.account.create", { name: "授权回填验证", binaryPath: binary });
  await writeFile(join(account.configDir, "fixture-settings.json"), JSON.stringify({ identity: "browser", mode: "manual-login" }));
  const code = "synthetic-auth-code#fixture-state-browser";
  const token = randomBytes(24).toString("hex");
  server = await startHostServer({ runtime, root, renderer, token });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1120 }, colorScheme: "light",
    extraHTTPHeaders: { Authorization: "Bearer " + token } });
  await context.route("**/*", route => new URL(route.request().url()).origin === server!.origin ? route.continue() : route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(8000);
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(server.origin); await openWorkspacePage(page, "connections");
  const panel = page.getByRole("region", { name: "Claude 账号", exact: true });
  await panel.getByRole("heading", { name: account.name, exact: true }).waitFor();
  await panel.locator(".dv-claude-local > summary").click();
  await panel.getByRole("button", { name: "官方登录", exact: true }).click();
  await panel.getByRole("link", { name: "打开 Claude 官方登录", exact: true }).waitFor();
  const input = panel.locator('input[name="loginCode"]');
  assert.equal(await input.getAttribute("type"), "password");
  assert.equal(runtime.claudeAccounts.get(account.id).auth, "signed_out");
  await panel.locator(".dv-claude-login-code").scrollIntoViewIfNeeded(); await page.screenshot({ path: join(output, "manual-login-light.png"), animations: "disabled" });
  checks.push("浅色界面在官方备用链接旁显示授权码入口，浏览器授权前保持未登录");

  await input.fill("synthetic-auth-code#stale-state");
  await panel.getByRole("button", { name: "提交授权码", exact: true }).click();
  await panel.getByRole("alert").filter({ hasText: "本次登录" }).waitFor();
  assert.equal(events().filter(event => event.kind === "login-code").length, 0);
  await page.screenshot({ path: join(output, "stale-code-rejected.png"), animations: "disabled" });
  checks.push("旧授权码在 HTTP 宿主拒绝，未写入 CLI，也未结束当前授权等待");

  await input.fill(code); await panel.getByRole("button", { name: "提交授权码", exact: true }).click();
  await panel.locator(".dv-claude-statuses").getByText("已观察到登录", { exact: true }).waitFor();
  await until(() => runtime.claudeAccounts.snapshot()[0]?.login === "idle", "官方 CLI 完成并释放占用");
  assert.equal(events().filter(event => event.kind === "login-code").length, 1);
  assert.equal(await input.count(), 0);
  assert.equal(runtime.claudeAccounts.get(account.id).lastError, undefined);
  await panel.locator(".dv-claude-statuses").scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, "manual-login-completed.png"), animations: "disabled" });
  checks.push("有效授权码经界面和 HTTP 写入原登录进程，随后 CLI 检测显示已登录并清除输入");

  await page.getByRole("button", { name: "关闭 Dravion 功能", exact: true }).click();
  await openAccountMenu(page); await page.getByRole("menuitem", { name: "设置", exact: true }).click();
  await page.getByRole("radio", { name: "深色", exact: true }).click(); await page.keyboard.press("Escape");
  await openWorkspacePage(page, "connections");
  await panel.getByRole("button", { name: "官方登录", exact: true }).click();
  await input.waitFor(); await panel.locator(".dv-claude-login-code").scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, "manual-login-dark.png"), animations: "disabled" });
  await input.fill("rejected-auth-code#fixture-state-browser");
  await panel.getByRole("button", { name: "提交授权码", exact: true }).click();
  await panel.locator(".dv-claude-error").getByText("官方认证失败（退出码 1）：Login failed: authorization code rejected", { exact: true }).waitFor();
  assert.equal(runtime.claudeAccounts.get(account.id).auth, "check_failed");
  await page.screenshot({ path: join(output, "official-error-dark.png"), animations: "disabled" });
  checks.push("深色界面显示 CLI 的具体拒绝原因，未把进程退出当成登录成功");

  await panel.getByRole("button", { name: "官方登录", exact: true }).click(); await input.waitFor();
  assert.equal(await input.inputValue(), "");
  await panel.getByRole("button", { name: "取消认证操作", exact: true }).click();
  await until(() => runtime.claudeAccounts.snapshot()[0]?.login === "idle", "取消后 CLI 确认结束");
  assert.equal(await input.count(), 0);
  assert.equal(runtime.claudeAccounts.snapshot()[0]?.busy, false);
  checks.push("重新登录没有旧授权码，取消后子进程结束并释放账号占用");

  const commands = events().filter(event => event.kind === "command");
  assert.ok(commands.every(event => event.configDir === account.configDir && event.cwd === account.configDir));
  assert.equal(events().filter(event => event.kind === "model").length, 0);
  assert.ok(!JSON.stringify(runtime.snapshot()).includes("synthetic-auth-code"));
  assert.deepEqual(pageErrors, []);
  checks.push("登录与检测使用同一隔离目录，快照不含授权码，没有模型调用或页面异常");
  passed = true;
} catch (error) {
  await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: join(output, "failure.png"), animations: "disabled" });
  throw error;
} finally {
  await browser?.close(); await server?.close(); await runtime.close();
  const leakedProcesses = events().filter(event => event.kind === "command" && alive(event.pid)).map(event => event.pid);
  await writeFile(join(output, "ui-smoke.json"), JSON.stringify({ passed, evidence: "真实 Chrome / HTTP / SQLite 与离线 CLI 子进程",
    realAuthentication: false, realModelCalls: 0, checks, pageErrors, leakedProcesses, browserClosed: true, serverClosed: true }, null, 2) + "\n");
  await rm(root, { recursive: true, force: true });
  assert.deepEqual(leakedProcesses, []);
}
console.log(JSON.stringify({ passed, checks, output }));
