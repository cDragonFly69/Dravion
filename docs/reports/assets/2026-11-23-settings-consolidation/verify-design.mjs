import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';

const output = path.dirname(fileURLToPath(import.meta.url));
const source = process.argv[2] || path.join(output, 'settings-consolidation.html');
const result = { kind: 'offline_interactive_design_validation', source, startedAt: new Date().toISOString(), checks: [], screenshots: [], pageErrors: [], networkRequests: [], browserClosed: false };
const fragment = await readFile(source, 'utf8');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const deadline = setTimeout(() => { void browser.close(); }, 55_000);
const check = (name, details) => result.checks.push({ name, passed: true, ...details });
let failure;
try {
  const context = await browser.newContext({ viewport: { width: 1024, height: 900 }, colorScheme: 'light' });
  await context.route('**/*', route => { result.networkRequests.push(route.request().url()); return route.abort(); });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => result.pageErrors.push(error.message));
  await page.evaluate(() => {
    window.__savedStates = [];
    window.openai = { setWidgetState: async state => { window.__savedStates.push(state); } };
  });
  await page.setContent(fragment);
  await page.addStyleTag({ content: 'html { color-scheme:light dark; } body { margin:0; }' });
  const root = page.locator('#dravion-settings-proposal');
  const heading = root.locator('h1');
  assert.equal(await heading.textContent(), '账号与用量');
  check('initial_account_section');
  const sections = { general: '通用', accounts: '账号与用量', integrations: '连接与扩展', translation: '翻译', network: '网络', runtime: '运行与权限', maintenance: '数据与维护' };
  for (const [key, title] of Object.entries(sections)) {
    await root.locator(`[data-section="${key}"]`).click();
    assert.equal(await heading.textContent(), title);
    assert.equal(await root.locator('[aria-current="page"]').count(), 1);
    assert.ok(await root.locator('.ds-row').count() > 0);
    check(`section_${key}`);
  }
  const account = root.getByRole('button', { name: '账号与设置', exact: true });
  const menu = root.getByRole('dialog', { name: '账号菜单' });
  for (const [key, title] of Object.entries({ accounts: '账号与用量', general: '通用', maintenance: '数据与维护' })) {
    await account.click();
    assert.equal(await menu.isVisible(), true);
    await root.locator(`[data-destination="${key}"]`).click();
    assert.equal(await heading.textContent(), title);
    assert.equal(await menu.isVisible(), false);
    check(`account_menu_same_settings_${key}`);
  }
  await account.click();
  await page.keyboard.press('Escape');
  assert.equal(await menu.isVisible(), false);
  assert.equal(await account.evaluate(element => element === document.activeElement), true);
  check('escape_restores_account_focus');
  await account.click();
  await heading.click();
  assert.equal(await menu.isVisible(), false);
  check('click_outside_closes_menu');
  await root.getByRole('button', { name: '返回聊天', exact: true }).click();
  assert.equal(await heading.textContent(), '聊天');
  assert.match(await root.locator('.ds-composer').textContent(), /工作文件夹.*译/s);
  check('return_to_chat_retains_folder_and_translation');
  for (const provider of ['codex', 'claude']) {
    await root.locator(`[data-quota="${provider}"]`).click();
    assert.equal(await heading.textContent(), '账号与用量');
    check(`provider_shortcut_${provider}`);
  }
  for (const name of ['文件', '知识库', '工作流', '生图区', '聊天']) {
    await root.locator(`[data-work="${name}"]`).click();
    assert.equal(await heading.textContent(), name);
    check(`main_navigation_${name}`);
  }
  assert.ok(await page.evaluate(() => window.__savedStates.length) > 0);
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('openai:set_globals', { detail: { globals: { widgetState: { privateContent: { active: { surface: 'settings', section: 'accounts' }, design: { density: 'relaxed', quotaShortcut: false } } } } } })));
  assert.equal(await heading.textContent(), '账号与用量');
  assert.equal(await root.getAttribute('data-density'), 'relaxed');
  assert.equal(await root.locator('[data-destination="accounts"]').getAttribute('hidden'), '');
  check('restores_design_and_navigation_state');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('openai:set_globals', { detail: { globals: { widgetState: { privateContent: { active: { surface: 'settings', section: 'accounts' }, design: { density: 'compact', quotaShortcut: true } } } } } })));
  const screenshot = async name => { await root.screenshot({ path: path.join(output, name) }); result.screenshots.push(name); };
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    for (const width of [1024, 736, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      const geometry = await root.evaluate(element => ({ width: element.clientWidth, scrollWidth: element.scrollWidth, overflowing: Array.from(element.querySelectorAll('*')).filter(child => { const bounds = child.getBoundingClientRect(); return bounds.width && bounds.right > element.getBoundingClientRect().right + 1; }).map(child => child.className) }));
      assert.ok(geometry.scrollWidth <= geometry.width + 1, JSON.stringify({ colorScheme, width, geometry }));
      assert.deepEqual(geometry.overflowing, [], JSON.stringify({ colorScheme, width, geometry }));
      check(`layout_${colorScheme}_${width}`, geometry);
      if (width === 1024) await screenshot(`settings-${colorScheme}.png`);
      if (width === 390 && colorScheme === 'light') await screenshot('settings-mobile.png');
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1024, height: 900 });
  await account.click();
  await screenshot('account-menu.png');
  await page.keyboard.press('Escape');
  await root.getByRole('button', { name: '返回聊天', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 900 });
  assert.ok(await root.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  check('chat_layout_320');
  assert.deepEqual(result.pageErrors, []);
  assert.deepEqual(result.networkRequests, []);
  check('no_javascript_errors_or_network');
} catch (error) {
  failure = error;
  result.failure = { message: error.message, stack: error.stack };
} finally {
  clearTimeout(deadline);
  await browser.close();
  result.browserClosed = !browser.isConnected();
  result.status = failure ? 'failed' : 'passed';
  result.completedAt = new Date().toISOString();
  await writeFile(path.join(output, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
}
console.log(JSON.stringify({ status: result.status, checks: result.checks.length, browserClosed: result.browserClosed, output }));
if (failure) throw failure;
