"""Read-only comparison of the pinned runtime, signed package, and build identity."""
import argparse
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[5]
EVIDENCE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--app', required=True, type=Path)
parser.add_argument('--label', required=True)
args = parser.parse_args()
if re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', args.label) is None:
    parser.error('--label must be a simple evidence filename prefix')
APP = args.app.resolve(strict=True)
OUTPUT = EVIDENCE / f'{args.label}-runtime-provenance.json'
if OUTPUT.exists():
    raise FileExistsError(f'Refusing to overwrite evidence: {OUTPUT}')
PIN = json.loads((ROOT / 'config/code-server-runtime.json').read_text())
ASSET = PIN['architectures']['darwin-arm64']
RAW = ROOT / PIN['runtimeDirectory']
PACKED = APP / 'Contents/Resources' / PIN['packagedDirectory']
ARCHIVE = ROOT / '.dravion/code-server-downloads' / ASSET['asset']


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def macho_payload(data):
    if data[:4] == b'\xca\xfe\xba\xbe':
        count = struct.unpack_from('>I', data, 4)[0]
        slices = []
        for index in range(count):
            cpu, subtype, offset, size, alignment = struct.unpack_from('>IIIII', data, 8 + index * 20)
            if offset + size > len(data):
                raise ValueError('Invalid universal Mach-O slice')
            payload = macho_payload(data[offset:offset + size])
            slices.append({'cpuType': cpu, 'cpuSubtype': subtype, 'offset': offset, 'bytes': size, 'alignment': alignment, 'payload': payload})
        supported = all(item['payload'].get('supported') for item in slices)
        identity = [(item['cpuType'], item['cpuSubtype'], item['payload'].get('payloadSha256')) for item in slices]
        return {'supported': supported, 'universalSlices': slices, 'payloadSha256': hashlib.sha256(json.dumps(identity).encode()).hexdigest() if supported else None}
    if data[:4] != b'\xcf\xfa\xed\xfe':
        return {'supported': False, 'magic': data[:4].hex()}
    _, cpu, subtype, _, command_count, command_size, _, _ = struct.unpack_from('<IiiIIIII', data)
    position = 32
    signature = None
    masks = [(16, 8)]
    for _ in range(command_count):
        kind, size = struct.unpack_from('<II', data, position)
        if size < 8 or position + size > 32 + command_size:
            raise ValueError('Invalid Mach-O load command')
        if kind == 0x19 and data[position + 8:position + 24].rstrip(b'\0') == b'__LINKEDIT':
            masks.extend([(position + 32, 8), (position + 48, 8)])
        if kind == 0x1D:
            if signature is not None:
                raise ValueError('Multiple code signature commands')
            signature = struct.unpack_from('<II', data, position + 8)
            masks.append((position, size))
        position += size
    offset, size = signature if signature is not None else (len(data), 0)
    if offset + size != len(data):
        return {'supported': False, 'reason': 'Signature is not the exact trailing region'}
    normalized = bytearray(data[:offset])
    for start, length in masks:
        normalized[start:start + length] = b'\0' * length
    return {
        'supported': True,
        'cpuType': cpu,
        'cpuSubtype': subtype,
        'signatureOffset': offset,
        'signatureBytes': size,
        'maskedFields': masks,
        'payloadSha256': hashlib.sha256(normalized).hexdigest(),
    }


started = datetime.datetime.now(datetime.timezone.utc).isoformat()
archive_sha = digest(ARCHIVE)
archive_ok = archive_sha == ASSET['sha256'] and ARCHIVE.stat().st_size == ASSET['size']
raw_metadata = json.loads((RAW / 'runtime.json').read_text())
pack_metadata = json.loads((PACKED / 'runtime.json').read_text())
report = {
    'startedUtc': started,
    'label': args.label,
    'verifierSha256': digest(Path(__file__)),
    'app': str(APP),
    'archive': {
        'file': str(ARCHIVE.relative_to(ROOT)),
        'bytes': ARCHIVE.stat().st_size,
        'sha256': archive_sha,
        'matchesPin': archive_ok,
        'sourceUrl': ASSET['url'],
    },
    'runtimeMetadataUnchanged': raw_metadata == pack_metadata,
    'codeServerVersion': json.loads((PACKED / 'package.json').read_text())['version'],
    'codeServerCommit': json.loads((PACKED / 'package.json').read_text())['commit'],
    'codeVersion': json.loads((PACKED / 'lib/vscode/package.json').read_text())['version'],
    'target': pack_metadata['target'],
    'criticalFiles': [],
    'archiveComparison': {'filesChecked': 0, 'linksChecked': 0, 'rawMismatches': [], 'packagedMismatches': []},
    'signedMachOChanges': [],
}
if not archive_ok:
    raise ValueError('Archive differs from the committed size/SHA256 pin')

for relative, expected in raw_metadata['fileSha256'].items():
    actual_raw = digest(RAW / relative)
    actual_packed = digest(PACKED / relative)
    report['criticalFiles'].append({
        'path': relative,
        'archiveRecordedSha256': expected,
        'rawSha256': actual_raw,
        'packagedSha256': actual_packed,
        'rawMatchesRecorded': actual_raw == expected,
        'packagedBytesUnchanged': actual_packed == expected,
    })

archive_paths = set()
manifest_digest = hashlib.sha256()
with tarfile.open(ARCHIVE, mode='r|gz') as archive:
    for member in archive:
        relative = Path(member.name).relative_to(ASSET['archiveRoot']).as_posix()
        if relative == '.':
            continue
        archive_paths.add(relative)
        source = RAW / relative
        target = PACKED / relative
        if member.issym():
            report['archiveComparison']['linksChecked'] += 1
            for file, label in [(source, 'rawMismatches'), (target, 'packagedMismatches')]:
                if not file.is_symlink() or os.readlink(file) != member.linkname:
                    report['archiveComparison'][label].append({'path': relative, 'reason': 'symlink differs'})
            continue
        if not member.isfile():
            continue
        report['archiveComparison']['filesChecked'] += 1
        stream = archive.extractfile(member)
        expected = hashlib.file_digest(stream, 'sha256').hexdigest()
        manifest_digest.update(f'{relative}\0{expected}\n'.encode())
        if source.is_symlink() or not source.is_file() or digest(source) != expected:
            report['archiveComparison']['rawMismatches'].append({'path': relative, 'archiveSha256': expected})
        if target.is_symlink() or not target.is_file():
            report['archiveComparison']['packagedMismatches'].append({'path': relative, 'reason': 'missing or not a regular file'})
            continue
        actual = digest(target)
        if actual == expected:
            continue
        raw_data = source.read_bytes()
        pack_data = target.read_bytes()
        source_payload = macho_payload(raw_data)
        target_payload = macho_payload(pack_data)
        signing_only = (
            source_payload.get('supported') and target_payload.get('supported')
            and source_payload['payloadSha256'] == target_payload['payloadSha256']
        )
        detail = {
            'path': relative,
            'archiveSha256': expected,
            'packagedSha256': actual,
            'rawBytes': len(raw_data),
            'packagedBytes': len(pack_data),
            'rawMachO': source_payload,
            'packagedMachO': target_payload,
            'onlyCodeSigningRegionsChanged': bool(signing_only),
        }
        if signing_only:
            report['signedMachOChanges'].append(detail)
        else:
            report['archiveComparison']['packagedMismatches'].append(detail)

report['archiveComparison']['orderedFileManifestSha256'] = manifest_digest.hexdigest()
for directory, label in [(RAW, 'rawExtraFiles'), (PACKED, 'packagedExtraFiles')]:
    report['archiveComparison'][label] = sorted(
        file.relative_to(directory).as_posix()
        for file in directory.rglob('*')
        if (file.is_file() or file.is_symlink())
        and file.relative_to(directory).as_posix() not in archive_paths
        and file.relative_to(directory).as_posix() != 'runtime.json'
    )

report['normalizationMethod'] = (
    'For changed 64-bit little-endian Mach-O slices: require any LC_CODE_SIGNATURE '
    'region to be the exact file tail, omit it, and zero only that load command, header '
    'ncmds/sizeofcmds and __LINKEDIT filesize/vmsize fields. A newly added signature '
    'command must occupy previously zero padding for normalized bytes to match. All '
    'remaining bytes including instructions, data, UUID and other load commands must '
    'hash identically. Universal wrappers are compared by ordered CPU/subtype and slice '
    'payload hashes; their offsets/alignment change when signature sizes change. '
    'No files are rewritten.'
)
report['finishedUtc'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
report['passed'] = (
    archive_ok and report['runtimeMetadataUnchanged']
    and report['codeServerVersion'] == PIN['version'] and report['codeVersion'] == PIN['codeVersion']
    and report['target'] == 'darwin-arm64'
    and all(item['rawMatchesRecorded'] for item in report['criticalFiles'])
    and not report['archiveComparison']['rawMismatches']
    and not report['archiveComparison']['packagedMismatches']
    and not report['archiveComparison']['rawExtraFiles']
    and not report['archiveComparison']['packagedExtraFiles']
)
with OUTPUT.open('x') as output:
    output.write(json.dumps(report, indent=2) + '\n')
print('Evidence:', OUTPUT)
print(json.dumps({key: report[key] for key in ['passed', 'codeServerVersion', 'codeVersion', 'target']}, indent=2))
print(json.dumps({key: len(value) if isinstance(value, list) else value for key, value in report['archiveComparison'].items()}, indent=2))
print('Signed Mach-O changes:', len(report['signedMachOChanges']))
sys.exit(0 if report['passed'] else 1)
