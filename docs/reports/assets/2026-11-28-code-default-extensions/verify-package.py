"""Reuse package identity, signature, icon and resource checks for this delivery."""
from pathlib import Path

evidence = Path(__file__).resolve().parent
source = evidence.parent / '2026-11-28-tabbar-spacing/verify-package.py'
code = source.read_text()
before = "assert record['version'] == '1.4.214-local.20261128.tabbar-spacing'"
assert code.count(before) == 1
code = code.replace(before, "assert record['version'] == '1.4.214-local.20261128.code-default-extensions'")
exec(compile(code, str(source), 'exec'), {'__file__': str(evidence / 'verify-package.py')})
