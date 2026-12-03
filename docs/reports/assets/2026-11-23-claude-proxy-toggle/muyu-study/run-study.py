"""Local-only REA/Craft static inspection; private derived files stay in the work directory."""
import argparse
import hashlib
import json
import os
import plistlib
import subprocess
import time
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--app', type=Path, default=Path('/Applications/Muyu.app'))
parser.add_argument('--repository', type=Path, default=Path(__file__).resolve().parents[5])
parser.add_argument('--work', type=Path)
parser.add_argument('--resume', action='store_true', help='Reuse completed runs for the identical archive')
args = parser.parse_args()
evidence = Path(__file__).resolve().parent
work = args.work or args.repository / '.build/claude-proxy-toggle/muyu-study'
work.mkdir(parents=True, exist_ok=True)
archive = args.app / 'Contents/Resources/app.asar'
digest = lambda data: hashlib.sha256(data).hexdigest()
info = plistlib.loads((args.app / 'Contents/Info.plist').read_bytes())
record = {'application': str(args.app), 'version': info['CFBundleShortVersionString'],
          'asarSHA256': digest(archive.read_bytes()), 'targetExecuted': False,
          'accountOrChatDataRead': False, 'remoteModelCalls': 0,
          'privateSourceCopiedIntoProduct': False, 'runs': [], 'sources': []}
if args.resume:
    prior = json.loads((evidence / 'analysis-runs.json').read_text())
    if prior['asarSHA256'] != record['asarSHA256']:
        raise ValueError('Cannot resume: the inspected archive changed')
    record = prior

def run(label, command, timeout=60):
    started = time.monotonic()
    result = subprocess.run(command, cwd=args.repository, capture_output=True, timeout=timeout)
    (work / (label + '.json')).write_bytes(result.stdout)
    (work / (label + '.stderr')).write_bytes(result.stderr)
    item = {'label': label, 'command': command, 'exitCode': result.returncode,
            'seconds': round(time.monotonic() - started, 3),
            'stdoutBytes': len(result.stdout), 'stdoutSHA256': digest(result.stdout),
            'stderrBytes': len(result.stderr), 'stderrSHA256': digest(result.stderr),
            'privateOutput': str(work / (label + '.json'))}
    record['runs'].append(item)
    (evidence / 'analysis-runs.json').write_text(json.dumps(record, indent=2) + '\n')
    if result.returncode:
        raise RuntimeError(f'{label} exited {result.returncode}; see private stderr')
    return result.stdout

record['toolVersions'] = {
    'rea': subprocess.check_output(['/opt/homebrew/bin/rea', '--version'], text=True).strip(),
    'craft': subprocess.check_output(['/Users/dragonfly/.local/bin/craft-anything-cli', '--version'], text=True).strip(),
}
if not args.resume:
    run('rea', ['/opt/homebrew/bin/rea', 'inspect-artifact', str(archive), '--format', 'json'])
extractor = r'''
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const asar=require('@electron/asar'), archive=process.argv[1], work=process.argv[2];
const paths=asar.listPackage(archive).map(p=>p.replace(/^\//,''));
const exact=['out/main/index.js','out/shared/network/network-proxy.js',
  'out/shared/settings/global-settings-base.js','out/shared/settings/global-settings-types.js',
  'out/shared/agent-launch/startup/claude-chat-entrypoint.js',
  'out/shared/text-generation/launch/claude-background-run-isolation.js',
  'out/shared/shell/launch/agents/claude-shell-function.js'];
const selected=paths.filter(p=>exact.includes(p)||/^out\/renderer\/assets\/Settings-[^/]+\.js$/.test(p)
  ||/^out\/main\/chunks\/(browser-network-proxy-settings-source-|browser-identity-mode-store-|secret-store-|config-settings-baseline-|orcad-retained-source-|agent-session-attachment-store-registry-|tui-agent-startup-shell-)[^/]+\.js$/.test(p));
const records=selected.map((p,index)=>{const data=asar.extractFile(archive,p);
  const label=p==='out/main/index.js'?'main':p.includes('/Settings-')?'settings':path.basename(p,'.js');
  fs.writeFileSync(path.join(work,label+'.js'),data);
  return {entry:p,label,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')};});
console.log(JSON.stringify(records));
'''
extract_number = 1 + sum(item['label'].startswith('extract') for item in record['runs'])
record['sources'] = json.loads(run(f'extract-{extract_number}', ['node', '-e', extractor, str(archive), str(work)]))
for source in record['sources']:
    label = source['label']
    if args.resume and any(item['label'] == 'craft-' + label and item['exitCode'] == 0 for item in record['runs']):
        continue
    run('craft-' + label, ['/Users/dragonfly/.local/bin/craft-anything-cli', '--project', str(work / (label + '.cany')),
        '--deep', 'js-app-map', '--input-path', str(work / (label + '.js')), '--max-files', '1',
        '--max-file-bytes', '12000000', '--max-total-bytes', '12000000', '--max-nodes', '80000', '--limit', '1'])
record['sourceUnchangedAfterInspection'] = digest(archive.read_bytes()) == record['asarSHA256']
(evidence / 'analysis-runs.json').write_text(json.dumps(record, indent=2) + '\n')
print(json.dumps({'version': record['version'], 'asarSHA256': record['asarSHA256'],
                  'successfulRuns': len(record['runs']), 'sources': len(record['sources'])}))
