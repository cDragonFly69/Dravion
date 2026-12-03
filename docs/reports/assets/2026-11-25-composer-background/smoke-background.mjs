import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function smokeChatBottom({ page, snapshot, output }) {
  assert.equal((await snapshot()).fixture, true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const composer = page.locator('[data-tour="composer"]').first();
  const main = page.locator('main[data-chat-thread]').first();
  const metrics = [];
  await composer.locator('textarea').fill('输入区背景验证草稿，不发送。');
  for (const [theme, label] of [['light', '浅色'], ['dark', '深色']]) {
    await page.getByRole('button', { name: '应用设置', exact: true }).click();
    await page.getByRole('radio', { name: label, exact: true }).click();
    await page.keyboard.press('Escape');
    for (const width of [1280, 900]) {
      await page.setViewportSize({ width, height: 840 });
      await composer.locator('textarea').fill(width === 900 ? '多行草稿核对。\n'.repeat(6) : '输入区背景验证草稿，不发送。');
      const read = () => main.evaluate(element => {
        const backdrop = element.querySelector('[data-composer-backdrop]');
        const composer = element.querySelector('[data-tour="composer"]');
        const rect = node => node.getBoundingClientRect().toJSON();
        return { chat: getComputedStyle(element).backgroundColor,
          backdrop: getComputedStyle(backdrop).backgroundColor,
          composer: getComputedStyle(composer).backgroundColor,
          composerBounds: rect(composer), backdropBounds: rect(backdrop), mainBounds: rect(element),
          viewport: { width: innerWidth, height: innerHeight } };
      });
      const value = await read();
      assert.equal(value.chat, theme === 'dark' ? 'rgb(24, 24, 24)' : 'rgb(255, 255, 255)');
      assert.equal(value.backdrop, value.chat, '输入框遮挡层必须与聊天背景同色');
      assert.ok(value.composerBounds.bottom <= value.viewport.height);
      assert.ok(value.composerBounds.width > 0);
      await composer.locator('.dv-send-button').click({ trial: true });
      const clip = { x: value.mainBounds.x, y: value.composerBounds.y - 32,
        width: value.mainBounds.width, height: value.viewport.height - value.composerBounds.y + 32 };
      await page.screenshot({ path: join(output, `background-${theme}-${width}.png`), animations: 'disabled' });
      await page.screenshot({ path: join(output, `background-${theme}-${width}-detail.png`), clip, animations: 'disabled' });
      metrics.push({ theme, width, ...value });
      if (theme === 'dark' && width === 1280) {
        await main.evaluate(element => {
          element.style.setProperty('--color-app', '#1e1e1e');
          element.style.backgroundColor = '#181818';
        });
        await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-composer-backdrop]')).backgroundColor === 'rgb(30, 30, 30)');
        const before = await read();
        assert.equal(before.backdrop, 'rgb(30, 30, 30)');
        assert.notEqual(before.backdrop, before.chat);
        await page.screenshot({ path: join(output, 'background-dark-before-detail.png'), clip, animations: 'disabled' });
        await main.evaluate(element => { element.style.removeProperty('--color-app'); element.style.removeProperty('background-color'); });
        await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-composer-backdrop]')).backgroundColor === 'rgb(24, 24, 24)');
        assert.equal((await read()).backdrop, value.chat);
        metrics.push({ kind: 'previous-CSS-reproduction', ...before });
      }
    }
  }
  await writeFile(join(output, 'background-metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
  return ['浅深色、1280/900px 和多行草稿的聊天与遮挡层同色；发送按钮可命中', '旧 CSS 在同一隔离窗口复现 24/30 色差，移除后恢复一致'];
}
