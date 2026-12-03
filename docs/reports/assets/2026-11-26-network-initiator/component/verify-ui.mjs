import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, basename, extname } from 'node:path';

const root = process.cwd();
const output = join(root, 'docs/reports/assets/2026-11-26-network-initiator/component');
const temporary = await mkdtemp(join(tmpdir(), 'dravion-network-initiator-'));
await mkdir(output, { recursive: true });
const startedAt = new Date('2026-11-26T03:00:00.000Z').getTime();
const fixture = { monitoring: true, mode: 'system', capturedSince: startedAt, limit: 500, bypass: [],
  entries: [{ id: 'synthetic-executor', host: 'cli.example.test', port: '443', protocol: 'CONNECT', source: 'executor',
    route: 'proxy', state: 'completed', startedAt, endedAt: startedAt + 1800, bytesSent: 1024, bytesReceived: 4096 },
    { id: 'synthetic-host', host: 'host.example.test', port: '443', protocol: 'CONNECT', source: 'host',
    route: 'direct', state: 'completed', startedAt, endedAt: startedAt + 500, bytesSent: 512, bytesReceived: 2048 }] };
let browser, server;
const result = { nature: 'Actual NetworkPanel component and CSS with explicitly synthetic connection data; no model or account requests.',
  checks: [], requests: [], pageErrors: [], sourceSHA256: {}, cleanup: {} };
try {
  await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client';
    import 'tailwindcss/preflight.css';
    import {NetworkPanel} from './apps/desktop-client/renderer/network-panel';
    window.dravionDesktop = {networkSnapshot: async () => (${JSON.stringify(fixture)})};
    createRoot(document.getElementById('root')).render(<NetworkPanel active />);`,
    resolveDir: root, loader: 'tsx' }, bundle: true, jsx: 'automatic', outfile: join(temporary, 'panel.js'),
    loader: { '.woff2': 'file' }, define: { 'process.env.NODE_ENV': '"production"' } });
  await writeFile(join(temporary, 'index.html'), '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="panel.css"><style>html,body,#root{height:100%;margin:0}html{--color-accent:#777;background:#fafafa}html[data-skin="midnight"]{background:#171717}</style><div id="root"></div><script src="panel.js"></script></html>');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
  server = createServer(async (request, response) => {
    const filename = request.url === '/' ? 'index.html' : basename(request.url);
    try { response.setHeader('Content-Type', types[extname(filename)] ?? 'application/octet-stream'); response.end(await readFile(join(temporary, filename))); }
    catch { response.writeHead(404); response.end(); }
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 360, height: 580 }, deviceScaleFactor: 2, timezoneId: 'Asia/Shanghai' });
  page.on('pageerror', error => result.pageErrors.push(error.message));
  await page.route('**/*', route => { result.requests.push(route.request().url()); return route.request().url().startsWith(url + '/') ? route.continue() : route.abort(); });
  await page.goto(url);
  const rows = page.locator('.dv-network-row');
  await rows.first().waitFor();
  assert.match(await rows.first().locator('small').innerText(), /^Dravion ·/);
  assert.match(await rows.nth(1).locator('small').innerText(), /^宿主 API ·/);
  await rows.first().click();
  for (const skin of ['light', 'midnight']) {
    await page.locator('html').evaluate((node, value) => node.dataset.skin = value, skin);
    for (const width of [360, 280]) {
      await page.setViewportSize({ width, height: 580 });
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().map(animation => animation.finished)); });
      const detail = page.locator('.dv-network-detail').first();
      const description = await detail.innerText();
      assert.match(description, /发起者\s+Dravion\s+来源\s+AI 执行与终端/);
      assert.match(description, /当前记录未区分具体进程或会话/);
      const geometry = await detail.evaluate(node => ({ width: node.clientWidth, scrollWidth: node.scrollWidth,
        monitorWidth: node.closest('.dv-network-monitor').clientWidth, monitorScrollWidth: node.closest('.dv-network-monitor').scrollWidth }));
      assert.ok(geometry.scrollWidth <= geometry.width && geometry.monitorScrollWidth <= geometry.monitorWidth);
      result.checks.push({ skin, viewportWidth: width, label: 'Dravion', details: description, ...geometry });
      await page.screenshot({ path: join(output, `network-initiator-${skin}-${width}.png`), animations: 'disabled' });
    }
  }
  assert.deepEqual(result.pageErrors, []);
  assert.ok(result.requests.every(value => value.startsWith(url + '/')));
  for (const name of ['apps/desktop-client/renderer/network-panel.tsx', 'apps/desktop-client/renderer/network-panel.css', 'apps/desktop-client/shared/network.ts']) {
    result.sourceSHA256[name] = createHash('sha256').update(await readFile(join(root, name))).digest('hex');
  }
  result.status = 'passed';
} catch (error) { result.status = 'failed'; result.error = error.stack; throw error; }
finally {
  if (browser) { await browser.close(); result.cleanup.browserClosed = !browser.isConnected(); }
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); result.cleanup.serverClosed = !server.listening; }
  await rm(temporary, { recursive: true }); result.cleanup.temporaryDirectoryRemoved = true;
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, checks: result.checks.length, cleanup: result.cleanup }));
}
