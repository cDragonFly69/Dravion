"""Reuse the signed local packaging flow with this task's output and evidence paths."""
from pathlib import Path

source = Path(__file__).resolve().parent.parent / '2026-12-01-effort-slider-component/package-app.py'
program = source.read_text().replace('effort-slider-component', 'chat-activity-dots')
exec(compile(program, str(source), 'exec'), {'__name__': '__main__', '__file__': __file__})
