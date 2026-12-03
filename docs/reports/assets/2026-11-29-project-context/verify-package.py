"""Reuse the established app identity, signature, icon and compiled-resource checks."""
from pathlib import Path

evidence = Path(__file__).resolve().parent
source = evidence.parent / '2026-11-28-tabbar-spacing/verify-package.py'
code = source.read_text()
before = "assert record['version'] == '1.4.214-local.20261128.tabbar-spacing'"
assert code.count(before) == 1
code = code.replace(before, "assert record['version'] == '1.4.214-local.20261129.project-context'")
exec(compile(code, str(source), 'exec'), {'__file__': str(evidence / 'verify-package.py')})
