import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const output = dirname(fileURLToPath(import.meta.url));
const mark = `<path d="M394 326H530C635 326 694 404 694 501C694 613 619 687 510 687H315L337 587L417 568L407 614H511C576 614 614 568 614 505C614 438 580 393 523 393H454L431 485L342 533Z" fill="url(#letter)"/>
<path d="M255 608C354 520 470 492 589 477L541 534Q536 540 526 542C418 548 327 568 255 608Z" fill="url(#ribbon)"/>
<path d="M687 614H737Q742 614 740 619L712 682Q710 687 705 687H653Q648 687 650 682L680 620Q682 614 687 614Z" fill="url(#ribbon)"/>`;
const variants = [
  { id:'graphite-d', tile:['#fbfbfb','#e4e4e5'], letter:['#090909','#303030','#7b7b7b'], ribbon:['#737373','#181818'], rim:['#ffffff','#c8c8ca'] },
  { id:'graphite-dark', tile:['#222222','#050505'], letter:['#fafafa','#d2d2d2','#727272'], ribbon:['#b3b3b3','#525252'], rim:['#666666','#262626'] },
];
const browser = await chromium.launch({ channel:'chrome', headless:true });
try {
  const page = await browser.newPage({ viewport:{width:1024,height:1024},deviceScaleFactor:1 });
  await page.route('**/*', route => route.abort());
  for (const v of variants) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" role="img" aria-label="Dravion D icon preview">
<defs>
<linearGradient id="tile" x1="0" y1="0" x2="0.75" y2="1"><stop stop-color="${v.tile[0]}"/><stop offset="1" stop-color="${v.tile[1]}"/></linearGradient>
<linearGradient id="letter" x1="0.1" y1="0" x2="0.85" y2="1"><stop stop-color="${v.letter[0]}"/><stop offset=".48" stop-color="${v.letter[1]}"/><stop offset="1" stop-color="${v.letter[2]}"/></linearGradient>
<linearGradient id="ribbon" x1="0" y1="0" x2="1" y2="0.8"><stop stop-color="${v.ribbon[0]}"/><stop offset="1" stop-color="${v.ribbon[1]}"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="0.4" y2="1"><stop stop-color="${v.rim[0]}"/><stop offset=".4" stop-color="${v.tile[1]}"/><stop offset="1" stop-color="${v.rim[1]}"/></linearGradient>
<filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#000" flood-opacity=".2"/></filter>
</defs>
<rect x="100" y="100" width="824" height="824" rx="188" fill="url(#tile)" stroke="url(#rim)" stroke-width="3" filter="url(#shadow)"/>
<g transform="translate(-13 -6) translate(512 512) scale(1.08) translate(-512 -512)">${mark}</g>
</svg>`;
    await writeFile(join(output,v.id+'.svg'),svg+'\n');
    await page.setContent('<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>'+svg+'</body></html>');
    await page.screenshot({path:join(output,v.id+'-1024.png'),omitBackground:true});
  }
} finally {
  await browser.close();
}
await writeFile(join(output,'render.json'),JSON.stringify({status:'passed',previewOnly:true,productionResourcesWritten:false,browserClosed:true,variants:variants.map(v=>v.id)},null,2)+'\n');
