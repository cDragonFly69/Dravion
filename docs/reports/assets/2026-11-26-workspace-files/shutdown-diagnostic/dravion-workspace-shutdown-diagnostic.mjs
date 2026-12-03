import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import electron from "/Users/dragonfly/codeproject/Dravion/node_modules/electron/index.js";
import { chromium } from "/Users/dragonfly/codeproject/Dravion/node_modules/playwright/index.mjs";
import { smokeChatBottom } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-chat-bottom.mjs";
import { smokeProjectWorkspace } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-project-workspace.mjs";
import { smokeSidebarAccount, smokeSidebarNavigation } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-sidebar-account.mjs";
import { smokeChatFixes } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-chat-fixes.mjs";
import { smokeCodexLayout } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-codex-layout.mjs";
import { smokeCodexOutput } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-codex-output.mjs";
import { smokeActivityPanel } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-activity-panel.mjs";
import { smokeComposerMotion } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-composer-motion.mjs";
import { smokeClaudeChat } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-claude-chat.mjs";
import { smokeWorkspaceFiles } from "file:///Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-workspace-files.mjs";

assert.equal(process.platform, "darwin", "Window activation smoke requires macOS.");
const root = '/Users/dragonfly/codeproject/Dravion/apps/desktop-client';
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? join(root, ".build/window-lifecycle-smoke"));
const boundsOnly = process.argv.includes("--bounds");
const chatLayout = process.argv.includes("--chat-layout");
const projectWorkspace = process.argv.includes("--project-workspace");
const sidebarAccount = process.argv.includes("--sidebar-account");
const sidebarNavigation = process.argv.includes("--sidebar-navigation");
const chatFixes = process.argv.includes("--chat-fixes");
const codexLayout = process.argv.includes("--codex-layout");
const codexOutput = process.argv.includes("--codex-output");
const activityPanel = process.argv.includes("--activity-panel");
const composerMotion = process.argv.includes("--composer-motion");
const claudeChat = process.argv.includes("--claude-chat");
const workspaceFiles = process.argv.includes("--workspace-files");
assert.ok([boundsOnly, chatLayout, projectWorkspace, sidebarAccount, sidebarNavigation, chatFixes, codexLayout, codexOutput, activityPanel, composerMotion, claudeChat, workspaceFiles].filter(Boolean).length <= 1, "Select one window verification suite.");
await mkdir(output, { recursive: true });
const env = { ...process.env, DRAVION_FIXTURE: "1" };
if (projectWorkspace || sidebarAccount || sidebarNavigation || chatFixes || codexLayout || codexOutput || activityPanel || composerMotion || claudeChat || workspaceFiles) env.DRAVION_WORKSPACE_FIXTURE = "1";
delete env.ELECTRON_RUN_AS_NODE;
delete env.DRAVION_DEV_URL;
const binary = process.env.DRAVION_SMOKE_BINARY ?? electron;
const child = spawn(binary, ["--inspect=0", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
  ...(process.env.DRAVION_SMOKE_BINARY ? [] : [root])], { cwd: root, env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
let logs = "", launchError, inspector, browser, fixtureRoot, nextID = 0, report;
const pending = new Map();
child.on("error", error => { launchError = error; });
for (const stream of [child.stdout, child.stderr]) stream.on("data", data => { logs = (logs + data).slice(-100_000); });
const exited = new Promise(resolve => child.once("exit", (code, signal) => resolve({ code, signal })));
const terminate = () => {
  if (!child.pid) return;
  try { process.kill(-child.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; }
};
let unhandledFailure;
const failUnhandled = error => {
  unhandledFailure = error instanceof Error ? error : new Error(String(error));
  terminate();
};
process.on("unhandledRejection", failUnhandled);
const deadline = setTimeout(() => { console.error("Window lifecycle smoke exceeded 60 seconds."); terminate(); }, 60_000);
async function until(read, accept, label, milliseconds = 10_000) {
  const end = Date.now() + milliseconds;
  do {
    if (launchError) throw launchError;
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("Electron exited: " + logs);
    const value = await read();
    if (accept(value)) return value;
    await delay(60);
  } while (Date.now() < end);
  throw new Error("Timed out: " + label);
}
async function evaluate(body) {
  const id = ++nextID;
  const result = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  inspector.send(JSON.stringify({ id, method: "Runtime.evaluate", params: {
    expression: `(async () => { const {app, BrowserWindow, screen, dialog} = process.getBuiltinModule('module').createRequire(process.execPath)('electron'); const win = BrowserWindow.getAllWindows()[0]; ${body} })()`,
    awaitPromise: true, returnByValue: true,
  } }));
  const response = await result;
  if (response.error || response.result?.exceptionDetails) throw new Error(JSON.stringify(response.error ?? response.result.exceptionDetails));
  return response.result.result.value;
}
const state = () => evaluate("return {hidden:app.isHidden(),visible:win.isVisible(),minimized:win.isMinimized(),focused:win.isFocused(),windowID:win.id,windowCount:BrowserWindow.getAllWindows().length,motion:await win.webContents.executeJavaScript('document.documentElement.dataset.dvMotion'),renderer:await win.webContents.executeJavaScript('({focused:document.hasFocus(),visibility:document.visibilityState,reducedMotion:matchMedia(\"(prefers-reduced-motion: reduce)\").matches})')};");
try {
  const endpoints = await until(() => {
    const node = logs.match(/Debugger listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/)?.[1];
    const renderer = logs.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/[^\s]+)/)?.[1];
    return node && renderer ? { node, renderer } : undefined;
  }, Boolean, "debugger endpoints");
  const origin = new URL(endpoints.renderer).origin.replace("ws:", "http:");
  // Electron exposes its debugger before the first navigation; attaching early can pause startup.
  await until(async () => (await (await fetch(origin + "/json/list")).json())
    .some(target => target.type === "page" && target.url.startsWith("http://127.0.0.1:")), Boolean, "renderer navigation");
  inspector = new WebSocket(endpoints.node);
  inspector.addEventListener("message", event => {
    const response = JSON.parse(event.data);
    const request = pending.get(response.id);
    if (request) { pending.delete(response.id); request.resolve(response); }
  });
  inspector.addEventListener("close", () => {
    for (const request of pending.values()) request.reject(new Error("Inspector disconnected."));
    pending.clear();
  });
  await new Promise((resolve, reject) => { inspector.addEventListener("open", resolve, { once: true }); inspector.addEventListener("error", reject, { once: true }); });
  fixtureRoot = dirname(await evaluate("return app.getPath('userData');"));
  assert.equal(dirname(fixtureRoot), resolve(tmpdir()));
  assert.match(basename(fixtureRoot), /^dravion-universal-preview-[A-Za-z0-9]+$/);
  if (process.argv.includes("--exercise-cleanup")) setTimeout(() => { void Promise.reject(new Error("Window lifecycle cleanup probe")); }, 0);
  await until(() => evaluate("return win.webContents.executeJavaScript(\"document.body.textContent.includes('隔离预览')\");"), Boolean, "fixture renderer");
  await evaluate("app.show(); app.focus({steal:true}); if(win.isMinimized())win.restore(); win.show(); win.focus();");
  const initial = await state();
  const checks = [];
  if (chatLayout || projectWorkspace || sidebarAccount || sidebarNavigation || chatFixes || codexLayout || codexOutput || activityPanel || composerMotion || claudeChat || workspaceFiles) {
    browser = await chromium.connectOverCDP(origin);
    const page = browser.contexts().flatMap(context => context.pages()).find(page => page.url().startsWith("http://127.0.0.1:"));
    assert.ok(page);
    page.setDefaultTimeout(8000);
    const snapshot = () => page.evaluate(async () => {
      const response = await fetch("/api/dravion/snapshot");
      if (!response.ok) throw new Error("Fixture snapshot failed: " + response.status);
      return response.json();
    });
    const resizeWindow = async ({ width, height, zoom = 1 }) => {
      await evaluate(`win.webContents.setZoomFactor(${zoom}); win.setContentSize(${width}, ${height});`);
      await until(() => page.evaluate(() => ({ width: innerWidth, height: innerHeight })),
        size => Math.abs(size.width - width / zoom) <= 1 && Math.abs(size.height - height / zoom) <= 1, "native window resize");
    };
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.stack ?? error.message));
    const capture = async name => {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const png = await evaluate("return (await win.webContents.capturePage()).toPNG().toString('base64');");
      await writeFile(join(output, name), Buffer.from(png, "base64"));
    };
    const labels = workspaceFiles ? await smokeWorkspaceFiles({ page, snapshot, until, output, resizeWindow, evaluate, capture })
      : claudeChat ? await smokeClaudeChat({ page, snapshot, until, output, resizeWindow })
      : composerMotion ? await smokeComposerMotion({ page, snapshot, until, output, resizeWindow, capture })
      : activityPanel ? await smokeActivityPanel({ page, snapshot, until, output, resizeWindow, capture })
      : codexOutput ? await smokeCodexOutput({ page, snapshot, until, output, resizeWindow, capture })
      : codexLayout ? await smokeCodexLayout({ page, snapshot, until, output, resizeWindow, evaluate, capture })
      : chatFixes ? await smokeChatFixes({ page, snapshot, until, output, resizeWindow, evaluate, capture })
      : sidebarNavigation ? await smokeSidebarNavigation({ page, snapshot, output, resizeWindow })
      : sidebarAccount ? await smokeSidebarAccount({ page, snapshot, output, resizeWindow })
      : projectWorkspace ? await smokeProjectWorkspace({ page, snapshot, until, output, evaluate })
      : await smokeChatBottom({ page, snapshot, until, output, resizeWindow, capture });
    for (const label of labels) checks.push({ label, passed: true });
    checks.push({ label: "no renderer exceptions", passed: pageErrors.length === 0, errors: pageErrors });
  } else if (boundsOnly) {
    const measure = () => evaluate("const bounds=win.getBounds(); return {bounds,workArea:screen.getDisplayMatching(bounds).workArea};");
    const fits = ({ bounds: b, workArea: a }) => b.x >= a.x && b.y >= a.y && b.x+b.width <= a.x+a.width && b.y+b.height <= a.y+a.height;
    const launch = await measure();
    checks.push({ label: "launch window fits the display work area", passed: fits(launch), ...launch });
    await evaluate("const b=win.getBounds(),a=screen.getDisplayMatching(b).workArea; win.setBounds({...b,y:a.y+a.height-b.height+120});");
    await delay(400);
    const moved = await measure();
    checks.push({ label: "moving 120px beyond the screen bottom keeps the composer on screen", passed: fits(moved), ...moved });
    const displays = await evaluate("return screen.getAllDisplays().map(display=>({id:display.id,workArea:display.workArea}));");
    for (const display of displays) {
      await evaluate(`const a=${JSON.stringify(display.workArea)}; win.setBounds({x:a.x,y:a.y,width:a.width,height:a.height+120});`);
      await delay(400);
      const resized = await measure();
      checks.push({ label: `oversized window fits display ${display.id}`, passed: fits(resized), ...resized });
    }
  } else {
  async function verify(label, prepare, event) {
    await evaluate("app.show(); app.focus({steal:true}); if(win.isMinimized())win.restore(); win.show(); win.focus();");
    try { await until(state, value => !value.hidden && value.visible && !value.minimized && value.motion === "running", "reset window"); }
    catch (error) { console.error("Window reset state:", JSON.stringify(await state())); throw error; }
    await evaluate(prepare);
    const hidden = await until(state, value => (value.hidden || value.minimized) && value.motion === "paused", "hidden or minimized window stops effects");
    await evaluate(event);
    let restored = true;
    try { await until(state, value => !value.hidden && value.visible && !value.minimized && value.motion === "running", label, 1500); }
    catch (error) { if (error.message !== "Timed out: " + label) throw error; restored = false; }
    const after = await state();
    checks.push({ label, passed: restored && after.windowID === initial.windowID && after.windowCount === initial.windowCount, hidden, after });
  }
  await verify("hidden app reopens on activate", "app.hide();", "app.emit('activate', {}, false);");
  await verify("minimized window restores on activate", "win.minimize();", "app.emit('activate', {}, false);");
  await verify("second instance restores existing window", "win.minimize();", "app.emit('second-instance', {}, [process.execPath], '', {});");
  await verify("widget link restores existing window", "win.minimize();", "app.emit('open-url', {preventDefault(){}}, 'dravion://integrations');");
  const usageVisible = await until(() => evaluate("return win.webContents.executeJavaScript(\"document.body.textContent.includes('额度与用量') && document.body.textContent.includes('Token 消耗')\");"), Boolean, "embedded usage page");
  checks.push({ label: "widget link opens embedded usage", passed: usageVisible });
  }
  await evaluate("app.show(); if(win.isMinimized())win.restore(); win.show();");
  const png = await evaluate("return (await win.webContents.capturePage()).toPNG().toString('base64');");
  await writeFile(join(output, "window.png"), Buffer.from(png, "base64"));
  report = { passed: checks.every(check => check.passed), fixture: true, usedRealModel: false,
    packaged: Boolean(process.env.DRAVION_SMOKE_BINARY), initial, checks };
} catch (error) {
  const failure = unhandledFailure ?? error;
  report = { passed: false, fixture: true, usedRealModel: false, packaged: Boolean(process.env.DRAVION_SMOKE_BINARY), error: failure.stack ?? String(failure) };
  throw failure;
} finally {
  await evaluate("app.on('before-quit', () => { console.error('DIAGNOSTIC before-quit',Date.now()); for(const handle of process._getActiveHandles()) { console.error('DIAGNOSTIC handle',handle.constructor.name,handle.pid,handle.spawnfile); if(handle.constructor.name === 'ChildProcess') handle.once('exit',(code,signal)=>console.error('DIAGNOSTIC child-exit',handle.pid,code,signal,Date.now())); } }); app.on('will-quit',()=>console.error('DIAGNOSTIC will-quit',Date.now())); app.on('quit',()=>console.error('DIAGNOSTIC quit',Date.now()));");
  await browser?.close();
  inspector?.close();
  const shutdownStarted = Date.now();
  let sample;
  const sampleTimer = setTimeout(() => {
    if (child.exitCode === null && child.signalCode === null) {
      sample = new Promise(resolve => {
        const sampler = spawn('/usr/bin/sample', [String(child.pid), '1', '1', '-file', join(output, 'shutdown-sample.txt')], { stdio: 'ignore' });
        sampler.once('exit', resolve);
        sampler.once('error', resolve);
      });
    }
  }, 2000);
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
  const graceful = await Promise.race([exited.then(() => true), delay(25000).then(() => false)]);
  if (!graceful) terminate();
  const exit = await exited;
  const shutdownElapsedMs = Date.now() - shutdownStarted;
  clearTimeout(sampleTimer);
  await sample;
  if (fixtureRoot) await rm(fixtureRoot, { recursive: true, force: true });
  clearTimeout(deadline);
  await writeFile(join(output, "electron.log"), logs);
  if (report) {
    report.cleanup = { graceful, exit, shutdownElapsedMs, removedFixture: Boolean(fixtureRoot), processGroup: child.pid, fixtureRoot };
    await writeFile(join(output, "result.json"), JSON.stringify(report, null, 2) + "\n");
  }
  process.removeListener("unhandledRejection", failUnhandled);
}
console.log(JSON.stringify(report, null, 2));
assert.equal(report?.passed, true, "Window lifecycle checks failed.");
assert.equal(report.cleanup.graceful, true);
assert.deepEqual(report.cleanup.exit, { code: 0, signal: null });
