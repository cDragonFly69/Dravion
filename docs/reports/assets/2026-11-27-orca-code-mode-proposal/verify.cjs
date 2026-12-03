const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const projectRequire = createRequire(path.resolve(__dirname, '../../../../package.json'));
const { chromium } = projectRequire('playwright');

const base = __dirname;
const checks = [];
const errors = [];
const check = (name, condition) => {
  if (!condition) throw new Error(name);
  checks.push(name);
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1056, height: 900 }, colorScheme: 'light' });
    page.setDefaultTimeout(5000);
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.abort());
    const fragment = fs.readFileSync(path.join(base, 'orca-code-mode.html'), 'utf8');
    await page.setContent('<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>:root{color-scheme:light dark}body{margin:16px}</style></head><body>' + fragment + '</body></html>');
    const root = page.locator('#orca-code-proposal');
    const text = selector => root.locator(selector).innerText();
    const search = root.locator('[data-content-search]');
    const summary = () => text('[data-search-summary]');
    await root.waitFor();
    check('首屏打开未修改的项目源码', await text('[data-file-tab]') === 'server.ts' && (await text('[data-baseline]')).includes('本轮未修改'));
    check('完整目录包含九个文件而本轮只改三项', await root.locator('[data-project-tree] [data-file]').count() === 9 && await root.locator('[data-change-list] [data-file]').count() === 3);
    await root.screenshot({ path: path.join(base, 'code-light.png') });
    const components = root.locator('[data-folder="src/components"]');
    await components.locator('summary').click();
    check('项目目录可折叠', !await components.locator('[data-file]').isVisible());
    await components.locator('summary').click();
    await root.locator('[data-quick-open]').fill('db/client');
    check('快速打开按完整路径定位未修改文件', await root.locator('[data-quick-results] [data-file]').count() === 1);
    await root.locator('[data-quick-results] [data-file]').click();
    check('快速打开显示对应源码而非差异', (await text('[data-code-path]')).includes('src/db/client.ts') && await root.locator('[data-view="source"]').getAttribute('aria-pressed') === 'true');
    await root.locator('[data-quick-open]').fill('missing-file');
    check('快速打开明确显示无结果', (await text('[data-quick-results]')).includes('没有匹配'));
    await root.locator('[data-quick-open]').fill('');
    await root.locator('[data-action="changes"]').click();
    check('本轮改动视图保留审查入口', await root.locator('[data-change-list]').isVisible() && await root.locator('[data-view="diff"]').getAttribute('aria-pressed') === 'true');
    await root.locator('[data-resource="search"]').click();
    check('全项目搜索包含未修改文件且不受改动筛选限制', (await summary()).includes('8 处 / 5 文件') && await root.locator('[data-search-file="order-card.tsx"]').count() === 2);
    await root.locator('[data-search-file="order-card.tsx"][data-search-line="4"]').click();
    check('点击结果打开源码并高亮对应行', await text('[data-file-tab]') === 'order-card.tsx' && await root.locator('.oc-target').getAttribute('data-source-line') === '4');
    check('打开匹配保留搜索上下文', await root.locator('[data-search-panel]').isVisible() && (await summary()).includes('整个项目'));
    await root.screenshot({ path: path.join(base, 'search-light.png') });
    await search.fill('GETORDER');
    await root.locator('[data-search-option="matchCase"]').click();
    check('区分大小写可排除不同大小写结果', (await summary()).includes('0 处'));
    await root.locator('[data-search-option="matchCase"]').click();
    check('关闭大小写限制恢复结果', (await summary()).includes('8 处'));
    await search.fill('get');
    await root.locator('[data-search-option="wholeWord"]').click();
    check('全字匹配不把 getOrder 算作 get', (await summary()).includes('3 处 / 2 文件') && await root.locator('[data-search-file="get-order.ts"]').count() === 0);
    await root.locator('[data-search-option="wholeWord"]').click();
    await search.fill('getOrder\\(');
    await root.locator('[data-search-option="regex"]').click();
    check('正则搜索可匹配调用形态', (await summary()).includes('5 处 / 5 文件'));
    await search.fill('[');
    check('无效正则显示明确错误', await root.locator('[data-search-error]').isVisible());
    await root.locator('[data-search-option="regex"]').click();
    await search.fill('getOrder');
    await root.locator('.oc-filters summary').click();
    await root.locator('[data-search-scope]').selectOption('src/components/');
    check('按目录搜索显示正确范围和结果', (await summary()).includes('src/components · 2 处 / 1 文件'));
    await root.locator('[data-search-scope]').selectOption('');
    await root.locator('[data-search-include]').fill('src/**/*.ts');
    await root.locator('[data-search-exclude]').fill('*.test.ts');
    check('包含和排除文件过滤生效', (await summary()).includes('3 处 / 2 文件') && await root.locator('[data-search-file="order.test.ts"]').count() === 0);
    await root.locator('[data-search-include]').fill('');
    await root.locator('[data-search-exclude]').fill('');
    await search.fill('');
    check('空搜索提供输入提示', (await summary()).includes('输入代码内容'));
    await search.fill('getOrder');
    await root.locator('.oc-filters summary').click();
    await root.locator('[data-resource="files"]').click();
    await root.locator('[data-action="all-files"]').click();
    check('取消改动筛选恢复完整文件树', await root.locator('[data-project-tree]').isVisible());
    await root.locator('[data-project-tree] [data-file="get-order.ts"]').click();
    await root.locator('[data-view="diff"]').click();
    await root.locator('[data-action="review"]').click();
    check('按文件标记已看', (await text('[data-review-status]')).includes('已看'));
    await root.locator('[data-action="simulate"]').click();
    check('跟随关闭保持当前文件', await text('[data-file-tab]') === 'get-order.ts');
    await root.locator('[data-action="follow"]').click();
    await root.locator('[data-action="simulate"]').click();
    check('跟随开启定位写入文件', await text('[data-file-tab]') === 'order.test.ts');
    await root.locator('[data-action="review"]').click();
    await root.locator('[data-action="simulate"]').click();
    check('再次写入撤销旧版本已看状态', await text('[data-review-status]') === '尚未审查');
    await root.locator('[data-action="explain"]').click();
    check('解释动作附带文件上下文', (await text('[data-context-chip]')).includes('order.test.ts'));
    await root.locator('[data-resource="search"]').click();
    await root.locator('[data-search-file="server.ts"][data-search-line="5"]').click();
    check('主动打开搜索结果暂停自动跟随', await root.locator('[data-action="follow"]').getAttribute('aria-pressed') === 'false');
    await root.locator('[data-resource="database"]').click();
    check('数据库数据页显示示例行', await root.locator('[data-table-body] tr').count() === 4);
    await root.screenshot({ path: path.join(base, 'database-light.png') });
    await root.locator('[data-data-view="schema"]').click();
    check('表结构页可切换', await root.locator('[data-grid-view="schema"]').isVisible());
    await root.locator('[data-data-view="sql"]').click();
    check('SQL 页保留目标表', (await text('[data-query]')).includes('public.orders'));
    await root.locator('[data-action="query"]').click();
    check('查询演示声明未接真实数据库', (await text('[data-data-status]')).includes('未连接真实数据库'));
    await root.locator('[data-mode="workbench"]').click();
    check('可返回工作台', await root.locator('[data-workbench]').isVisible());
    await root.locator('[data-workbench] [data-mode="code"]').click();
    check('返回 Code 模式保留数据库标签', await root.locator('[data-data-pane]').isVisible());
    await root.locator('[data-resource="files"]').click();
    await page.emulateMedia({ colorScheme: 'dark' });
    await root.screenshot({ path: path.join(base, 'code-dark.png') });
    const widths = [];
    for (const width of [1056, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      check('窗口 ' + width + 'px 无横向页面溢出', geometry.scroll <= geometry.width + 1);
      widths.push({ ...geometry, viewport: width });
    }
    await root.locator('[data-action="resources"]').click();
    check('窄窗可展开资源树', await root.locator('.oc-resources').isVisible());
    await root.locator('[data-resource="search"]').click();
    check('窄窗保留全部搜索结果', (await summary()).includes('8 处 / 5 文件'));
    const narrow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    check('窄窗搜索长路径不导致横向页面溢出', narrow);
    await root.screenshot({ path: path.join(base, 'search-narrow.png') });
    await root.locator('[data-resource="database"]').click();
    await root.locator('[data-object="customers"]').click();
    check('窄窗能打开另一张表', await root.locator('[data-table-body] tr').count() === 3);
    await root.screenshot({ path: path.join(base, 'database-narrow.png') });
    check('页面脚本无运行异常', errors.length === 0);
    fs.writeFileSync(path.join(base, 'verification.json'), JSON.stringify({
      date: '2026-11-27',
      scope: 'standalone proposal mockup only; search uses nine inline sample files; no product integration, database or model calls',
      command: 'node docs/reports/assets/2026-11-27-orca-code-mode-proposal/verify.cjs',
      checks, widths, errors,
      screenshots: ['code-light.png', 'search-light.png', 'database-light.png', 'code-dark.png', 'search-narrow.png', 'database-narrow.png']
    }, null, 2) + '\n');
    console.log(JSON.stringify({ passed: checks.length, checks, errors }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
