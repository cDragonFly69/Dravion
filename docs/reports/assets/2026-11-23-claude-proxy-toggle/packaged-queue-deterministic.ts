import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, type Browser, type Locator, type Page, type Route } from "playwright";
import type { WorkspaceAgent } from "@dravion/runtime-host";
import type { ExecutionResult, WorkspaceWork } from "@dravion/workspace-core";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../apps/desktop-client/host/server";
import type { NativeChannel, NativeMessage } from "../../../../apps/desktop-client/shared/native-snapshot";
import { composeMessage } from "../../../../third_party/openmausbot-ui/src/lib/composer-attachments";

const repository = resolve(import.meta.dirname, "../../../..");
const renderer = resolve(process.env.DRAVION_SMOKE_RENDERER ?? join(repository, ".build/queue-actions/renderer"));
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? join(repository, "docs/reports/assets/2026-11-23-queue-actions/browser"));
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-queue-actions-")));
const checks: string[] = [], pageErrors: string[] = [], blockedRequests: string[] = [], requests: string[] = [];
const calls: WorkspaceWork[] = [], releases = new Map<string, (value: ExecutionResult) => void>();
let hold = true;
let closeWindowOnManualStop = false;
let expectedManualAttempt = "";
let manualCancelCount = 0;
let fixtureNow = new Date();
const agent: WorkspaceAgent = {
  async run(work, _session, emit) {
    calls.push(work); emit({ type: "started", nativeSessionID: `queue-fixture-${calls.length}` });
    if (hold) return new Promise(resolve => releases.set(work.currentAttemptId, resolve));
    return { state: "ended", text: "已完成：" + work.input, usage: null };
  },
  async cancel(id) {
    const finish = releases.get(id); assert.ok(finish, "停止必须命中实际执行中的隔离调用");
    if (closeWindowOnManualStop) {
      assert.ok(requests.includes("POST /api/bots/assistant/interrupt"), "必须先收到真实停止请求");
      assert.equal(id, expectedManualAttempt);
      manualCancelCount++;
      fixtureNow = new Date(fixtureNow.getTime() + 60_001);
      closeWindowOnManualStop = false;
    }
    releases.delete(id); finish({ state: "cancelled", text: "已停止", usage: null });
  },
};
const runtime = new WorkspaceRuntime({ root, now: () => fixtureNow, agents: new Map([["codex-cli", agent]]), fixture: true, initialState: {
  version: 2, connections: [{ id: "fixture", name: "隔离连接", kind: "codex-cli", models: ["fixture"], apiKind: "openai-compatible",
    baseURL: "", keyEnvironment: "", binaryPath: "", requiresAuth: false, hasSecret: false }],
  roles: [{ id: "bot", name: "Bot", stage: "executor", connectionID: "fixture", model: "fixture", prompt: "仅处理本会话工作", personalAssistant: true,
    enabled: true, color: "blue", effort: "default", contextLimit: 200000, outputLimit: 16000 }],
  projects: [], runs: [], routing: {}, modelPolicies: [], modelAvailability: [],
} });
let browser: Browser | undefined, page: Page | undefined, server: Awaited<ReturnType<typeof startHostServer>> | undefined;
const until = async (check: () => boolean | Promise<boolean>, label: string) => {
  for (let i = 0; i < 300; i++) { if (await check()) return; await delay(20); }
  throw new Error("等待超时：" + label);
};
const mainThread = "assistant:personal";
let sequence = 0;
const send = (text: string, channelID = mainThread) => runtime.request<NativeMessage>("message.send", { channelID, text, sendID: `queue-smoke-${++sequence}` });
const queued = (scope: Locator, id: string) => scope.locator(`[data-queue-id="${id}"]`);
const settled = () => runtime.host.engine.works().every(work => work.callState === "idle" && work.state !== "queued");
await mkdir(output, { recursive: true });
try {
  await runtime.request("assistant.settings", { employeeID: "bot" });
  const token = randomBytes(24).toString("hex");
  server = await startHostServer({ runtime, root, renderer, token });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { Authorization: "Bearer " + token } });
  await context.addInitScript(() => localStorage.setItem("omb-skin", "system"));
  await context.route("**/*", route => {
    if ([server!.origin, "null"].includes(new URL(route.request().url()).origin)) return route.continue();
    blockedRequests.push(new URL(route.request().url()).origin); return route.abort();
  });
  page = await context.newPage(); page.setDefaultTimeout(6000);
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("request", request => { if (request.method() !== "GET") requests.push(`${request.method()} ${new URL(request.url()).pathname}`); });
  await page.goto(server.origin);
  await page.locator('[data-sidebar-bot-row="assistant"]').first().click();
  const settingsClose = page.getByRole("button", { name: "关闭设置", exact: true });
  await settingsClose.waitFor(); await settingsClose.click(); await settingsClose.waitFor({ state: "hidden" });
  const main = page.locator(`main[data-chat-thread="${mainThread}"]`), textarea = main.locator("textarea").first();
  const menuAction = async (scope: Locator, id: string, key: string) => {
    await queued(scope, id).getByRole("button").last().click();
    await page!.locator(`[role="menu"]:not([aria-hidden="true"]) [data-menu-key="${key}"]`).click();
  };
  await textarea.fill("主会话保持执行"); await main.locator(".dv-send-button").click();
  await until(() => calls.length === 1, "主会话真实夹具调用开始");
  const attachmentText = composeMessage("编辑后仍保留材料", [{ kind: "file", id: "file", path: join(root, "material.txt"), name: "material.txt", size: 5 },
    { kind: "paste", id: "paste", text: "粘贴材料第一行\n第二行", size: 20, lines: 2 }]);
  const edit = await send(attachmentText), remove = await send("删除这条待发消息"), sideSource = await send("移入独立侧聊的工作");
  const editID = edit.assignmentIDs[0]!, removeID = remove.assignmentIDs[0]!, sideID = sideSource.assignmentIDs[0]!;
  await queued(main, editID).waitFor(); await textarea.fill("原有主草稿");
  const failDelete = async (route: Route) => route.request().method() === "DELETE"
    ? route.fulfill({ status: 409, json: { error: "合成删除冲突，原消息保留" } }) : route.continue();
  await page.route(`**/api/bots/assistant/queue/${editID}*`, failDelete);
  await menuAction(main, editID, "edit");
  await until(async () => await queued(main, editID).getAttribute("aria-busy") !== "true", "编辑失败恢复可操作");
  assert.equal(await textarea.inputValue(), "原有主草稿"); assert.equal(runtime.host.engine.work(editID).state, "queued");
  assert.match(await page.locator("body").innerText(), /合成删除冲突/);
  await page.unroute(`**/api/bots/assistant/queue/${editID}*`, failDelete);
  await menuAction(main, editID, "edit"); await queued(main, editID).waitFor({ state: "hidden" });
  const edited = await textarea.inputValue();
  assert.ok(edited.includes(attachmentText) && edited.includes("原有主草稿"), edited);
  assert.equal(runtime.host.engine.work(editID).result.execution, "cancelled");
  await textarea.fill("");
  await queued(main, removeID).getByRole("button", { name: /删除|Delete/ }).click();
  await queued(main, removeID).waitFor({ state: "hidden" });
  assert.equal(runtime.host.engine.work(removeID).result.execution, "cancelled");
  checks.push("编辑失败保留原队列和草稿并显示错误；成功编辑保留正文、文件及粘贴材料和已有草稿；删除实际取消指定待发项");

  await menuAction(main, sideID, "toggle-queue");
  await textarea.fill("关闭排队时保留的草稿");
  const postsBefore = requests.filter(path => path.endsWith("/messages")).length;
  await textarea.press("Enter"); await textarea.press("Control+Enter");
  assert.equal(await main.getByRole("button", { name: "排队已关闭，暂不发送", exact: true }).isDisabled(), true);
  assert.equal(await textarea.inputValue(), "关闭排队时保留的草稿");
  assert.equal(requests.filter(path => path.endsWith("/messages")).length, postsBefore);
  assert.equal(runtime.host.engine.work(sideID).state, "queued");
  await page.reload(); await main.waitFor();
  assert.equal(await textarea.inputValue(), "关闭排队时保留的草稿");
  await main.getByRole("button", { name: "开启排队", exact: true }).click();
  await until(async () => await main.locator("[data-queue-disabled]").count() === 0, "重新开启排队");
  checks.push("关闭排队后发送按钮及两种回车不提交，原草稿与已有队列保留；重载后开关及草稿恢复，并可重新开启");

  await runtime.request("translation.settings", { enabled: true });
  await until(async () => await main.locator(".dv-translation-toggle").getAttribute("aria-pressed") === "true", "翻译开关同步");
  let translationRoute: Route | undefined;
  const holdTranslation = async (route: Route) => {
    if (route.request().method() === "POST" && route.request().postDataJSON().method === "translation.request") translationRoute = route;
    else await route.continue();
  };
  await page.route("**/api/dravion/command", holdTranslation);
  await textarea.fill("翻译期间关闭排队必须保留原文"); await textarea.press("Enter");
  await until(() => Boolean(translationRoute), "合成翻译响应等待");
  await menuAction(main, sideID, "toggle-queue");
  await translationRoute!.fulfill({ json: { id: "synthetic-translation", channelID: mainThread, purpose: "prompt-for-ai", state: "completed",
    original: "翻译期间关闭排队必须保留原文", translated: "Keep this draft when queueing is disabled.", from: "zh-CN", to: "en", employeeID: "bot", model: "fixture", createdAt: new Date().toISOString() } });
  await until(async () => await main.locator(".dv-composer-translation-status").count() === 0, "翻译完成");
  assert.equal(await textarea.inputValue(), "翻译期间关闭排队必须保留原文");
  assert.equal(requests.filter(path => path.endsWith("/messages")).length, postsBefore);
  await page.unroute("**/api/dravion/command", holdTranslation);
  await runtime.request("translation.settings", { enabled: false });
  await main.getByRole("button", { name: "开启排队", exact: true }).click();
  await textarea.fill("主聊天独立草稿");
  checks.push("翻译响应返回前关闭排队，完成回调不自动发送，原文仍在输入框");

  const movePath = `**/api/bots/assistant/queue/${sideID}/side-chat`;
  const mainSelectionBefore = runtime.data.ui()["selected:assistant"];
  await page.route(movePath, route => route.fulfill({ status: 409, json: { error: "合成移转失败，原消息未移动" } }));
  await menuAction(main, sideID, "side-chat");
  await until(async () => await queued(main, sideID).getAttribute("aria-busy") !== "true", "侧聊失败恢复");
  assert.equal(runtime.host.engine.work(sideID).state, "queued");
  assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  await page.unroute(movePath);
  let moveRoute: Route | undefined;
  await page.route(movePath, route => { moveRoute = route; });
  await menuAction(main, sideID, "side-chat"); await until(() => Boolean(moveRoute), "移转请求发出");
  assert.equal(await queued(main, sideID).getByRole("button", { name: /删除|Delete/ }).isDisabled(), true);
  await queued(main, sideID).getByRole("button").last().click();
  assert.equal(await page.locator('[role="menu"]:not([aria-hidden="true"]) [data-menu-key="side-chat"]').isDisabled(), true);
  await page.keyboard.press("Escape");
  const committed = await moveRoute!.fetch(), receipt = await committed.json();
  assert.equal(committed.status(), 200); await moveRoute!.abort("failed"); await page.unroute(movePath);
  await queued(main, sideID).waitFor({ state: "hidden" });
  await until(async () => await main.getByRole("button", { name: "重新打开侧聊", exact: true }).isEnabled(), "丢失回执后可恢复");
  await page.reload(); await main.waitFor();
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function(key: string) {
      if (key === "dravion-queue-transfers") {
        Storage.prototype.removeItem = remove;
        throw new Error("合成本地恢复记录清理失败");
      }
      return remove.call(this, key);
    };
  });
  const response = page.waitForResponse(response => response.url().endsWith(`/queue/${sideID}/side-chat`) && response.status() === 200);
  await main.getByRole("button", { name: "重新打开侧聊", exact: true }).click();
  assert.deepEqual(await (await response).json(), receipt);
  const side = page.getByRole("region", { name: "侧边聊天", exact: true });
  await side.waitFor(); await side.locator("textarea").waitFor();
  assert.equal(runtime.data.ui()["selected:assistant"], mainSelectionBefore);
  assert.equal(await main.count(), 1); assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  assert.equal(runtime.host.engine.work(sideID).result.execution, "cancelled");
  assert.equal(calls.length, 1); assert.equal(runtime.host.engine.work(receipt.assignmentId).state, "queued");
  await side.locator("[data-queue-reason]").waitFor();
  assert.ok((await page.locator("body").innerText()).includes("侧聊已打开，但恢复记录未能清理"));
  await page.getByRole("tab", { name: "工作资料", exact: true }).click();
  await side.waitFor({ state: "hidden" });
  const recoveredAgain = page.waitForResponse(response => response.url().endsWith(`/queue/${sideID}/side-chat`) && response.status() === 200);
  await main.getByRole("button", { name: "重新打开侧聊", exact: true }).click();
  assert.deepEqual(await (await recoveredAgain).json(), receipt);
  await side.locator("textarea").waitFor();
  assert.equal(await main.locator("[data-queue-transfer-recovery]").count(), 0);
  await side.locator("textarea").fill("侧聊天独立草稿");
  assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  await page.screenshot({ path: join(output, "side-chat-waiting-light.png"), animations: "disabled" });
  checks.push("移转失败不丢原队列；提交期间禁用冲突操作；服务器已提交而回执丢失时刷新后仍能恢复同一侧聊；本地清理失败仍打开并提示，切去其他侧栏后可重新打开同一会话，主聊天和两侧草稿互不影响");

  hold = false;
  const finishMain = releases.get(calls[0]!.currentAttemptId)!; releases.delete(calls[0]!.currentAttemptId);
  finishMain({ state: "ended", text: "主工作已完成", usage: null });
  await until(settled, "主工作与侧聊完成");
  await until(async () => (await side.innerText()).includes("已完成：移入独立侧聊的工作"), "侧聊回复显示");
  assert.equal(calls.filter(work => work.assignmentID === receipt.assignmentId).length, 1);
  assert.ok(!(await main.innerText()).includes("已完成：移入独立侧聊的工作"));
  await side.locator("textarea").press("Enter");
  await until(async () => (await side.innerText()).includes("已完成：侧聊天独立草稿"), "侧聊可继续发送并接收回复");
  assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  await page.reload(); await side.locator("textarea").waitFor();
  assert.ok((await side.innerText()).includes("已完成：移入独立侧聊的工作"));
  assert.ok((await side.innerText()).includes("已完成：侧聊天独立草稿"));
  assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  checks.push("原调用结束后侧聊只执行一次，回复实时进入右侧；右侧可继续发消息，刷新后恢复完整独立会话");

  await side.locator("textarea").focus(); await page.keyboard.press("Meta+f");
  await until(async () => await side.locator('input[placeholder]').count() === 1, "侧聊快捷键搜索");
  assert.equal(await main.locator('input[placeholder]').count(), 0);
  await page.keyboard.press("Escape");
  assert.equal(await side.isVisible(), true);
  await side.getByRole("button", { name: "关闭侧边聊天", exact: true }).click();
  await until(async () => !await side.isVisible(), "关闭侧聊");
  assert.equal(await textarea.inputValue(), "主聊天独立草稿");
  checks.push("查找快捷键只作用于焦点所在侧聊，Escape先关闭查找，明确关闭按钮退出侧聊并保留主草稿");

  // Stop completion must settle immediately even when the next item stays behind a model-hours gate.
  fixtureNow = new Date(fixtureNow); fixtureNow.setUTCHours(12, 0, 0, 0);
  const closedHours = { connectionID: "fixture", model: "fixture", restrictHours: true, timeZone: "UTC",
    windows: [{ startMinute: 0, endMinute: fixtureNow.getUTCHours() * 60 + fixtureNow.getUTCMinutes() + 1, weekdays: [fixtureNow.getUTCDay() + 1] }] };
  await runtime.request("policy.save", closedHours);
  hold = true; await textarea.fill("下一轮保持运行"); await textarea.press("Enter");
  await until(() => releases.size === 1, "第二轮主任务运行");
  closeWindowOnManualStop = true;
  expectedManualAttempt = [...releases.keys()][0]!;
  const expectedStopWork = calls.find(work => work.currentAttemptId === expectedManualAttempt)!;
  const callsBeforeManualStop = calls.length;
  const blocked = await send("停止后仍等待模型开放");
  const stopResponse = page.waitForResponse(response => response.url().endsWith("/api/bots/assistant/interrupt"));
  await queued(main, blocked.assignmentIDs[0]!).getByRole("button", { name: /停止|Stop/ }).click();
  const stopped = await stopResponse;
  assert.equal(stopped.status(), 200);
  const stopRequest = stopped.request().postDataJSON();
  assert.equal(stopRequest.threadId, mainThread);
  assert.equal(stopRequest.turnId, expectedManualAttempt);
  assert.equal(stopRequest.queueId, blocked.assignmentIDs[0]);
  const stopResult = await stopped.json();
  assert.notEqual(stopResult.outcome, "already-stopped");
  await until(() => releases.size === 0 && runtime.host.engine.works().every(work => work.callState === "idle"), "停止已确认");
  await until(async () => await queued(main, blocked.assignmentIDs[0]!).getAttribute("aria-busy") !== "true", "停止按钮立即结束等待");
  await until(async () => (await queued(main, blocked.assignmentIDs[0]!).innerText()).includes("模型开放时段"), "停止释放目录后更新等待原因");
  assert.ok(!(await main.innerText()).includes("正在停止"));
  assert.equal(closeWindowOnManualStop, false, "停止进程已在关闭时段下完成");
  assert.equal(manualCancelCount, 1);
  assert.equal(requests.filter(request => request === "POST /api/bots/assistant/interrupt").length, 1);
  assert.equal(calls.length, callsBeforeManualStop);
  assert.equal(runtime.host.engine.work(expectedStopWork.assignmentID).result.execution, "cancelled");
  assert.equal(runtime.host.engine.work(blocked.assignmentIDs[0]!).state, "queued");
  assert.equal(runtime.host.engine.work(blocked.assignmentIDs[0]!).callState, "idle");
  await writeFile(join(output, "manual-stop-proof.json"), JSON.stringify({ stopRequest, stopResult, status: stopped.status(), manualCancelCount, callsBeforeManualStop, callsAfterManualStop: calls.length, nextWorkState: "queued", nextCallState: "idle", currentExecution: "cancelled" }, null, 2));
  await page.screenshot({ path: join(output, "queue-stopped-model-hours.png"), animations: "disabled" });
  await queued(main, blocked.assignmentIDs[0]!).getByRole("button", { name: /删除|Delete/ }).click();
  await queued(main, blocked.assignmentIDs[0]!).waitFor({ state: "hidden" });
  checks.push("停止并继续实际停止当前调用，停止成功后立即恢复操作；下一条仍受模型时段限制且显示原因");

  const group = await runtime.request<NativeChannel>("channel.create", { name: "队列验证群", purpose: "隔离群队列验证", leadID: "bot", memberIDs: ["bot"] });
  const groupMove = await send("群待发消息移入侧聊", group.id), groupRemove = await send("群待发消息删除", group.id);
  await page.getByRole("tab", { name: "项目群聊", exact: true }).click();
  await page.locator(`[data-sidebar-group-row="${group.id}"]`).click();
  const groupMain = page.locator(`main[data-chat-thread="${group.id}"]`);
  await queued(groupMain, groupMove.assignmentIDs[0]!).waitFor();
  await queued(groupMain, groupRemove.assignmentIDs[0]!).getByRole("button", { name: /删除|Delete/ }).click();
  await queued(groupMain, groupRemove.assignmentIDs[0]!).waitFor({ state: "hidden" });
  await menuAction(groupMain, groupMove.assignmentIDs[0]!, "side-chat"); await side.locator("textarea").waitFor();
  await queued(groupMain, groupMove.assignmentIDs[0]!).waitFor({ state: "hidden" });
  assert.equal(await groupMain.count(), 1); assert.equal(await groupMain.locator("[data-queue-id]").count(), 0);
  await side.locator("[data-queue-reason]").waitFor();
  hold = false; await runtime.request("policy.save", { ...closedHours, restrictHours: false });
  await until(settled, "群侧聊执行完成");
  await until(async () => (await side.innerText()).includes("已完成：群待发消息移入侧聊"), "群侧聊显示回复");
  assert.equal(await side.locator("[data-queue-id]").count(), 0);
  checks.push("群队列删除和移转实时清除旧条目；右侧保留群成员范围，模型开放后实际完成并清空待发状态");
  const backgrounds = new Map<string, string>();
  for (const [appearance, width, height] of [["light", 1440, 900], ["dark", 1440, 900], ["dark", 800, 640]] as const) {
    await page.emulateMedia({ colorScheme: appearance }); await page.setViewportSize({ width, height });
    await page.reload(); await side.locator("textarea").waitFor();
    await until(async () => page!.locator("#dravion-right-panel").evaluate(element => element.getAnimations().every(animation => animation.playState !== "running")), "侧栏展开动画结束");
    assert.equal(await page.locator("html").getAttribute("data-skin"), appearance === "dark" ? "midnight" : "daylight");
    backgrounds.set(`${appearance}-${width}`, await side.evaluate(element => getComputedStyle(element).backgroundColor));
    const bounds = await side.boundingBox(), close = await side.getByRole("button", { name: "关闭侧边聊天", exact: true }).boundingBox();
    assert.ok(bounds && close && bounds.x >= 0 && bounds.x + bounds.width <= width + 1 && close.x + close.width <= width,
      JSON.stringify({ appearance, width, height, bounds, close }));
    await page.screenshot({ path: join(output, `side-chat-${appearance}-${width}.png`), animations: "disabled" });
  }
  assert.notEqual(backgrounds.get("light-1440"), backgrounds.get("dark-1440"));
  await side.getByRole("button", { name: "在主区域打开会话", exact: true }).click();
  await until(async () => !await side.isVisible(), "在主区域打开后关闭侧聊");
  assert.ok((await page.locator("main[data-chat-thread]").innerText()).includes("已完成：群待发消息移入侧聊"));
  checks.push("黑白主题及800px窄窗口下侧聊和关闭按钮可见，可将会话切至主区域");
  assert.deepEqual(pageErrors, []); assert.deepEqual(blockedRequests, []);
  await writeFile(join(output, "checks.json"), JSON.stringify({ fixture: true, usedRealModel: false, checks, calls: calls.length, pageErrors, blockedRequests, requests }, null, 2) + "\n");
  console.log(JSON.stringify({ checks, calls: calls.length }));
} catch (error) {
  await page?.screenshot({ path: join(output, "failure.png"), animations: "disabled" });
  await writeFile(join(output, "failure.json"), JSON.stringify({ checks, pageErrors, blockedRequests, requests,
    error: error instanceof Error ? error.message : String(error) }, null, 2) + "\n");
  throw error;
} finally {
  hold = false;
  for (const finish of releases.values()) finish({ state: "ended", text: "隔离清理", usage: null });
  releases.clear();
  await browser?.close(); await server?.close(); await runtime.close(); await rm(root, { recursive: true, force: true });
  await writeFile(join(output, "cleanup.json"), JSON.stringify({ browserClosed: !browser?.isConnected(), serverClosed: true, temporaryWorkspaceRemoved: true }) + "\n");
}
