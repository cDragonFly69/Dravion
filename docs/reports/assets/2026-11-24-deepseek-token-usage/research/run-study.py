"""Inspect installed DeepSeek Harness locally without launching it or reading user data."""
import hashlib
import json
import plistlib
import subprocess
import time
from pathlib import Path

root = Path('/Users/dragonfly/codeproject/Dravion')
work = root / '.build/deepseek-token-usage'
evidence = root / 'docs/reports/assets/2026-11-24-deepseek-token-usage/research'
evidence.mkdir(parents=True, exist_ok=True)
archive = Path('/Applications/DeepSeek Harness.app/Contents/Resources/app.asar')
sha = lambda data: hashlib.sha256(data).hexdigest()
info = plistlib.loads(archive.parents[1].joinpath('Info.plist').read_bytes())
record = {'application': str(archive.parents[2]), 'version': info['CFBundleShortVersionString'],
          'repositoryVersion': json.loads((root / 'platforms/agent-runtime/package.json').read_text())['version'],
          'asarSHA256': sha(archive.read_bytes()), 'targetExecuted': False,
          'accountOrChatDataRead': False, 'remoteModelCalls': 0, 'runs': [], 'sources': []}

def run(label, command, timeout=60):
    started = time.monotonic()
    result = subprocess.run(command, cwd=root, capture_output=True, timeout=timeout)
    stdout = work / (label + '.out')
    stderr = work / (label + '.stderr')
    stdout.write_bytes(result.stdout)
    stderr.write_bytes(result.stderr)
    item = {'label': label, 'command': command, 'exitCode': result.returncode,
            'seconds': round(time.monotonic() - started, 3),
            'stdoutBytes': len(result.stdout), 'stdoutSHA256': sha(result.stdout),
            'stderrBytes': len(result.stderr), 'stderrSHA256': sha(result.stderr),
            'privateOutput': str(stdout)}
    record['runs'].append(item)
    (evidence / 'analysis-runs.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    if result.returncode:
        raise RuntimeError(f'{label} exited {result.returncode}: {result.stderr.decode()[:400]}')
    print(json.dumps({'completed': label, 'seconds': item['seconds'], 'bytes': len(result.stdout)}), flush=True)
    return result.stdout

record['toolVersions'] = {
    'rea': run('rea-version', ['/opt/homebrew/bin/rea', '--version']).decode().strip(),
    'craft': run('craft-version', ['/Users/dragonfly/.local/bin/craft-anything-cli', '--version']).decode().strip(),
}
run('rea-help', ['/opt/homebrew/bin/rea', 'inspect-artifact', '--help'])
run('craft-help', ['/Users/dragonfly/.local/bin/craft-anything-cli', 'js-app-map', '--help'])
run('rea', ['/opt/homebrew/bin/rea', 'inspect-artifact', str(archive), '--format', 'json'])
extractor = r'''
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const asar=require('@electron/asar'),archive=process.argv[1],work=process.argv[2];
const prefix='dsh/node_modules/@deepseek-ai/';
const selected=[
  ['turn-usage',prefix+'dsh-token-meter/lib/types/turn-usage.js'],
  ['usage-projection',prefix+'dsh-token-meter/lib/types/usage-projection.js'],
  ['token-projection',prefix+'dsh-token-meter/lib/types/projection.js'],
  ['session-stats',prefix+'dsh-session-stats/lib/types/projection.js'],
  ['headless-json-stream',prefix+'dsh-headless/lib/json-stream-Dc3g2Bl1.js'],
  ['llm-deepseek',prefix+'dsh-llm-deepseek/lib/index.js'],
  ['llm-pi-ai',prefix+'dsh-llm-pi-ai/lib/index.js'],
];
const records=selected.map(([label,entry])=>{const data=asar.extractFile(archive,entry);
  fs.writeFileSync(path.join(work,label+'.js'),data);
  return {entry,label,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')};});
console.log(JSON.stringify(records));
'''
record['sources'] = json.loads(run('extract', ['node', '-e', extractor, str(archive), str(work)]))
for source in record['sources']:
    label = source['label']
    run('craft-' + label, ['/Users/dragonfly/.local/bin/craft-anything-cli', '--project', str(work / (label + '.cany')),
        '--deep', 'js-app-map', '--input-path', str(work / (label + '.js')), '--max-files', '1',
        '--max-file-bytes', '12000000', '--max-total-bytes', '12000000', '--max-nodes', '80000', '--limit', '1'])
record['sourceUnchangedAfterInspection'] = sha(archive.read_bytes()) == record['asarSHA256']
(evidence / 'analysis-runs.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'version': record['version'], 'successfulRuns': len(record['runs']), 'sources': len(record['sources'])}))
