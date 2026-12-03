"""Reuse the verified installer with this task's package and a concurrent-update guard."""
from pathlib import Path

previous = Path(__file__).resolve().parent.parent / '2026-11-29-code-resize-stable-signing/install-verified.py'
script = previous.read_text()
assert '.dravion/code-resize-stable-signing/' in script
script = script.replace('.dravion/code-resize-stable-signing/', '.dravion/code-auto-save/')
script = script.replace('.Tavro-stable-signing-20261129.app', '.Tavro-auto-save-20261129.app')
script = script.replace("evidence / 'packaged/result.json'", "evidence / 'packaged-complete/result.json'")
script = script.replace("    if live_pids():", """    baseline = json.loads((evidence / 'installation-baseline.json').read_text())
    assert digest(installed) == baseline['appAsarSha256'], 'Installed App changed during verification'
    if live_pids():""", 1)
script = script.replace("        if installed.exists():", """        assert digest(installed) == baseline['appAsarSha256'], 'Concurrent installation detected'
        if installed.exists():""", 1)
exec(compile(script, str(previous), 'exec'))
if not result['installed']:
    raise SystemExit('The existing App is still running; no installation was performed.')
