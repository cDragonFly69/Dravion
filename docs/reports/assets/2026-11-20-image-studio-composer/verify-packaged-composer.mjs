// Reuses the isolated launch, delayed CDP attachment, inspector resize and cleanup pattern
// from apps/desktop-client/scripts/smoke-window-lifecycle.mjs. No user data or model calls.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const { chromium } = createRequire(join(root, "package.json"))("playwright");
const bundle = resolve(process.argv[2]);
const output = resolve(process.argv[3]);
await mkdir(output, { recursive: true });
const sha = value => createHash("sha256").update(value).digest("hex");
const archive = join(bundle, "Contents/Resources/app.asar");
const archiveSHA256 = sha(await readFile(archive));
const env = { ...process.env, DRAVION_FIXTURE: "1", DRAVION_WORKSPACE_FIXTURE: "1" };
delete env.ELECTRON_RUN_AS_NODE; delete env.DRAVION_DEV_URL;
const child = spawn(join(bundle, "Contents/MacOS/Dravion"), ["--inspect=0", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1"],
  { cwd: root, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let logs = "", browser, inspector, fixtureRoot, result, nextID = 0, launchError;
const pending = new Map(), errors = [];
child.on("error", error => { launchError = error; });
for (const stream of [child.stdout, child.stderr]) stream.on("data", data => { logs = (logs + data).slice(-100000); });
const exited = new Promise(resolve => child.once("exit", (code, signal) => resolve({ code, signal })));
const kill = () => { try { process.kill(-child.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; } };
const deadline = setTimeout(kill, 60000);
async function until(read, label) {
  for (let i = 0; i < 160; i++) {
    if (launchError) throw launchError;
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("App exited: " + logs);
    const value = await read(); if (value) return value; await delay(70);
  }
  throw new Error("Timeout: " + label);
}
async function evaluate(body) {
  const id = ++nextID;
  const response = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  inspector.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { awaitPromise: true, returnByValue: true,
    expression: `(async () => { const {app, BrowserWindow} = process.getBuiltinModule('module').createRequire(process.execPath)('electron'); const win = BrowserWindow.getAllWindows()[0]; ${body} })()` } }));
  const answer = await response;
  if (answer.error || answer.result.exceptionDetails) throw new Error(JSON.stringify(answer));
  return answer.result.result.value;
}
const capture = async name => writeFile(join(output, name), Buffer.from(await evaluate("return (await win.webContents.capturePage()).toPNG().toString('base64');"), "base64"));
try {
  const endpoints = await until(() => {
    const node = logs.match(/Debugger listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/)?.[1];
    const renderer = logs.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/)?.[1];
    return node && renderer ? { node, renderer } : null;
  }, "debuggers");
  const origin = new URL(endpoints.renderer).origin.replace("ws:", "http:");
  await until(async () => (await (await fetch(origin + "/json/list")).json()).some(target => target.type === "page" && target.url.startsWith("http://127.0.0.1:")), "navigation");
  inspector = new WebSocket(endpoints.node);
  inspector.addEventListener("message", event => { const response = JSON.parse(event.data), request = pending.get(response.id); if (request) { pending.delete(response.id); request.resolve(response); } });
  inspector.addEventListener("close", () => { for (const request of pending.values()) request.reject(new Error("Inspector closed")); pending.clear(); });
  await new Promise((resolve, reject) => { inspector.addEventListener("open", resolve, { once: true }); inspector.addEventListener("error", reject, { once: true }); });
  fixtureRoot = dirname(await evaluate("return app.getPath('userData');"));
  assert.equal(dirname(fixtureRoot), resolve(tmpdir())); assert.match(fixtureRoot, /dravion-universal-preview-[A-Za-z0-9]+$/);
  browser = await chromium.connectOverCDP(origin);
  const page = await until(() => browser.contexts().flatMap(context => context.pages()).find(page => page.url().startsWith("http://127.0.0.1:")), "page");
  page.setDefaultTimeout(8000); page.on("pageerror", error => errors.push(error.message));
  await page.locator('[data-sidebar-bot-row="engineer"]').waitFor();
  const snapshot = await page.evaluate(async () => (await fetch("/api/dravion/snapshot")).json());
  assert.equal(snapshot.fixture, true); assert.equal(snapshot.authority, "workspace");
  await evaluate("win.setSize(1400, 900); win.center(); win.show(); win.focus();");
  const rail = page.getByRole("navigation", { name: "工作空间快捷导航" });
  await rail.getByRole("button", { name: "生图区", exact: true }).click();
  const studio = page.getByRole("main", { name: "生图区", exact: true });
  await studio.getByRole("heading", { name: "第一张作品，从一句描述开始" }).waitFor();
  assert.equal(await studio.evaluate(node => !!node.closest("dialog")), false);
  assert.equal(await page.locator("dialog:modal").count(), 0);
  await page.mouse.move(1380, 12);
  await capture("workspace-light.png");
  await studio.locator("textarea").fill("保留我的画面描述");
  assert.equal(await studio.getByRole("radio").count(), 0);
  await rail.getByRole("button", { name: "聊天", exact: true }).click();
  assert.equal(await studio.isVisible(), false);
  await rail.getByRole("button", { name: "生图区", exact: true }).click();
  assert.equal(await studio.locator("textarea").inputValue(), "保留我的画面描述");
  assert.equal(await studio.getByRole("radio").count(), 0);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("dravion:open", { detail: "appearance" })));
  await page.getByRole("radio", { name: "深色", exact: true }).click(); await page.keyboard.press("Escape");
  await page.mouse.move(1380, 12);
  await page.waitForFunction(() => document.getAnimations().every(animation =>
    animation.playState !== "running" || !Number.isFinite(animation.effect?.getComputedTiming().endTime)));
  await capture("workspace-dark.png");
  const geometry = [];
  for (const zoom of [1, 1.25]) {
    await evaluate(`win.setSize(900, 640); win.webContents.setZoomFactor(${zoom});`);
    await delay(200);
    const generate = studio.getByRole("button", { name: "开始生成", exact: true });
    await studio.locator("textarea").fill("竖版 9:16，自然光，海边的白色灯塔。\n".repeat(40));
    const box = await generate.evaluate(node => { const b = node.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: innerWidth, height: innerHeight }; });
    assert.ok(box.top >= 0 && box.bottom <= box.height && box.left >= 0 && box.right <= box.width);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const input = await studio.locator("textarea").boundingBox();
    assert.ok(input && input.y >= 0 && input.height <= 133 && input.y + input.height < box.top);
    geometry.push({ zoom, ...box, input });
    await capture(`workspace-small-${zoom}.png`);
    await studio.getByRole("button", { name: "选择生图账号", exact: true }).click();
    const menu = page.getByRole("menu", { name: "生图账号", exact: true });
    await menu.waitFor();
    await menu.evaluate(async node => {
      await Promise.all(node.getAnimations().map(animation => animation.finished));
    });
    const menuBox = await menu.boundingBox();
    assert.ok(menuBox && menuBox.y >= 0 && menuBox.y + menuBox.height <= box.height);
    await capture(`workspace-menu-${zoom}.png`);
    await page.keyboard.press("Escape"); await menu.waitFor({ state: "hidden" });
    assert.equal(await studio.getByRole("button", { name: "选择生图账号" }).evaluate(node => node === document.activeElement), true);
  }
  assert.deepEqual(errors, []);
  assert.equal(sha(await readFile(archive)), archiveSHA256);
  result = { passed: true, fixture: true, realModelCalls: 0, archiveSHA256, geometry,
    checks: ["signed app main content, no modal", "sidebar switching retains prompt, no aspect controls", "light and dark theme", "900×640 native window at 100% and 125%, long composer and account menu visible, Escape refocus", "no renderer exceptions, package unchanged"] };
} finally {
  inspector?.close(); await browser?.close();
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  const status = await Promise.race([exited, delay(5000).then(() => null)]);
  if (!status) kill();
  const exitResult = await exited;
  if (fixtureRoot) await rm(fixtureRoot, { recursive: true, force: true });
  clearTimeout(deadline);
  await writeFile(join(output, "electron.log"), logs);
  await writeFile(join(output, "cleanup.json"), JSON.stringify({ pid: child.pid, exitResult, fixtureRoot, fixtureRemoved: !!fixtureRoot && !existsSync(fixtureRoot) }, null, 2));
  assert.deepEqual(exitResult, { code: 0, signal: null });
}
await writeFile(join(output, "result.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
