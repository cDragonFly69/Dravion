import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const asset = name => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1360, height: 810 }, deviceScaleFactor: 1.5, offline: true, reducedMotion: "reduce" });
const errors = [];
const remote = [];
const passed = [];
context.on("request", req => { if (/^https?:/.test(req.url())) remote.push(req.url()); });
const page = await context.newPage();
page.on("pageerror", error => errors.push(error.message));
page.on("console", item => { if (item.type() === "error") errors.push(item.text()); });
page.setDefaultTimeout(6000);

async function check(name, fn) {
  await fn();
  passed.push(name);
}
const byButton = name => page.getByRole("button", { name, exact: true });
const editor = page.getByRole("textbox", { name: "给 Codex 发消息", exact: true });
const files = page.getByRole("complementary", { name: "文件侧栏" });
const mainFile = "conversation-tabs-state.ts";
const draft = "回到这个会话后继续写";
async function fits() {
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const locator of [editor, byButton("模型与账号"), byButton("预览发送")]) {
    const box = await locator.boundingBox();
    assert(box && box.width > 0 && box.x >= 0 && box.x + box.width <= page.viewportSize().width + 1);
  }
}
try {
  await page.goto(new URL("./index.html", import.meta.url).href);
  await editor.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await check("项目工作树、Orca 会话与 Dravion 输入区同窗可见", async () => {
    assert(await files.isVisible());
    assert.equal(await page.locator(".branch-card[data-current=true] .branch span").innerText(), "feat/session-tabs");
    assert.equal(await page.locator(".author strong").innerText(), "Codex");
    assert(await page.locator(".user-row .max-w-\\[80\\%\\]").isVisible());
    await fits();
  });
  await page.screenshot({ path: asset("workspace-light.png") });
  await check("会话引用打开真实源码片段，关闭文件恢复输入草稿", async () => {
    await editor.fill(draft);
    await page.locator(".references").getByRole("button", { name: new RegExp(mainFile) }).click();
    const source = await readFile(new URL("../../../../apps/desktop-client/renderer/conversation-tabs-state.ts", import.meta.url), "utf8");
    assert.deepEqual(await page.locator(".source code").allTextContents(), source.trimEnd().split("\n").map(line => line || " "));
    await page.screenshot({ path: asset("file-tab.png") });
    await byButton("关闭文件标签").click();
    assert.equal(await editor.inputValue(), draft);
  });
  await check("不同员工的草稿相互隔离，私人助手可脱离项目打开", async () => {
    await page.locator(".person").filter({ hasText: "Claude" }).click();
    const other = page.getByRole("textbox", { name: "给 Claude 发消息" });
    assert.equal(await other.inputValue(), "");
    await other.fill("给 Claude 的另一条草稿");
    await page.locator(".person").filter({ hasText: "私人助手" }).click();
    assert(await files.getByText("私人会话未关联项目目录。").isVisible());
    await page.locator(".person").filter({ hasText: "Codex" }).click();
    assert.equal(await editor.inputValue(), draft);
    assert.equal(await page.locator(".conversation").count(), 1);
  });
  await check("展开 Orca 工作记录，按文件名查找和返回会话", async () => {
    await page.locator(".work-status").click();
    assert.equal(await page.locator(".work-detail button").count(), 2);
    await page.locator(".work-status").click();
    await files.getByRole("textbox", { name: "查找文件" }).fill(mainFile);
    await files.getByRole("button", { name: new RegExp(mainFile) }).click();
    await byButton("返回会话").click();
    await files.getByRole("textbox", { name: "查找文件" }).fill("");
  });
  await check("现有选择器支持切换示例账号、模型与推理等级", async () => {
    await byButton("模型与账号").click();
    const picker = page.getByRole("dialog", { name: "模型与账号" });
    await picker.getByRole("button", { name: "选择供应商" }).click();
    await picker.locator('[data-source-connection="preview-personal"]').click();
    await picker.getByRole("button", { name: "选择模型" }).click();
    await picker.locator('[data-source-model="gpt-6-astra"]').click();
    const slider = picker.getByRole("slider", { name: "思考等级" });
    await slider.focus();
    await slider.press("Home"); await slider.press("ArrowRight");
    assert.equal(await slider.getAttribute("aria-valuetext"), "Low");
    await page.keyboard.press("Escape");
    assert.match(await byButton("模型与账号").innerText(), /GPT-6-Astra/);
    assert.match(await page.locator(".account-link").innerText(), /个人账号/);
  });
  await check("深色窗口、模型弹层与预览发送提示", async () => {
    await editor.fill("");
    await byButton("切换深色").click();
    await byButton("模型与账号").click();
    await page.getByRole("dialog").getByRole("slider").waitFor();
    await page.mouse.move(1, 1);
    await page.screenshot({ path: asset("model-dark.png") });
    await page.keyboard.press("Escape");
    await editor.fill(draft);
    await byButton("预览发送").click();
    assert(await page.getByRole("status").getByText("此预览未连接执行器，消息保留在草稿中。").isVisible());
    assert.equal(await editor.inputValue(), draft);
  });
  await check("窄窗口可进入员工和文件侧栏、返回会话并使用输入控件", async () => {
    await page.setViewportSize({ width: 560, height: 720 });
    await page.reload(); await editor.waitFor(); await fits();
    await byButton("切换项目侧栏").click();
    await page.locator(".person").filter({ hasText: "Codex" }).click();
    await byButton("切换文件侧栏").click();
    await files.getByRole("button", { name: new RegExp(mainFile) }).click();
    await byButton("返回会话").click();
    await fits();
  });
  assert.deepEqual(errors, [], "browser errors");
  assert.deepEqual(remote, [], "external requests");
  await writeFile(asset("verification.json"), JSON.stringify({ passed, browser: browser.version(), desktop: "1360×810", narrow: "560×720", externalRequests: remote.length, browserErrors: errors }, null, 2) + "\n");
  console.log(`${passed.length} checks passed; no network requests or browser errors.`);
} finally {
  await context.close();
  await browser.close();
}
