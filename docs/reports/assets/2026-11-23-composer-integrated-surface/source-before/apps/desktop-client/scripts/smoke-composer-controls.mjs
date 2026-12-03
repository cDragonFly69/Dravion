import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";

const MAX_REDUCED_MOTION_SECONDS = 0.00001;

export async function seedSources(initial) {
  assert.equal(initial.fixture, true);
  const home = join(initial.dataRoot, "fixture-home");
  await mkdir(join(home, ".cc-switch"), { recursive: true });
  const directories = new Map([
    ["first", [{ id: "shared", display_name: "Shared Model" }, { id: "remote-only", display_name: "供应商新增模型" }]],
    ["second", [{ id: "shared", display_name: "Shared Model" }, { id: "second-only", display_name: "第二供应商模型" }]],
    ["claude-fixture", [{ id: "claude-opus-5-5" }, { id: "claude-sonnet-5-5" }, { id: "claude-haiku-5-5" }]],
  ]);
  const requests = [];
  const server = createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1"), provider = url.pathname.match(/^\/([^/]+)\/v1\/models$/)?.[1];
    const authorized = request.headers.authorization === `Bearer fixture-not-a-real-credential-${provider}`;
    requests.push({ method: request.method, path: url.pathname, provider, authorized, cursor: url.searchParams.get("after_id") });
    response.setHeader("Content-Type", "application/json");
    if (request.method !== "GET" || !provider || !directories.has(provider)) { response.writeHead(404); response.end("{}"); return; }
    if (!authorized) { response.writeHead(401); response.end("{}"); return; }
    const models = directories.get(provider), cursor = url.searchParams.get("after_id");
    const start = cursor ? models.findIndex(model => model.id === cursor) + 1 : 0;
    if (cursor && start === 0) { response.writeHead(400); response.end("{}"); return; }
    const data = models.slice(start, start + 12), has_more = start + data.length < models.length;
    response.end(JSON.stringify({ data, has_more, ...(has_more ? { last_id: data.at(-1).id } : {}) }));
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const close = async () => { await new Promise((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeAllConnections(); }); };
  try {
  const database = new DatabaseSync(join(home, ".cc-switch/cc-switch.db"));
  try {
    database.exec("CREATE TABLE providers (id TEXT, app_type TEXT, name TEXT, settings_config TEXT, is_current INTEGER, sort_index INTEGER, created_at INTEGER)");
    const insert = database.prepare("INSERT INTO providers VALUES (?, ?, ?, ?, ?, ?, 1)");
    for (const [id, name, levels, current] of [["first", "默认供应商", ["low", "high"], 1], ["second", "研究供应商", ["ultra"], 0]]) {
      insert.run(id, "codex", name, JSON.stringify({
        auth: { OPENAI_API_KEY: `fixture-not-a-real-credential-${id}` },
        config: `model = "shared"\nmodel_provider = "fixture"\n[model_providers.fixture]\nbase_url = "${origin}/${id}/v1"\nwire_api = "responses"\n`,
        modelCatalog: { models: [{ model: "shared", displayName: "Shared Model", reasoningLevels: levels }] },
      }), current, current ? 0 : 1);
    }
    insert.run("claude-fixture", "claude", "Claude 工作供应商", JSON.stringify({
      env: { ANTHROPIC_BASE_URL: `${origin}/claude-fixture/v1`, ANTHROPIC_AUTH_TOKEN: "fixture-not-a-real-credential-claude-fixture", ANTHROPIC_MODEL: "claude-opus-5-5" },
      modelCatalog: { models: [{ model: "claude-opus-5-5", reasoningLevels: ["high", "max"] }] },
    }), 1, 0);
  } finally { database.close(); }
  await mkdir(join(home, ".dsh/profiles/headless"), { recursive: true });
  await writeFile(join(home, ".dsh/profiles/headless/cordis.patch.yml"),
    "- id: llm-pi-ai\n  config:\n    providers:\n      fixture-deepseek:\n        models:\n          - id: flash\n            name: DeepSeek V4.1 Flash\n");
  await mkdir(join(home, ".dsh/profiles/desktop"), { recursive: true });
  await writeFile(join(home, ".dsh/profiles/desktop/cordis.patch.yml"),
    "- id: llm-pi-ai\n  config:\n    providers:\n      desktop-only:\n        models:\n          - id: deepseek-v4-pro\n            name: DeepSeek V4 Pro\n          - id: deepseek-v4-flash\n            name: DeepSeek V4 Flash\n");
  await writeFile(join(home, "workbuddy-product.json"), JSON.stringify({ agents: [{ name: "cli", models: ["deepseek-flash", "auto"] }] }));
  const nativePath = join(home, "source-codex.py");
  await writeFile(nativePath, `#!/usr/bin/env python3
import json, sys
levels = ['ultra'] if '/second/v1' in ' '.join(sys.argv) else ['low', 'high']
for line in sys.stdin:
    request = json.loads(line)
    method = request.get('method')
    if method == 'initialize': result = {}
    elif method == 'initialized': continue
    elif method == 'model/list': result = {'data': [{'model': 'shared', 'supportedReasoningEfforts': [{'reasoningEffort': value} for value in levels]}], 'nextCursor': None}
    else: raise RuntimeError('Metadata fixture cannot execute models')
    print(json.dumps({'id': request['id'], 'result': result}), flush=True)
`, { mode: 0o700 });
  return { home, origin, nativePath, directories, requests, close };
  } catch (error) { await close(); throw error; }
}

export async function smokeComposerControls({ page, snapshot, until, output }) {
  const initial = await snapshot();
  const seeded = await seedSources(initial), { home } = seeded;
  try {
  const checks = [];
  const modelRows = [];
  const command = (method, params) => page.evaluate(async ({ method, params }) => {
    const response = await fetch("/api/dravion/command", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ method, params }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Command failed: " + response.status);
    return result;
  }, { method, params });
  const privateRole = initial.state.roles.find(role => role.personalAssistant);
  assert.ok(privateRole);
  const codex = initial.state.connections.find(connection => connection.id === "codex"); assert.ok(codex);
  await command("connection.save", { connection: { ...codex, binaryPath: seeded.nativePath, transport: "cli" } });
  await command("role.patch", { id: privateRole.id, patch: { connectionID: "codex", ccSwitchProviderID: null, model: "shared", effort: "default" } });
  await command("assistant.settings", { employeeID: privateRole.id, projectID: initial.state.projects[0].id });
  await until(snapshot, state => state.assistant.settings.employeeID === privateRole.id, "私人 Bot");
  const composer = page.locator('[data-tour="composer"]').first();
  const actions = composer.locator("[data-composer-actions]");
  const model = composer.locator('[data-tour="model"]');
  const effort = composer.getByRole("button", { name: "选择思考等级", exact: true });
  const textarea = composer.locator("textarea");
  const capture = name => page.screenshot({ path: join(output, name), animations: "disabled" });
  const picker = page.locator("[data-model-picker-content]");
  const sources = page.locator("[data-model-sources]");
  const open = async () => { await model.click(); await sources.waitFor(); };
  const theme = async name => {
    await page.getByRole("button", { name: "应用设置", exact: true }).click();
    await page.getByRole("radio", { name, exact: true }).click(); await page.keyboard.press("Escape");
  };
  const checkLongModels = async appearance => {
    await sources.getByRole("tab", { name: "DSH", exact: true }).click();
    await sources.getByRole("button", { name: "desktop-only", exact: false }).click();
    const rows = await sources.locator('[data-source-model^="desktop-only/"]').evaluateAll(elements => elements.map(element => {
      const label = element.querySelector("span"), bounds = label.getBoundingClientRect();
      return { text: label.textContent, width: bounds.width, height: bounds.height,
        rowWidth: element.getBoundingClientRect().width, overflow: element.scrollWidth > element.clientWidth };
    }));
    modelRows.push({ appearance, rows });
    await capture(`composer-dsh-long-models-${appearance}.png`);
    assert.equal(rows.length, 2);
    for (const row of rows) {
      assert.ok(row.width >= 180 && row.height < 100, JSON.stringify(row));
      assert.equal(row.overflow, false);
    }
  };
  await model.waitFor(); await effort.waitFor();
  assert.equal(await page.locator('[data-chathead-controls] [data-tour="model"]').count(), 0);
  assert.equal(await actions.locator('[data-tour="model"]').count(), 1);
  const geometry = await composer.evaluate(element => {
    const shell = element.getBoundingClientRect();
    const input = element.querySelector("textarea").getBoundingClientRect();
    const tools = element.querySelector("[data-composer-tools]").getBoundingClientRect();
    const actions = element.querySelector("[data-composer-actions]").getBoundingClientRect();
    return { height: shell.height, radius: getComputedStyle(element).borderRadius, inputTop: input.top, inputBottom: input.bottom,
      toolsTop: tools.top, actionsTop: actions.top, toolsLeft: tools.left, actionsLeft: actions.left };
  });
  assert.ok(geometry.height >= 100 && geometry.height <= 112, JSON.stringify(geometry));
  assert.equal(geometry.radius, "22px");
  assert.ok(geometry.inputBottom <= geometry.toolsTop && geometry.inputBottom <= geometry.actionsTop);
  assert.ok(geometry.toolsLeft < geometry.actionsLeft);
  await capture("composer-controls-light.png");
  checks.push("default composer is a 100px-class rounded rectangle, with text above attachment/permission and model/send controls");

  await open();
  assert.deepEqual(await sources.getByRole("tab").allTextContents(), ["Claude CLI", "Codex", "DSH", "WorkBuddy", "豆包", "Pi API", "DeepSeek API"]);
  await sources.getByRole("tab", { name: "Codex", exact: true }).click();
  await sources.getByRole("button", { name: "默认供应商", exact: false }).click();
  await sources.locator('[data-source-provider="first"][data-source-model="shared"]').click();
  await sources.getByLabel("思考等级", { exact: true }).selectOption("high");
  await sources.getByRole("button", { name: "应用选择", exact: true }).click();
  await picker.waitFor({ state: "hidden" });
  await until(snapshot, state => state.state.roles.find(role => role.id === privateRole.id)?.ccSwitchProviderID === "first", "供应商保存");
  await open();
  await sources.getByRole("button", { name: "研究供应商", exact: false }).click();
  await sources.locator('[data-source-provider="second"][data-source-model="shared"]').click();
  assert.ok(await sources.getByRole("button", { name: "应用选择", exact: true }).isDisabled());
  assert.match(await sources.getByRole("alert").innerText(), /high/);
  await sources.getByLabel("思考等级", { exact: true }).selectOption("ultra");
  await capture("composer-model-menu-light.png");
  await sources.getByRole("button", { name: "应用选择", exact: true }).click();
  await until(snapshot, state => state.state.roles.find(role => role.id === privateRole.id)?.ccSwitchProviderID === "second", "第二供应商保存");
  assert.match(await effort.innerText(), /ultra/);
  checks.push("same-named models stay scoped to their CCS provider; switching providers requires an explicit compatible effort");

  await page.reload(); await model.waitFor();
  await until(snapshot, state => state.state.roles.find(role => role.id === privateRole.id)?.effort === "ultra", "重载恢复等级");
  assert.match(await effort.innerText(), /ultra/);
  const refused = await page.evaluate(async () => {
    const response = await fetch("/api/bots/assistant", { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelSelection: { instanceId: "codex", providerId: "deleted-provider", model: "shared", effort: "ultra" } }) });
    return { ok: response.ok, body: await response.json() };
  });
  assert.equal(refused.ok, false);
  assert.match(refused.body.error, initial.authority === "workspace" ? /没有可验证的模型目录/ : /不存在/);
  const persisted = (await snapshot()).state.roles.find(role => role.id === privateRole.id);
  assert.equal(persisted.ccSwitchProviderID, "second"); assert.equal(persisted.effort, "ultra");
  assert.equal(persisted.personalAssistant, true);
  const database = new DatabaseSync(join(home, ".cc-switch/cc-switch.db"), { readOnly: true });
  try { assert.equal(database.prepare("SELECT id FROM providers WHERE app_type = ? AND is_current = ?").get("codex", 1).id, "first"); }
  finally { database.close(); }
  checks.push("reload restores provider/model/effort, invalid native saves preserve the old selection, and CCS global selection never changes");

  await open(); await sources.getByRole("tab", { name: "DSH", exact: true }).click();
  await sources.getByRole("button", { name: "fixture-deepseek", exact: false }).click();
  assert.equal(await sources.locator('[data-source-model="fixture-deepseek/flash"]').isEnabled(), true);
  await checkLongModels("light");
  await sources.getByRole("tab", { name: "WorkBuddy", exact: true }).click();
  await sources.getByRole("button", { name: "WorkBuddy 模型目录", exact: false }).click();
  assert.equal(await sources.locator('[data-source-model="deepseek-flash"]').isDisabled(), true);
  assert.match(await sources.innerText(), /未提供模型切换参数/);
  await capture("composer-workbuddy-limit.png");
  await sources.getByRole("tab", { name: "豆包", exact: true }).click();
  assert.match(await sources.innerText(), /尚未添加|绑定对话/);
  await page.keyboard.press("Escape"); await picker.waitFor({ state: "hidden" });
  checks.push("DSH headless providers are selectable; unverified WorkBuddy/Doubao controls are not presented as working switches");

  await theme("深色"); await capture("composer-controls-dark.png");
  await open(); await sources.getByRole("button", { name: "研究供应商", exact: false }).click();
  await capture("composer-model-menu-dark.png");
  await checkLongModels("dark"); await page.keyboard.press("Escape");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const transition = await composer.evaluate(element => getComputedStyle(element).transitionDuration);
  assert.ok(transition.split(",").every(value => Number.parseFloat(value) <= MAX_REDUCED_MOTION_SECONDS));
  await page.setViewportSize({ width: 980, height: 760 });
  await textarea.fill("需要保留的长草稿\n继续补充约束\n附件和权限仍在输入框里\n切换模型不清空文字");
  await composer.locator('input[type="file"]').setInputFiles({ name: "fixture-note.txt", mimeType: "text/plain", buffer: Buffer.from("isolated attachment") });
  assert.ok((await composer.boundingBox()).height > geometry.height);
  assert.equal(await composer.evaluate(element => element.scrollWidth <= element.clientWidth), true);
  const bounds = await actions.boundingBox(), shell = await composer.boundingBox();
  assert.ok(bounds.x >= shell.x && bounds.x + bounds.width <= shell.x + shell.width + 1);
  await capture("composer-narrow-draft-dark.png");
  await open(); await checkLongModels("narrow-dark"); await page.keyboard.press("Escape");
  assert.match(await textarea.inputValue(), /需要保留的长草稿/);
  checks.push("dark/light, reduced motion, narrow layout, long drafts, attachments and Escape preserve the existing composer behavior");

  await open(); await sources.getByRole("tab", { name: "Pi API", exact: true }).click();
  await sources.getByRole("button", { name: "研究供应商", exact: false }).click();
  await sources.locator('[data-source-provider="second"][data-source-model="shared"]').click();
  await sources.getByLabel("思考等级", { exact: true }).selectOption("default");
  assert.deepEqual(await sources.getByLabel("思考等级", { exact: true }).locator("option").allTextContents(), ["默认"]);
  await sources.getByRole("button", { name: "应用选择", exact: true }).click();
  await until(snapshot, state => {
    const role = state.state.roles.find(role => role.id === privateRole.id);
    return role?.connectionID === "pi" && role.ccSwitchProviderID === "second" && role.model === "shared" && role.effort === "default";
  }, "Pi 固定供应商保存");
  await page.reload(); await model.waitFor(); await open();
  assert.equal(await sources.getByRole("tab", { name: "Pi API", exact: true }).getAttribute("aria-selected"), "true");
  assert.equal(await sources.locator('[data-source-provider="second"][data-source-model="shared"]').getAttribute("aria-pressed"), "true");
  const piDatabase = new DatabaseSync(join(home, ".cc-switch/cc-switch.db"), { readOnly: true });
  try { assert.equal(piDatabase.prepare("SELECT id FROM providers WHERE app_type = ? AND is_current = ?").get("codex", 1).id, "first"); }
  finally { piDatabase.close(); }
  await capture("composer-pi-provider-persisted.png"); await page.keyboard.press("Escape");
  checks.push("Pi pins a CCS provider across reload with default effort only and never changes CCS global selection");
  checks.push("long DSH model names and unavailable reasons remain horizontal and readable in light, dark and narrow menus");
  await writeFile(join(output, "composer-controls-checks.json"), JSON.stringify({ result: "passed", fixture: true, usedRealModel: false, geometry, modelRows, checks }, null, 2) + "\n");
  return checks;
  } finally { await seeded.close(); }
}
