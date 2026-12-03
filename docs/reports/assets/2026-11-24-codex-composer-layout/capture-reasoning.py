"""Reuse the window suite, with a real wheel gesture before capturing historical reasoning."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

parser = argparse.ArgumentParser(description=__doc__)
for name in ("root", "binary", "output"):
    parser.add_argument("--" + name, required=True, type=Path)
args = parser.parse_args()
root = args.root.resolve()
original = root / "apps/desktop-client/scripts/smoke-window-lifecycle.mjs"
source = original.read_text()
source = re.sub(r'from "(\./[^"\n]+)"', lambda match: 'from ' + json.dumps((original.parent / match[1]).resolve().as_uri()), source)
source = source.replace('const root = fileURLToPath(new URL("..", import.meta.url));',
                        'const root = ' + json.dumps(str(original.parent.parent)) + ';')
marker = "    const capture = async name => {"
assert source.count(marker) == 1
source = source.replace(marker, marker + """
      if (name.startsWith("reasoning-")) {
        const bounds = await page.locator('main[data-chat-thread] [role="log"]').evaluate(node => {
          const r = node.parentElement.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height };
        });
        await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
        await page.mouse.wheel(0, -10000);
        await page.locator('[data-dravion-reasoning]').first().scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const row = document.querySelector('[data-dravion-reasoning]').getBoundingClientRect();
          const main = document.querySelector('main[data-chat-thread]');
          return row.top >= main.querySelector('[data-glass-bar="top"]').getBoundingClientRect().bottom - 1
            && row.bottom <= main.querySelector('[data-tour="composer"]').getBoundingClientRect().top;
        });
        const visible = await page.locator('[data-dravion-reasoning]').first().evaluate(node => ({
          text: node.textContent, style: getComputedStyle(node).fontStyle, visible: true,
          top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom,
        }));
        await writeFile(join(output, name.replace('.png', '.json')), JSON.stringify(visible, null, 2) + '\\n');
      }
""")
with tempfile.NamedTemporaryFile(mode="w", suffix=".mjs", prefix="reasoning-review-", dir=root / ".build", delete=False) as handle:
    handle.write(source)
    runner = Path(handle.name)
try:
    subprocess.run(["node", str(runner), "--codex-layout"], cwd=root, check=True, timeout=85,
                   env={**os.environ, "DRAVION_SMOKE_BINARY": str(args.binary.resolve()),
                        "DRAVION_SMOKE_OUTPUT": str(args.output.resolve())})
finally:
    runner.unlink()
