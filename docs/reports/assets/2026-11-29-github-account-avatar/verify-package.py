"""Reuse Tavro identity, resource, signature and compatibility checks for this build."""
from pathlib import Path

evidence = Path(__file__).resolve().parent
source = evidence.parent / '2026-11-29-tavro-brand/verify-package.py'
code = source.read_text().replace('1.4.214-local.20261129.tavro', '1.4.214-local.20261129.account-avatar')
needle = "exec(compile(code, str(source), 'exec'), {'__file__': str(evidence / 'verify-package.py')})"
replacement = "code = code.replace(\"evidence.parent / '2026-11-28-tool-hub-image-api/verify-package-content.mjs'\", \"evidence / 'verify-frozen-content.mjs'\")\n" + needle
assert code.count(needle) == 1
code = code.replace(needle, replacement)
exec(compile(code, str(source), 'exec'), {'__file__': str(evidence / 'verify-package.py')})
