import { openWorkspacePage } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/account-navigation.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { basename, dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import electron from "/Users/dragonfly/codeproject/Dravion/node_modules/electron/index.js";
import { chromium } from "/Users/dragonfly/codeproject/Dravion/node_modules/playwright/index.mjs";
import { smokeMacFeatures } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-mac-features.mjs";
import { smokeRightPanel } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-right-panel.mjs";
import { smokeAvatarGreetings } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-avatar-greetings.mjs";
import { smokeInteractionEffects } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-interaction-effects.mjs";
import { smokeCharacterAvatars } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-character-avatars.mjs";
import { smokeComposerControls } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-composer-controls.mjs";
import { smokeChatBottom } from "./smoke-background.mjs";
import { smokeRegressionFixes } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-regressions.mjs";
import { smokeWorkspace } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-workspace.mjs";
import { smokeBrowserOverlays } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-browser-overlays.mjs";
import { smokeUiRefinement } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-ui-refinement.mjs";
import { smokeProjectTeam } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-project-team.mjs";
import { smokeBotSkills } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-bot-skills.mjs";
import { smokeProjectCard } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-project-card.mjs";
import { smokeGitHubConnector } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-github-connector.mjs";
import { smokeMessageActions } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-message-actions.mjs";
import { smokeArtifacts } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-artifacts.mjs";
import { smokeToolImages } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-tool-images.mjs";
import { smokeTurnChanges } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-turn-changes.mjs";
import { smokeLocalPlugins } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-local-plugins.mjs";
import { smokeKnowledgeReceipt } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-knowledge-receipt.mjs";
import { smokeExecutionNotices } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-execution-notices.mjs";
import { recordExecutionNotices } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/record-execution-notices.mjs";
import { smokeEmployeeSelection } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-employee-selection.mjs";
import { smokeEmployeeConversations } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-employee-conversations.mjs";
import { smokeEmployeeWorkbench } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-employee-workbench.mjs";
import { localDSHFixtureEnvironment, smokeLocalDSH } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-local-dsh.mjs";
import { smokeDSHPlugins } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-dsh-plugins.mjs";
import { smokeWorkEvidence } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-work-evidence.mjs";
import { smokeLongTask } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-long-task.mjs";
import { smokeWorkspaceAuthority } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-workspace-authority.mjs";
import { smokeModelPicker } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-model-picker.mjs";
import { smokeQueueResponse } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-queue-response.mjs";
import { smokeAppearance } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-appearance.mjs";
import { smokeAccountQuota } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-account-quota.mjs";
import { smokeProviderQuota } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-provider-quota.mjs";
import { smokeInspector } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-inspector.mjs";
import { smokeSettingsConsolidation } from "/Users/dragonfly/codeproject/Dravion/apps/desktop-client/scripts/smoke-settings-consolidation.mjs";

const root = '/Users/dragonfly/codeproject/Dravion/apps/desktop-client';
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? join(root, ".build/electron-smoke"));
const development = process.argv.includes("--dev");
const macFeatures = process.argv.includes("--mac-features");
const rightPanel = process.argv.includes("--right-panel");
const avatarGreetings = process.argv.includes("--avatar-greetings");
const interactionEffects = process.argv.includes("--interaction-effects");
const characterAvatars = process.argv.includes("--character-avatars");
const composerControls = process.argv.includes("--composer-controls");
const modelPicker = process.argv.includes("--model-picker");
const queueResponse = process.argv.includes("--queue-response");
const appearance = process.argv.includes("--appearance");
const accountQuota = process.argv.includes("--account-quota");
const providerQuota = process.argv.includes("--provider-quota");
const inspector = process.argv.includes("--inspector");
const settingsConsolidation = process.argv.includes("--settings-consolidation");
const chatBottom = process.argv.includes("--chat-bottom");
const regressionFixes = process.argv.includes("--regression-fixes");
const workspace = process.argv.includes("--workspace");
const browserOverlays = process.argv.includes("--browser-overlays");
const uiRefinement = process.argv.includes("--ui-refinement");
const projectTeam = process.argv.includes("--project-team");
const botSkills = process.argv.includes("--bot-skills");
const projectCard = process.argv.includes("--project-card");
const githubConnector = process.argv.includes("--github-connector");
const messageActions = process.argv.includes("--message-actions");
const artifacts = process.argv.includes("--artifacts");
const toolImages = process.argv.includes("--tool-images");
const turnChanges = process.argv.includes("--turn-changes");
const localPlugins = process.argv.includes("--local-plugins");
const knowledgeReceipt = process.argv.includes("--knowledge-receipt");
const executionNotices = process.argv.includes("--execution-notices");
const recordExecution = process.argv.includes("--record-execution-notices");
const recordWalkthrough = process.argv.includes("--record-walkthrough");
const employeeSelection = process.argv.includes("--employee-selection");
const employeeConversations = process.argv.includes("--employee-conversations");
const employeeWorkbench = process.argv.includes("--employee-workbench");
const localDSH = process.argv.includes("--local-dsh");
const dshPlugins = process.argv.includes("--dsh-plugins");
const workEvidence = process.argv.includes("--work-evidence");
const workspaceAuthority = process.argv.includes("--workspace-authority");
const longTask = process.argv.includes("--long-task");
if ([macFeatures,avatarGreetings,interactionEffects,characterAvatars,composerControls,modelPicker,queueResponse,appearance,accountQuota,providerQuota,inspector,settingsConsolidation,chatBottom,regressionFixes,workspace,browserOverlays,uiRefinement,projectTeam,botSkills,projectCard,githubConnector,messageActions,artifacts,toolImages,turnChanges,localPlugins,knowledgeReceipt,executionNotices,recordExecution,recordWalkthrough,employeeSelection,employeeConversations,employeeWorkbench,localDSH,dshPlugins,workEvidence,workspaceAuthority,longTask,rightPanel].filter(Boolean).length > 1) throw new Error("每次运行只选择一组专项验收。");
if (localDSH && process.platform !== "darwin") throw new Error("本地 DSH 桌面验收目前仅支持 macOS。");
const ownedPIDs = new Set();
if (development && process.env.DRAVION_SMOKE_BINARY) throw new Error("开发验收与打包验收不能同时指定。");
await mkdir(output, { recursive: true });
const probe = createServer();
probe.listen(0, "127.0.0.1"); await once(probe, "listening");
const port = probe.address().port; await new Promise((done, reject) => probe.close(error => error ? reject(error) : done()));
const binary = development ? process.execPath : process.env.DRAVION_SMOKE_BINARY ?? electron;
const evidenceInputs = [binary, fileURLToPath(import.meta.url), join(root, "scripts/verify-flows.mjs"), join(root, "scripts/account-navigation.mjs")];
if (modelPicker) evidenceInputs.push(join(root, "scripts/smoke-model-picker.mjs"), join(root, "scripts/smoke-composer-controls.mjs"));
if (queueResponse) evidenceInputs.push(join(root, "scripts/smoke-queue-response.mjs"));
if (appearance) evidenceInputs.push(join(root, "scripts/smoke-appearance.mjs"));
if (accountQuota) evidenceInputs.push(join(root, "scripts/smoke-account-quota.mjs"));
if (providerQuota) evidenceInputs.push(join(root, "scripts/smoke-provider-quota.mjs"));
if (settingsConsolidation) evidenceInputs.push(join(root, "scripts/smoke-settings-consolidation.mjs"), join(root, "scripts/smoke-claude-proxy.mjs"), join(root, "scripts/smoke-translation-models.mjs"));
if (inspector) evidenceInputs.push(join(root, "scripts/smoke-inspector.mjs"));
if (avatarGreetings) evidenceInputs.push(join(root, "scripts/smoke-avatar-greetings.mjs"), join(root, "scripts/smoke-emotion-ball.mjs"));
if (characterAvatars) evidenceInputs.push(join(root, "scripts/smoke-character-avatars.mjs"), join(root, "../../assets/avatars/characters/catalog.json"));
if (workspaceAuthority) evidenceInputs.push(join(root, "scripts/smoke-workspace-authority.mjs"));
if (rightPanel) evidenceInputs.push(join(root, "scripts/smoke-right-panel.mjs"));
if (chatBottom) evidenceInputs.push(join(root, "scripts/smoke-chat-bottom.mjs"));
if (longTask) evidenceInputs.push(join(root, "scripts/smoke-long-task.mjs"));
if (localDSH) evidenceInputs.push(join(root, "scripts/smoke-local-dsh.mjs"));
if (employeeConversations) evidenceInputs.push(join(root, "scripts/smoke-employee-conversations.mjs"), join(root, "scripts/smoke-conversation-management.mjs"), join(root, "scripts/smoke-message-actions.mjs"));
if (employeeWorkbench) evidenceInputs.push(join(root, "scripts/smoke-employee-workbench.mjs"));
if (process.env.DRAVION_NATIVE_HOST) evidenceInputs.push(process.env.DRAVION_NATIVE_HOST);
if (!development && !process.env.DRAVION_SMOKE_BINARY) {
  evidenceInputs.push(join(root, "dist/electron/main.cjs"), join(root, "dist/electron/preload.cjs"), join(root, "dist/renderer/index.html"));
  for (const name of await readdir(join(root, "dist/renderer/assets"))) {
    if (/^main-.*\.(js|css)$/.test(name)) evidenceInputs.push(join(root, "dist/renderer/assets", name));
  }
}
const inputFingerprints = await Promise.all(evidenceInputs.map(async path => ({ path,
  sha256: createHash("sha256").update(await readFile(path)).digest("hex") })));
await writeFile(join(output, "runner-inputs.json"), JSON.stringify({ createdAt: new Date().toISOString(),
  command: process.argv, inputs: inputFingerprints }, null, 2) + "\n");
if (process.env.DRAVION_NATIVE_HOST && existsSync(join(root, ".build/native-build.json"))) {
  await writeFile(join(output, "native-build.json"), await readFile(join(root, ".build/native-build.json")));
}
const environment = { ...process.env, DRAVION_FIXTURE: "1" };
if (localDSH) Object.assign(environment, localDSHFixtureEnvironment);
if (workspaceAuthority || rightPanel || queueResponse || settingsConsolidation) environment.DRAVION_WORKSPACE_FIXTURE = "1";
if (knowledgeReceipt) environment.DRAVION_SKILL_TRACE_EVIDENCE = join(output, "knowledge-reply.json");
delete environment.ELECTRON_RUN_AS_NODE; delete environment.DRAVION_DEV_URL;
const flags = [`--remote-debugging-port=${port}`, "--remote-debugging-address=127.0.0.1"];
const child = spawn(binary, development ? [join(root, "scripts/dev.mjs"), ...flags] : [...flags, ...(process.env.DRAVION_SMOKE_BINARY ? [] : [root])],
  { cwd: root, env: environment, stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32" });
let logs = "", startupError, browser, fixtureDirectory, result, exitResult, graceful, businessDataRemoved;
const pageErrors = [];
const consoleErrors = [];
const httpErrors = [];
const httpResponseReads = [];
const HTTP_BODY_TIMEOUT_MS = 2000;
const startedAt = Date.now();
async function recordPhase(phase) {
  await writeFile(join(output, "runner-phase.json"), JSON.stringify({ phase, elapsedMs: Date.now() - startedAt,
    pendingResponses: httpErrors.filter(error => error.body === undefined && error.bodyReadError === undefined) }, null, 2) + "\n");
}
async function readErrorBody(response, failure) {
  let timeout;
  try {
    const result = await Promise.race([
      response.text().then(body => ({ body: body.slice(0, 4000) }), error => ({ bodyReadError: error.message })),
      new Promise(resolve => { timeout = setTimeout(() => resolve({ bodyReadError: `Response body read exceeded ${HTTP_BODY_TIMEOUT_MS}ms` }), HTTP_BODY_TIMEOUT_MS); }),
    ]);
    Object.assign(failure, result);
  } finally { clearTimeout(timeout); }
}
child.on("error", error => { startupError = error; });
for (const stream of [child.stdout, child.stderr]) stream.on("data", data => { logs = (logs + data).slice(-100_000); });
const exited = new Promise(resolve => child.once("exit", (code, signal) => resolve({ code, signal })));
function forceStop() {
  if (!child.pid) return;
  if (process.platform === "win32") spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else { try { process.kill(-child.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; } }
}
const timeLimit = recordWalkthrough ? 720_000 : recordExecution ? 240_000 : 60_000;
const deadline = setTimeout(() => { console.error(`Electron ${recordExecution || recordWalkthrough ? "录制" : "验收"}超过 ${timeLimit / 1000} 秒，终止本次隔离进程组。`); forceStop(); process.exit(1); }, timeLimit);
async function until(read, accept, label) {
  const end = Date.now() + 15_000;
  while (Date.now() < end) {
    if (startupError) throw startupError;
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("客户端意外退出：" + logs);
    const value = await read();
    if (accept(value)) return value;
    await delay(80);
  }
  throw new Error("等待超时：" + label);
}
try {
  await until(async () => {
    try { return (await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(800) })).ok; }
    catch (error) { if (error.cause?.code === "ECONNREFUSED" || error.name === "TimeoutError") return false; throw error; }
  }, value => value, "CDP 启动");
  // Electron exposes CDP before its first window has navigated. Attach only
  // after the application target is ready, so startup isn't paused by CDP.
  await until(async () => {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) });
    if (!response.ok) throw new Error("CDP 页面列表读取失败：" + response.status);
    const targets = await response.json();
    return targets.some(target => target.type === "page" && target.url.startsWith("http://127.0.0.1:"));
  }, Boolean, "应用页面导航");
  browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const page = await until(async () => browser.contexts().flatMap(context => context.pages()).find(page => page.url().startsWith("http://127.0.0.1:")), Boolean, "客户端主窗口");
  page.setDefaultTimeout(8000);
  page.on("pageerror", error => pageErrors.push(error.stack ?? error.message));
  page.on("console", message => {
    if (message.type() === "error" || message.type() === "warning") {
      consoleErrors.push({ type: message.type(), text: message.text(), location: message.location() });
    }
  });
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.origin !== new URL(page.url()).origin || !url.pathname.startsWith("/api/") || response.status() < 400) return;
    const failure = { method: response.request().method(), path: url.pathname, status: response.status(), contentType: response.headers()["content-type"] ?? null };
    httpErrors.push(failure);
    httpResponseReads.push(readErrorBody(response, failure));
  });
  await page.getByText("隔离预览", { exact: true }).waitFor();
  const snapshot = () => page.evaluate(async () => {
    const response = await fetch("/api/dravion/snapshot");
    if (!response.ok) throw new Error("快照读取失败：" + response.status);
    return response.json();
  });
  const initial = await snapshot();
  assert.equal(initial.fixture, true);
  const candidateDirectory = dirname(initial.dataRoot);
  assert.equal(basename(initial.dataRoot), "data");
  assert.equal(await realpath(dirname(candidateDirectory)), await realpath(tmpdir()));
  assert.match(basename(candidateDirectory), /^dravion-universal-preview-[A-Za-z0-9]+$/);
  fixtureDirectory = candidateDirectory;
  let checks;
  if (settingsConsolidation) {
    checks = await smokeSettingsConsolidation({ page, snapshot, until, output });
  } else if (inspector) {
    checks = await smokeInspector({ page, snapshot, until, output });
  } else if (providerQuota) {
    checks = await smokeProviderQuota({ page, snapshot, output });
  } else if (accountQuota) {
    checks = await smokeAccountQuota({ page, snapshot, until, output });
  } else if (rightPanel) {
    checks = await smokeRightPanel({ page, snapshot, until, output, ownedPIDs });
  } else if (workspaceAuthority) {
    checks = await smokeWorkspaceAuthority({ page, snapshot, until, output });
  } else if (queueResponse) {
    checks = await smokeQueueResponse({ page, snapshot, until, output });
  } else if (longTask) {
    checks = await smokeLongTask({ page, snapshot, until, output });
  } else if (dshPlugins) {
    checks = await smokeDSHPlugins({ page, snapshot, until, output });
  } else if (workEvidence) {
    checks = await smokeWorkEvidence({ page, snapshot, until, output });
  } else if (localDSH) {
    checks = await smokeLocalDSH({ page, snapshot, until, output });
  } else if (employeeWorkbench) {
    checks = await smokeEmployeeWorkbench({ page, snapshot, until, output });
  } else if (employeeConversations) {
    checks = await smokeEmployeeConversations({ page, snapshot, until, output });
  } else if (employeeSelection) {
    checks = await smokeEmployeeSelection({ page, snapshot, until, output });
  } else if (recordExecution || recordWalkthrough) {
    checks = await recordExecutionNotices({ page, snapshot, until, output, hostPID: child.pid, ownedPIDs, includeFeatures: recordWalkthrough });
  } else if (executionNotices) {
    checks = await smokeExecutionNotices({ page, snapshot, until, output });
  } else if (knowledgeReceipt) {
    checks = await smokeKnowledgeReceipt({ page, snapshot, until, output });
  } else if (macFeatures) {
    checks = await smokeMacFeatures({ page, snapshot, until, output, ownedPIDs });
  } else if (avatarGreetings) {
    checks = await smokeAvatarGreetings({ page, snapshot, until, output });
  } else if (interactionEffects) {
    checks = await smokeInteractionEffects({ page, snapshot, until, output });
  } else if (characterAvatars) {
    checks = await smokeCharacterAvatars({ page, snapshot, until, output });
  } else if (appearance) {
    checks = await smokeAppearance({ page, snapshot, until, output });
  } else if (modelPicker) {
    checks = await smokeModelPicker({ page, snapshot, until, output });
  } else if (composerControls) {
    checks = await smokeComposerControls({ page, snapshot, until, output });
  } else if (chatBottom) {
    checks = await smokeChatBottom({ page, snapshot, until, output });
  } else if (regressionFixes) {
    checks = await smokeRegressionFixes({ page, snapshot, until, output });
  } else if (workspace) {
    checks = await smokeWorkspace({ page, snapshot, until, output });
  } else if (browserOverlays) {
    checks = await smokeBrowserOverlays({ page, browser, until, output });
  } else if (uiRefinement) {
    checks = await smokeUiRefinement({ page, snapshot, until, output });
  } else if (projectTeam) {
    checks = await smokeProjectTeam({ page, snapshot, until, output });
  } else if (botSkills) {
    checks = await smokeBotSkills({ page, snapshot, until, output });
  } else if (projectCard) {
    checks = await smokeProjectCard({ page, snapshot, until, output });
  } else if (githubConnector) {
    checks = await smokeGitHubConnector({ page, snapshot, output });
  } else if (messageActions) {
    checks = await smokeMessageActions({ page, snapshot, until, output });
  } else if (artifacts) {
    checks = await smokeArtifacts({ page, browser, snapshot, until, output });
  } else if (toolImages) {
    checks = await smokeToolImages({ page, snapshot, until, output });
  } else if (turnChanges) {
    checks = await smokeTurnChanges({ page, snapshot, until, output });
  } else if (localPlugins) {
    checks = await smokeLocalPlugins({ page, browser, snapshot, until, output });
  } else {
  for (const brand of ["claude", "openai", "deepseek", "workbuddy"]) {
    assert.ok(await page.locator(`[data-brand-avatar=${brand}]`).count() > 0, brand + " 已显示");
  }
  assert.ok(await page.locator(".dv-dravion-mascot").count() > 0);
  assert.ok(await page.locator(".dv-brand-avatar img").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0)));
  await page.screenshot({ path: join(output, "packaged-home-light.png") });
  for (let turn = 1; turn <= 2; turn++) {
    const text = `打包验收第 ${turn} 轮`;
    const composer = page.locator("textarea").first();
    await composer.fill(text); await composer.press("Enter");
    await until(snapshot, state => state.assignments.filter(item => item.state === "completed").length === turn, "第 " + turn + " 轮结束");
    await page.getByText(text, { exact: true }).waitFor();
    if (turn === 1) {
      await page.locator('[data-execution-run="tools"] > .dv-execution-run-heading > [data-execution-run-toggle]').first().click();
      const tool = page.locator('[data-testid="tool-activity"]').first();
      await tool.waitFor();
      await tool.locator("summary").click();
      await tool.getByText("hello.txt 已写入并验证", { exact: false }).waitFor();
      await page.screenshot({ path: join(output, "packaged-tool-trace.png") });
      await writeFile(join(output, "tool-trace-snapshot.json"), JSON.stringify(await snapshot(), null, 2) + "\n");
    }
  }
  await page.reload(); await page.getByText("打包验收第 1 轮", { exact: true }).waitFor();
  await page.getByText("打包验收第 2 轮", { exact: true }).waitFor();
  await page.screenshot({ path: join(output, "packaged-chat-light.png") });
  await page.getByRole("button", { name: "打开 Bot 的资料", exact: true }).click();
  await page.getByRole("button", { name: "编辑头像", exact: true }).click();
  await page.getByRole("button", { name: "使用Claude Code头像", exact: true }).click();
  await until(snapshot, state => JSON.stringify(state.ui).includes("claude"), "头像偏好落盘");
  await page.reload();
  await page.getByRole("button", { name: "打开 Bot 的资料", exact: true }).click();
  await page.getByRole("button", { name: "编辑头像", exact: true }).click();
  assert.equal(await page.getByRole("button", { name: "使用Claude Code头像", exact: true }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "使用自定义头像", exact: true }).click();
  assert.equal(await page.locator(".dv-brand-picker-options [aria-pressed=true]").count(), 0);
  await page.getByRole("button", { name: "使用Dravion 助手头像", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "应用设置", exact: true }).click();
  await page.getByRole("radio", { name: "深色", exact: true }).click();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: join(output, "packaged-chat-dark.png") });
  await openWorkspacePage(page);
  const panel = page.getByRole("dialog", { name: "Dravion 功能" });
  await panel.getByRole("button", { name: "员工管理", exact: true }).click();
  const employees = (await snapshot()).employees;
  assert.ok(employees.length > 0);
  assert.equal(await panel.locator(".dv-brand-avatar").count(), employees.length);
  await page.screenshot({ path: join(output, "packaged-employees.png") });
  await panel.getByRole("button", { name: "关闭 Dravion 功能", exact: true }).click();
  await page.getByRole("button", { name: "会话侧栏", exact: true }).click();
  await page.locator("#dravion-right-panel").getByRole("tab", { name: "浏览器", exact: true }).click();
  const browserState = await until(() => page.evaluate(() => window.dravionDesktop.browser({ type: "state" })), state => state.visible && state.tabs.length === 1, "浏览器子视图");
  assert.ok(browserState.scope);
  await page.evaluate(() => window.dravionDesktop.browser({ type: "tabNew" }));
  const tabs = await page.evaluate(() => window.dravionDesktop.browser({ type: "state" }));
  assert.equal(tabs.tabs.length, 2);
  await page.evaluate(id => window.dravionDesktop.browser({ type: "tabClose", tabId: id }), tabs.tabs[1].tabId);
  await page.getByRole("button", { name: "收起侧栏", exact: true }).click();
  checks = ["native startup", "provider avatars", "visible Pi tool trace", "two chat turns", "reload history", "avatar persistence and custom reset", "light and dark themes", "employee avatars", "right-hand browser tabs and close"];
  }
  await recordPhase("suite-complete: reading-desktop-capabilities");
  const permissions = await page.evaluate(() => window.ogb.getCapabilities());
  assert.equal(permissions.host.packaged, Boolean(process.env.DRAVION_SMOKE_BINARY));
  await recordPhase("capabilities-read: collecting-error-bodies");
  await Promise.all(httpResponseReads);
  await writeFile(join(output, "renderer-diagnostics.json"), JSON.stringify({ pageErrors, consoleErrors, httpErrors }, null, 2) + "\n");
  await recordPhase("diagnostics-written");
  assert.deepEqual(pageErrors, []);
  if (dshPlugins || workEvidence || projectTeam || localDSH || workspaceAuthority || employeeConversations || longTask || modelPicker || appearance || accountQuota || providerQuota || inspector || queueResponse || settingsConsolidation) {
    const unexpected = queueResponse ? httpErrors : httpErrors.filter(error => error.status >= 500 && !(error.status === 501
      && error.method === "GET" && (/^\/api\/bots\/[^/]+\/slack-management$/.test(error.path)
        || (inspector && /^\/api\/threads\/[^/]+\/events$/.test(error.path)))));
    assert.deepEqual(unexpected, [], "专项验收不应出现未预期的服务端错误");
    checks.push("no unexpected API server errors");
  }
  result = { result: "passed", platform: process.platform, packaged: permissions.host.packaged, development, fixture: true, usedRealModel: false,
    usedRealDSH: localDSH || dshPlugins, suite: employeeWorkbench ? "employee-workbench" : dshPlugins ? "dsh-plugins" : workEvidence ? "work-evidence" : localDSH ? "local-dsh" : employeeConversations ? "employee-conversations" : employeeSelection ? "employee-selection" : recordWalkthrough ? "record-walkthrough" : recordExecution ? "record-execution-notices" : executionNotices ? "execution-notices" : knowledgeReceipt ? "knowledge-receipt" : macFeatures ? "mac-features" : avatarGreetings ? "avatar-greetings" : interactionEffects ? "interaction-effects" : characterAvatars ? "character-avatars" : composerControls ? "composer-controls" : regressionFixes ? "regression-fixes" : workspace ? "workspace" : browserOverlays ? "browser-overlays" : uiRefinement ? "ui-refinement" : projectTeam ? "project-team" : botSkills ? "bot-skills" : projectCard ? "project-card" : githubConnector ? "github-connector" : messageActions ? "message-actions" : artifacts ? "artifacts" : toolImages ? "tool-images" : turnChanges ? "turn-changes" : localPlugins ? "local-plugins" : "baseline", checks: [...checks, "no renderer exceptions"] };
  if (workspaceAuthority) result.suite = "workspace-authority";
  if (queueResponse) result.suite = "queue-response";
  if (rightPanel) result.suite = "right-panel";
  if (chatBottom) result.suite = "chat-bottom";
  if (longTask) result.suite = "long-task";
  if (modelPicker) result.suite = "model-picker";
  if (appearance) result.suite = "appearance";
  if (accountQuota) result.suite = "account-quota";
  if (providerQuota) result.suite = "provider-quota";
  if (inspector) result.suite = "inspector";
  if (settingsConsolidation) result.suite = "settings-consolidation";
  result.authority = initial.authority ?? "legacy";
} catch (error) {
  const page = browser?.contexts().flatMap(context => context.pages()).find(page => page.url().startsWith("http://127.0.0.1:"));
  if (page && fixtureDirectory) {
    await Promise.all(httpResponseReads);
    await writeFile(join(output, "failure-diagnostics.json"), JSON.stringify({
      error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : String(error),
      pageErrors,
      consoleErrors,
      httpErrors,
    }, null, 2) + "\n");
    const diagnostics = await Promise.allSettled([
      page.screenshot({ path: join(output, "failure.png") }),
      page.evaluate(async () => {
        const terminals = await window.dravionDesktop.terminal({ type: "list" });
        return { error: document.querySelector(".dv-terminal-error")?.textContent,
          focus: document.activeElement?.className,
          terminals: await Promise.all(terminals.map(terminal => window.dravionDesktop.terminal({ type: "replay", id: terminal.id }))) };
      }).then(value => writeFile(join(output, "failure-state.json"), JSON.stringify(value, null, 2) + "\n")),
    ]);
    for (const result of diagnostics) if (result.status === "rejected") console.error("验收诊断保存失败：", result.reason);
  }
  throw error;
} finally {
  try { await recordPhase("closing-isolated-browser"); if (browser) await browser.close(); }
  finally {
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGTERM");
    graceful = await Promise.race([exited.then(() => true), delay(5000).then(() => false)]);
    if (!graceful) forceStop();
    exitResult = await exited;
    if (fixtureDirectory) {
      businessDataRemoved = !existsSync(join(fixtureDirectory, "data"));
      // Chromium may flush shell caches after Electron's quit event. Cleanup
      // belongs after process exit, when no child can recreate those files.
      await rm(fixtureDirectory, { recursive: true, force: true });
    }
    await writeFile(join(output, "electron.log"), logs);
    await writeFile(join(output, "fixture-cleanup.json"), JSON.stringify({ fixtureDirectory, pid: child.pid, debuggingPort: port,
      graceful, exitResult, businessDataRemoved, fixtureRemoved: fixtureDirectory ? !existsSync(fixtureDirectory) : null,
      ownedTerminalPIDs: [...ownedPIDs] }, null, 2) + "\n");
    clearTimeout(deadline);
  }
}
assert.equal(graceful, true, "客户端应正常退出，无需强制终止");
assert.deepEqual(exitResult, { code: 0, signal: null });
assert.equal(businessDataRemoved, true, "隔离宿主关闭后应清理本次业务数据");
assert.ok(!existsSync(fixtureDirectory), "验收结束后应清理本次临时缓存");
for (const pid of ownedPIDs) assert.throws(() => process.kill(pid, 0), { code: "ESRCH" }, "退出后应回收本次终端及其子进程");
if (ownedPIDs.size) result.checks.push("all owned PTY shells and foreground/background jobs exited");
result.checks.push("process exit and fixture cleanup");
for (const input of inputFingerprints) {
  assert.equal(createHash("sha256").update(await readFile(input.path)).digest("hex"), input.sha256, "验收期间输入发生变化：" + input.path);
}
result.checks.push("runner and executable fingerprints unchanged during verification");
await writeFile(join(output, "result.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
