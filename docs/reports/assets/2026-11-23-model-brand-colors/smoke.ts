import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { WorkspaceRuntime } from "../../../../apps/desktop-client/host/workspace-runtime";
import { startHostServer } from "../../../../apps/desktop-client/host/server";

const repository = resolve(import.meta.dirname, "../../../..");
const renderer = resolve(process.env.DRAVION_SMOKE_RENDERER ?? join(repository, "apps/desktop-client/dist/renderer"));
const preview = process.env.DRAVION_ICON_PREVIEW === "1";
const output = resolve(process.env.DRAVION_SMOKE_OUTPUT ?? join(import.meta.dirname, preview ? "preview" : "browser"));
const root = await realpath(await mkdtemp(join(tmpdir(), "dravion-model-brand-colors-")));
const checks: string[] = [], samples: unknown[] = [], pageErrors: string[] = [], blockedRequests: string[] = [];
let calls = 0;
const runtime = new WorkspaceRuntime({ root, fixture: true, agents: new Map([["codex-cli", {
  async run() { calls++; throw new Error("Brand color validation must not invoke a model"); },
  async cancel() { throw new Error("No fixture model call to cancel"); },
}]]), initialState: {
  version: 2, connections: [{ id: "fixture", name: "隔离连接", kind: "codex-cli", models: ["fixture-model"], apiKind: "openai-compatible",
    baseURL: "", keyEnvironment: "", binaryPath: "", requiresAuth: false, hasSecret: false }],
  roles: [{ id: "bot", name: "Bot", stage: "executor", connectionID: "fixture", model: "fixture-model", prompt: "品牌图标验证", personalAssistant: true,
    enabled: true, color: "blue", effort: "default", contextLimit: 200000, outputLimit: 16000 }],
  projects: [], runs: [], routing: {}, modelPolicies: [], modelAvailability: [],
} });
let browser: Browser | undefined, page: Page | undefined, server: Awaited<ReturnType<typeof startHostServer>> | undefined;
await mkdir(output, { recursive: true });
try {
  await runtime.request("assistant.settings", { employeeID: "bot" });
  const token = randomBytes(24).toString("hex");
  server = await startHostServer({ runtime, root, renderer, token });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  for (const theme of ["daylight", "midnight"] as const) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 840 }, extraHTTPHeaders: { Authorization: "Bearer " + token } });
    await context.addInitScript(skin => localStorage.setItem("omb-skin", skin), theme);
    await context.route("**/*", route => {
      const origin = new URL(route.request().url()).origin;
      if ([server!.origin, "null"].includes(origin)) return route.continue();
      blockedRequests.push(origin); return route.abort();
    });
    page = await context.newPage(); page.setDefaultTimeout(8000); page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto(server.origin);
    const settingsClose = page.getByRole("button", { name: "关闭设置", exact: true });
    if (await settingsClose.isVisible()) await settingsClose.click();
    const model = page.locator('[data-tour="composer"] [data-tour="model"]');
    const picker = page.locator("[data-model-picker-content]");
    await model.click(); await picker.waitFor();
    const tabs = picker.getByRole("tablist", { name: "模型客户端", exact: true });
    const measure = () => picker.evaluate(node => ({
      background: getComputedStyle(node).backgroundColor,
      text: getComputedStyle(node).color,
      tabs: [...node.querySelectorAll<HTMLElement>('[role="tab"]')].map(tab => {
        const icon = tab.querySelector("svg path") ?? tab.querySelector("svg, img")!;
        const image = tab.querySelector("img");
        return { label: tab.getAttribute("aria-label"), fill: getComputedStyle(icon).fill,
          filter: getComputedStyle(icon).filter, imageReady: image ? image.complete && image.naturalWidth > 0 : null,
          tabBackground: getComputedStyle(tab).backgroundColor };
      }),
    }));
    await tabs.locator("img").evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    if (preview) {
      samples.push({ theme, phase: "before", ...await measure() });
      await page.screenshot({ path: join(output, `${theme}-before.png`), animations: "disabled" });
      const changed = await page.evaluate(() => {
        let count = 0;
        const pending: CSSRule[] = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules]);
        while (pending.length) {
          const rule = pending.pop()!;
          if (rule instanceof CSSStyleRule && rule.selectorText.includes(".dv-source-provider-mark")) {
            rule.style.removeProperty("fill"); count++;
          }
          if (rule instanceof CSSStyleRule && rule.selectorText === ".dv-source-client-mark img") {
            rule.style.removeProperty("filter"); count++;
          }
          if ("cssRules" in rule) pending.push(...(rule as CSSGroupingRule).cssRules);
        }
        return count;
      });
      assert.equal(changed, 2, "Only the two model-menu color overrides are removed in preview");
    }
    const colors = await measure();
    assert.equal(colors.tabs.find(tab => tab.label === "Claude CLI")?.fill, "rgb(217, 119, 87)");
    assert.equal(colors.tabs.find(tab => tab.label === "DSH")?.fill, "rgb(87, 134, 254)");
    assert.equal(colors.tabs.find(tab => tab.label === "Codex")?.fill, theme === "daylight" ? "rgb(32, 32, 32)" : "rgb(238, 238, 238)");
    for (const label of ["WorkBuddy", "豆包"]) {
      const icon = colors.tabs.find(tab => tab.label === label);
      assert.equal(icon?.filter, "none"); assert.equal(icon?.imageReady, true);
    }
    assert.equal(colors.background, theme === "daylight" ? "rgb(255, 255, 255)" : "rgb(40, 40, 40)");
    samples.push({ theme, phase: "after", ...colors });
    await page.screenshot({ path: join(output, `${theme}-model-colors.png`), animations: "disabled" });
    await picker.screenshot({ path: join(output, `${theme}-menu.png`), animations: "disabled" });
    checks.push(`${theme}：五个品牌保持原始配色，图片已加载，菜单保留黑白主题`);
    const codex = tabs.getByRole("tab", { name: "Codex", exact: true });
    await codex.focus(); await codex.press("ArrowDown");
    assert.equal(await tabs.getByRole("tab", { name: "DSH", exact: true }).getAttribute("aria-selected"), "true");
    assert.equal(await tabs.getByRole("tab", { name: "DSH", exact: true }).evaluate(node => node === document.activeElement), true);
    await tabs.getByRole("tab", { name: "WorkBuddy", exact: true }).click();
    assert.equal(await tabs.getByRole("tab", { name: "WorkBuddy", exact: true }).getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await tabs.getByRole("tab", { name: "Claude CLI", exact: true }).getAttribute("aria-selected"), "true");
    assert.equal(await tabs.getByRole("tab", { name: "Claude CLI", exact: true }).locator("svg path").evaluate(node => getComputedStyle(node).fill), "rgb(217, 119, 87)");
    await page.keyboard.press("Escape"); await picker.waitFor({ state: "hidden" });
    assert.equal(await model.evaluate(node => node === document.activeElement), true);
    checks.push(`${theme}：鼠标和方向键切换客户端、Home、Escape 与焦点恢复正常`);
    await page.setViewportSize({ width: 760, height: 640 }); await model.click(); await picker.waitFor();
    const bounds = await picker.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 760 && bounds.y + bounds.height <= 640);
    assert.equal(await picker.evaluate(node => node.scrollWidth > node.clientWidth), false);
    await page.screenshot({ path: join(output, `${theme}-narrow.png`), animations: "disabled" });
    checks.push(`${theme}：760×640 菜单与图标无溢出`);
    await context.close(); page = undefined;
  }
  assert.deepEqual(pageErrors, []); assert.deepEqual(blockedRequests, []); assert.equal(calls, 0);
  await writeFile(join(output, "checks.json"), JSON.stringify({ preview, renderer, fixture: true, usedRealModel: false, calls, checks, samples, pageErrors, blockedRequests }, null, 2) + "\n");
  console.log(JSON.stringify({ preview, checks, calls }));
} catch (error) {
  await page?.screenshot({ path: join(output, "failure.png"), animations: "disabled" });
  await writeFile(join(output, "failure.json"), JSON.stringify({ checks, samples, pageErrors, blockedRequests,
    error: error instanceof Error ? error.message : String(error) }, null, 2) + "\n");
  throw error;
} finally {
  await browser?.close(); await server?.close(); await runtime.close(); await rm(root, { recursive: true, force: true });
  await writeFile(join(output, "cleanup.json"), JSON.stringify({ browserClosed: !browser?.isConnected(), serverClosed: true, temporaryWorkspaceRemoved: true }) + "\n");
}
