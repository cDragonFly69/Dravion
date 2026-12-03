import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openWorkspacePage, closeWorkspacePage } from '../../../../apps/desktop-client/scripts/account-navigation.mjs';

export async function captureTranslationToggle({ page, snapshot, until, output }) {
  const initial = await snapshot();
  if (!initial.fixture || initial.authority !== 'workspace') throw new Error('Isolated workspace required');
  await page.setViewportSize({ width: 1280, height: 800 });
  const composer = page.locator('[data-tour="composer"]').first();
  const toggle = composer.locator('.dv-translation-toggle');
  const samples = [];
  for (const [theme, label] of [['light', '浅色'], ['dark', '深色']]) {
    await openWorkspacePage(page, 'appearance');
    await page.getByRole('radio', { name: label, exact: true }).click();
    await closeWorkspacePage(page);
    for (const enabled of [false, true]) {
      if ((await toggle.getAttribute('aria-pressed') === 'true') !== enabled) await toggle.click();
      await until(snapshot, value => value.translationSettings.enabled === enabled, '翻译设置已保存');
      await until(() => toggle.isEnabled(), Boolean, '翻译开关恢复可用');
      for (const interaction of ['rest', 'hover', 'keyboard']) {
        if (interaction === 'hover') await toggle.hover();
        else {
          await page.mouse.move(1, 1);
          if (interaction === 'keyboard') {
            await toggle.focus();
            await page.keyboard.press('Shift+Tab');
            await page.keyboard.press('Tab');
          } else await composer.locator('textarea').focus();
        }
        await toggle.evaluate(async element => {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          await Promise.all(element.getAnimations().filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished));
        });
        const sample = await toggle.evaluate(element => {
          const style = getComputedStyle(element);
          const knob = element.querySelector('.dv-translation-switch');
          const rect = element.getBoundingClientRect();
          return { label: element.textContent, pressed: element.getAttribute('aria-pressed'),
            border: style.borderWidth, background: style.backgroundColor, shadow: style.boxShadow,
            outline: style.outlineWidth, outlineStyle: style.outlineStyle, outlineColor: style.outlineColor,
            focusVisible: element.matches(':focus-visible'), hovered: element.matches(':hover'),
            switchBorder: getComputedStyle(knob).borderWidth,
            width: rect.width, height: rect.height };
        });
        samples.push({ theme, enabled, interaction, ...sample });
        await composer.screenshot({ path: join(output, `translation-${theme}-${enabled ? 'on' : 'off'}-${interaction}.png`), animations: 'disabled' });
      }
    }
  }
  await writeFile(join(output, 'translation-appearance.json'), JSON.stringify({ fixture: true, usedRealModel: false, samples }, null, 2) + '\n');
}
