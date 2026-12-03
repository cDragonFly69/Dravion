"""Save source, binary and verification evidence; application data is never included."""
import difflib
import hashlib
import json
from pathlib import Path
import plistlib
import struct

ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[3]
WORK = Path('/tmp/dravion-workspace-navigation-20261110')
RELEASE = ROOT/'platforms/desktop/release/Dravion.app'
QA = WORK/'DravionWorkspaceQA.app'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    (ASSETS/name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')


def sections(path):
    data = path.read_bytes()
    assert struct.unpack_from('<I', data)[0] == 0xfeedfacf, 'Expected a thin Mach-O 64 binary'
    commands = struct.unpack_from('<I', data, 16)[0]
    offset = 32
    result = {}
    for _ in range(commands):
        kind, size = struct.unpack_from('<II', data, offset)
        if kind == 0x19:
            count = struct.unpack_from('<I', data, offset+64)[0]
            for index in range(count):
                start = offset+72+index*80
                name, segment, address, length, file_offset = struct.unpack_from('<16s16sQQI', data, start)
                if file_offset and length:
                    key = segment.rstrip(b'\0').decode()+'/'+name.rstrip(b'\0').decode()
                    result[key] = dict(size=length, sha256=sha(data[file_offset:file_offset+length]))
        offset += size
    return result


original = json.loads((ASSETS/'build-source-sha256.json').read_text())
final = {name: sha((ROOT/name).read_bytes()) for name in original}
changed = [name for name in original if original[name] != final[name]]
assert all(name.startswith('platforms/desktop/Tests/') for name in changed), changed
save('source-sha256.json', final)
save('build-input-check.json', dict(total=len(original), unchanged=len(original)-len(changed),
                                  testOnlyChangesDuringReleaseBuild=changed, runtimeChanges=[]))
info = plistlib.loads((RELEASE/'Contents/Info.plist').read_bytes())
save('candidate.json', dict(version=info['CFBundleShortVersionString'], build=info['CFBundleVersion'],
                            sha256=sha((RELEASE/'Contents/MacOS/Relay').read_bytes())))
if QA.exists():
    release_sections = sections(RELEASE/'Contents/MacOS/Relay')
    qa_sections = sections(QA/'Contents/MacOS/Relay')
    assert release_sections == qa_sections
    save('qa-section-sha256.json', dict(identical=True, count=len(release_sections), sections=release_sections))

patch = []
before = WORK/'before'
for old in sorted(before.rglob('*')):
    if not old.is_file():
        continue
    relative = old.relative_to(before)
    current = ROOT/relative
    if current.exists():
        patch.extend(difflib.unified_diff(old.read_text().splitlines(True), current.read_text().splitlines(True),
                                        fromfile='a/'+str(relative), tofile='b/'+str(relative)))
for name in ['platforms/desktop/Sources/Relay/RelayNavigationHistory.swift',
             'platforms/desktop/Tests/RelaySessionTests/RelayNavigationHistoryTests.swift']:
    patch.extend(difflib.unified_diff([], (ROOT/name).read_text().splitlines(True), fromfile='/dev/null', tofile='b/'+name))
(ASSETS/'source-changes.patch').write_text(''.join(patch))
for mode in ['build', 'targeted', 'repository']:
    source = WORK/(mode+'.log')
    if source.exists():
        (ASSETS/(mode+'-output.txt')).write_text(source.read_text(errors='replace'))
print(json.dumps(dict(build=info['CFBundleVersion'], checkedInputs=len(original), testOnlyChanges=changed)))
