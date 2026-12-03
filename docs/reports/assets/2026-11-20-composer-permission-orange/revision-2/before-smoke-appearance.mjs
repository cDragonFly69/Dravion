import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

const SKINS = ["midnight", "atelier", "foundry", "lagoon", "graphite", "linen", "dusk", "daylight", "meadow", "pop", "halloween", "diwali", "aurora"];
const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255)
  .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);

export async function smokeAppearance({ page, snapshot, until, output }) {
  assert.equal((await snapshot()).fixture, true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const metrics = [];
  const dialog = page.getByRole("dialog", { name: "Dravion 功能", exact: true });
  const appearance = dialog.getByRole("region", { name: "外观与主题", exact: true });
  const radio = name => appearance.getByRole("radio", { name, exact: true });
  const card = skin => appearance.locator(`button:has([data-skin-preview][data-skin="${skin}"])`);
  const skin = () => page.locator("html").getAttribute("data-skin");
  const choice = () => page.evaluate(() => localStorage.getItem("omb-skin"));
  const close = () => dialog.getByRole("button", { name: "关闭 Dravion 功能", exact: true }).click();
  const fromSettings = async () => {
    await page.locator('[data-rail-id="settings"]').click();
    await dialog.getByRole("navigation", { name: "Dravion 功能导航" }).getByRole("button", { name: "外观与主题", exact: true }).click();
    await appearance.waitFor();
  };
  const fromMenu = async () => {
    await page.getByRole("button", { name: "Dravion 功能与版本", exact: true }).click();
    await page.getByRole("menuitem", { name: "外观与主题", exact: true }).click();
    await appearance.waitFor();
  };
  await page.setViewportSize({ width: 1440, height: 960 });
  await fromSettings();
  assert.equal(await card("daylight").count(), 1);
  assert.match(await card("daylight").innerText(), /日光/);
  assert.match(await card("atelier").innerText(), /暖纸/);
  await radio("浅色").click();
  await radio("浅色").press("ArrowRight");
  assert.equal(await radio("深色").getAttribute("aria-checked"), "true");
  assert.equal(await radio("深色").evaluate(node => node === document.activeElement), true);
  await radio("深色").press("Home");
  assert.equal(await choice(), "system");
  for (const [scheme, expected] of [["dark", "midnight"], ["light", "daylight"]]) {
    await page.emulateMedia({ colorScheme: scheme });
    await until(skin, value => value === expected, "系统外观同步");
    await until(() => card(expected).getAttribute("aria-pressed"), value => value === "true", "系统外观同步色卡");
    assert.equal(await radio("跟随系统").getAttribute("aria-checked"), "true");
    assert.equal(await choice(), "system");
    await page.screenshot({ path: join(output, `appearance-${scheme}.png`), animations: "disabled" });
  }
  for (const id of SKINS) {
    await card(id).click();
    assert.equal(await skin(), id);
    assert.equal(await choice(), id);
    assert.equal(await card(id).getAttribute("aria-pressed"), "true");
    assert.equal(await appearance.locator('button[aria-pressed="true"]:has([data-skin-preview])').count(), 1);
  }
  await card("atelier").click();
  await page.emulateMedia({ colorScheme: "dark" });
  assert.equal(await skin(), "atelier");
  await page.reload(); await page.getByText("隔离预览", { exact: true }).waitFor();
  await fromMenu();
  assert.equal(await skin(), "atelier"); assert.equal(await choice(), "atelier");
  assert.equal(await card("atelier").getAttribute("aria-pressed"), "true");
  await page.screenshot({ path: join(output, "appearance-custom-restored.png"), animations: "disabled" });
  await close();
  await page.getByRole("button", { name: "应用设置", exact: true }).click();
  await page.getByRole("radio", { name: "深色", exact: true }).click(); await page.keyboard.press("Escape");
  await fromSettings(); assert.equal(await radio("深色").getAttribute("aria-checked"), "true");
  for (const [name, expected, expectedColor] of [["浅色", "daylight", "rgb(168, 86, 16)"], ["深色", "midnight", "rgb(255, 168, 92)"]]) {
    await page.setViewportSize({ width: 1440, height: 960 });
    await radio(name).click(); await close(); await page.mouse.move(1, 1);
    const composer = page.locator('[data-tour="composer"]').first();
    const chip = composer.locator('[data-approval-chip="full"]');
    await chip.waitFor();
    const colors = await chip.evaluate(node => {
      const composer = node.closest('[data-tour="composer"]'), style = getComputedStyle(node);
      return { label: node.textContent, color: style.color, iconColor: getComputedStyle(node.querySelector("svg")).color,
        fill: style.backgroundColor, background: getComputedStyle(composer).backgroundColor };
    });
    assert.equal(colors.label, "完全访问"); assert.equal(colors.fill, "rgba(0, 0, 0, 0)");
    assert.equal(colors.color, expectedColor); assert.equal(colors.iconColor, expectedColor);
    const a = luminance(colors.color), b = luminance(colors.background), contrast = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    assert.ok(contrast >= 4.5, `${name}: ${contrast}, ${JSON.stringify(colors)}`);
    assert.equal(await skin(), expected);
    metrics.push({ name, ...colors, contrast });
    await composer.screenshot({ path: join(output, `permission-${expected}.png`), animations: "disabled" });
    const trigger = composer.locator('button:has([data-approval-chip="full"])');
    const interactionColors = {};
    await chip.hover();
    interactionColors.hover = await chip.evaluate(node => getComputedStyle(node).color);
    await trigger.click();
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    interactionColors.expanded = await chip.evaluate(node => getComputedStyle(node).color);
    for (const color of Object.values(interactionColors)) assert.equal(color, expectedColor);
    await page.keyboard.press("Escape");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    metrics.push({ name, interactionColors });
    await page.setViewportSize({ width: 900, height: 640 });
    await fromSettings();
    await card("aurora").scrollIntoViewIfNeeded();
    const geometry = await card("aurora").evaluate(node => {
      const box = node.getBoundingClientRect(), content = node.closest(".dv-content");
      return { hit: node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)), bottom: box.bottom,
        viewport: innerHeight, overflow: content.scrollWidth > content.clientWidth };
    });
    assert.equal(geometry.hit, true); assert.equal(geometry.overflow, false); assert.ok(geometry.bottom < geometry.viewport);
    await radio(name).scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(output, `appearance-small-${expected}.png`), animations: "disabled" });
    metrics.push({ name, geometry });
  }
  await radio("跟随系统").click(); await close();
  await page.reload(); await fromSettings();
  assert.equal(await radio("跟随系统").getAttribute("aria-checked"), "true");
  await page.emulateMedia({ colorScheme: "light" });
  await until(() => card("daylight").getAttribute("aria-pressed"), value => value === "true", "重开后系统跟随");
  await close();
  const checks = ["settings navigation and sidebar version menu open appearance", "all 13 palettes apply immediately and persist",
    "system changes update both the page and selected preview without pinning a palette", "keyboard arrows and Home move focus and select modes",
    "existing application settings share the same theme state", "custom palette and system choice restore after reload",
    "900×640 layouts keep controls and last palette reachable without horizontal overflow",
    "full access uses the intended orange for text and shield with transparent fill and AA contrast in light and dark",
    "full access keeps its orange text while hovered or expanded without changing permissions"];
  await writeFile(join(output, "appearance-checks.json"), JSON.stringify({ result: "passed", fixture: true, usedRealModel: false, checks, metrics }, null, 2) + "\n");
  return checks;
}
