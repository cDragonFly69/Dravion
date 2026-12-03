"""Check final source, package, report references and hidden-test cleanup receipts."""
import datetime
import hashlib
import json
from pathlib import Path
import plistlib
import re

evidence = Path(__file__).resolve().parent
root = evidence.parents[3]
report = root / 'docs/reports/2026-11-29-codex-account-add.md'
result_path = evidence / 'final-delivery-check.json'
record = {'passed': False, 'checkedUtc': datetime.datetime.now(datetime.timezone.utc).isoformat()}


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


try:
    expected = json.loads((evidence / 'source-changes.json').read_text())
    actual = {name: digest(root / name) for name in expected}
    assert actual == expected, 'Source changed after final source evidence'
    record['sourceSha256'] = actual
    products = {name: value for name, value in actual.items() if not name.endswith('.test.ts')}
    matches = {}
    for mapping in (root / 'out/main').rglob('*.js.map'):
        data = json.loads(mapping.read_text())
        for source, content in zip(data.get('sources', []), data.get('sourcesContent', [])):
            filename = (mapping.parent / source).resolve()
            if filename.is_relative_to(root):
                name = str(filename.relative_to(root))
                if name in products and content is not None:
                    matches[name] = hashlib.sha256(content.encode()).hexdigest() == products[name]
    assert set(matches) == set(products) and all(matches.values()), 'Stale production build'
    record['sourceMapsMatchCurrentCode'] = matches
    package = json.loads((evidence / 'package-result.json').read_text())
    contents = Path(package['appPath']) / 'Contents'
    info = plistlib.loads((contents / 'Info.plist').read_bytes())
    assert package['passed'] and package['signatureVerified']
    assert info['CFBundleShortVersionString'] == package['version']
    assert digest(contents / 'Resources/app.asar') == package['appAsarSha256']
    record['package'] = package
    acceptance = json.loads((evidence / 'final-packaged-app-result.json').read_text())
    assert acceptance['build'] == package['appPath']
    for check in ['passed', 'persistentLoginMethodRestrictionAbsent', 'processExited',
                  'loginProcessesExited', 'profileRemoved']:
        assert acceptance[check], check
    assert acceptance['realLoginRequests'] == acceptance['realModelRequests'] == 0
    assert acceptance['pageErrors'] == []
    record['hiddenAcceptanceAndCleanupPassed'] = True
    record['realAuthorizationPerformed'] = False
    links = []
    for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)', report.read_text()):
        local, _, anchor = target.partition('#')
        path = (report.parent / local).resolve()
        if path != result_path:
            assert path.exists(), f'Missing report reference: {target}'
        if anchor:
            assert f'id="{anchor}"' in path.read_text(), f'Missing anchor: {target}'
        links.append(target)
    record['reportLinks'] = links
    record['reportSha256'] = digest(report)
    record['passed'] = True
finally:
    result_path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'passed': record['passed'], 'evidence': str(result_path)}))
