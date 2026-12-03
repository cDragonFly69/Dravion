import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser } from "playwright";
import { WorkspaceRuntime } from "../../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../../apps/desktop-client/host/server";
import { dutyUIFixture, dutyUIInitiative, dutyUICall, DUTY_UI_NOW } from "../../../../../apps/desktop-client/test/duty-ui.fixture";

// Reuses smoke-knowledge-linear.ts: real product build/HTTP/SQLite/Chrome, synthetic data, no execution agent.
const output = import.meta.dirname;
const { renderer } = JSON.parse(await readFile(join(output, "duty-ui-build-location.json"), "utf8"));
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-duty-browser-")));
const snapshot = dutyUIFixture(); snapshot.state.projects[0]!.path = root;
const runtime = new WorkspaceRuntime({ root, agents: new Map(), fixture: true, now: () => new Date(DUTY_UI_NOW), initialState: snapshot.state });
let browser: Browser | undefined, server: Awaited<ReturnType<typeof startHostServer>> | undefined;
const pageErrors: string[] = [], blockedRequests: string[] = [], checks: string[] = [];
try {
  runtime.data.database.atomic(() => {
    runtime.data.putObject("employee", "engineer", { id: "engineer", memoryPolicy: "employee", notes: [], projectID: "project" });
    runtime.data.putObject("initiative", "initiative-1", { ...dutyUIInitiative(), occurrence: "fixture-proposal" });
    runtime.data.putObject("initiative", "initiative-2", { ...dutyUIInitiative({ id: "initiative-2", status: "approved", title: "核实原派发结果" }), occurrence: "fixture-unknown" });
    runtime.data.putObject("duty-budget", "engineer|2026-11-20", snapshot.duty!.employees[0]!.budget);
    runtime.data.database.put("work:duty-call", dutyUICall().occurrence, { ...dutyUICall(), timeZone: "Asia/Shanghai", day: "2026-11-20" });
    runtime.data.database.put("desktop:table:duty_skips", "fixture-skip", { employee_id: "engineer", at: Date.parse(DUTY_UI_NOW) / 1000, kind: "capacity", reason: "共享调用名额已满，本轮未执行。" });
    runtime.data.database.put("desktop:table:dispatch_intents", JSON.stringify(["dispatch-fixture"]), { dispatch_id: "dispatch-fixture", initiative_id: "initiative-2",
      action_key: "fixture", status: "unconfirmed", attempts: 1, error: "尚未找到持久化任务，派发结果未知。", run_id: null,
      created_at: Date.parse(DUTY_UI_NOW) / 1000, updated_at: Date.parse(DUTY_UI_NOW) / 1000 });
  });
  const token = randomBytes(24).toString("hex");
  server = await startHostServer({ runtime, root, renderer, token });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1360, height: 1000 }, extraHTTPHeaders: { Authorization: "Bearer " + token } });
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin === server!.origin) return route.continue();
    blockedRequests.push(new URL(route.request().url()).origin); return route.abort();
  });
  const page = await context.newPage(); page.setDefaultTimeout(7000); page.on("pageerror", error => pageErrors.push(error.message));
  await page.clock.setFixedTime(new Date(DUTY_UI_NOW));
  await page.goto(server.origin);
  await page.getByRole("button", { name: "Dravion 功能", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Dravion 功能", exact: true });
  await panel.getByRole("button", { name: "员工", exact: true }).click();
  await panel.locator(".dv-duty-overview > summary").click();
  await panel.getByRole("heading", { name: "补齐迁移回归", exact: true }).waitFor();
  assert.match(await panel.textContent() ?? "", /2 项待核实/);
  assert.equal(await panel.getByRole("button", { name: "批准倡议", exact: true }).isDisabled(), true);
  assert.equal(await panel.getByRole("button", { name: "确认后重新派发", exact: true }).isDisabled(), true);
  assert.equal(await panel.getByRole("button", { name: "确认停止并解除占用", exact: true }).isDisabled(), true);
  await page.screenshot({ path: join(output, "duty-ui-overview.png"), animations: "disabled" });
  await panel.locator('[data-initiative-id="initiative-1"]').screenshot({ path: join(output, "duty-ui-approval.png"), animations: "disabled" });
  await panel.locator('[data-initiative-id="initiative-2"]').screenshot({ path: join(output, "duty-ui-dispatch-unknown.png"), animations: "disabled" });
  checks.push("产品员工页显示待批倡议、两种 unknown 和确认说明；隔离预览禁止写入");
  await panel.locator("[data-form-section=duty]").scrollIntoViewIfNeeded();
  await panel.getByText("最近未执行的原因", { exact: true }).click();
  assert.match(await panel.locator("[data-form-section=duty]").textContent() ?? "", /有调用未上报用量/);
  await page.screenshot({ path: join(output, "duty-ui-settings.png"), animations: "disabled" });
  checks.push("既有员工设置展示原自主程度、KPI、心跳、日预算和跳过原因");
  await panel.getByRole("button", { name: "关闭 Dravion 功能", exact: true }).click();
  await page.getByRole("tab", { name: "员工", exact: true }).click();
  await page.locator('[data-sidebar-bot-row="engineer"]').click();
  await page.locator('[data-sidebar-bot-row="engineer"][aria-current="page"]').waitFor();
  await page.getByRole("button", { name: "打开 工程师 的资料", exact: true }).click();
  try { await page.getByRole("button", { name: "值班与倡议", exact: true }).click(); }
  catch (error) {
    await writeFile(join(output, "duty-ui-details-snapshot.txt"), await page.locator("body").ariaSnapshot());
    await page.screenshot({ path: join(output, "duty-ui-details-before.png"), animations: "disabled" });
    console.log(JSON.stringify({ pageErrors })); throw error;
  }
  const employee = page.getByRole("dialog", { name: "工程师的值班与倡议", exact: true });
  await employee.getByRole("heading", { name: "主动值班", exact: true }).waitFor();
  await page.screenshot({ path: join(output, "duty-ui-employee-dialog.png"), animations: "disabled" });
  assert.equal(await employee.getByRole("button", { name: "保存值班设置", exact: true }).isDisabled(), true);
  await page.keyboard.press("Escape"); assert.equal(await employee.count(), 0);
  checks.push("真实聊天员工详情能打开独立值班对话框，Escape 关闭；无需新增导航或后台引擎");
  await page.getByRole("button", { name: "Dravion 功能", exact: true }).click();
  await panel.getByRole("button", { name: "员工", exact: true }).click();
  await page.setViewportSize({ width: 800, height: 700 });
  await panel.locator("[data-form-section=duty]").scrollIntoViewIfNeeded();
  const geometry = await panel.locator("[data-form-section=duty]").evaluate(element => ({ width: element.clientWidth, scrollWidth: element.scrollWidth }));
  assert.ok(geometry.scrollWidth <= geometry.width + 1);
  await page.screenshot({ path: join(output, "duty-ui-settings-narrow.png"), animations: "disabled" });
  checks.push("800×700 窗口的值班设置没有横向溢出；字段和原保存按钮可见");
  assert.deepEqual(pageErrors, []); assert.equal(runtime.data.state().runs.length, 0); assert.equal(runtime.duty.records().length, 0);
  await writeFile(join(output, "duty-ui-smoke-result.json"), JSON.stringify({ checks, pageErrors, blockedRequests, geometry, fixture: true, modelCalls: 0 }, null, 2) + "\n");
  console.log(JSON.stringify({ checks, pageErrors, fixture: true, modelCalls: 0 }));
} finally {
  await browser?.close(); await server?.close(); await runtime.close(); await rm(root, { recursive: true, force: true });
}
