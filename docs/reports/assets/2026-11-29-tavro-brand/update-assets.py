from pathlib import Path
import difflib
import json
import shutil
import subprocess

root = Path.cwd()
scratch = root / '.dravion/tavro-brand'
def update(name, transform):
    file = root / name
    before = file.read_text()
    after = transform(before)
    if before == after:
        return
    baseline = scratch / 'baseline' / name
    if not baseline.exists():
        baseline.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(file, baseline)
    lines = list(difflib.unified_diff(before.splitlines(True), after.splitlines(True), n=3))[2:]
    patch = f'*** Begin Patch\n*** Update File: {name}\n' + ''.join('@@\n' if line.startswith('@@') else line for line in lines) + '*** End Patch\n'
    subprocess.run(['apply_patch'], input=patch, text=True, capture_output=True, check=True)

mark = json.loads((root / 'src/shared/product/product-mark.json').read_text())
for name in ['src/renderer/src/components/stats/share-card-utils.tsx', 'src/renderer/src/components/mobile/slides/HomeSlide.tsx']:
    def replace_logo(source):
        begin = source.index('export function OrcaLogo' if 'stats/' in name else 'function OrcaLogo')
        end = source.index('\n}\n', begin) + 3
        prefix = 'export ' if 'stats/' in name else ''
        attrs = 'width={26} height={26} style={{ opacity: 0.9, verticalAlign: \'middle\' }} fill="#fff"' if 'stats/' in name else 'className="mp-orca-logo" fill="currentColor"'
        body = f'{prefix}function OrcaLogo(): React.JSX.Element {{\n  return (\n    <svg {attrs} viewBox={{productMark.viewBox}} aria-hidden>\n      <path d={{productMark.path}} />\n    </svg>\n  )\n}}\n'
        relative = '../../../../shared/product/product-mark.json' if 'stats/' in name else '../../../../../shared/product/product-mark.json'
        return f"import productMark from '{relative}'\n" + source[:begin] + body + source[end:]
    update(name, replace_logo)

update('mobile/src/components/icons/OrcaLogo.tsx', lambda _: '''import Svg, { Path } from 'react-native-svg'
import { colors } from '../../theme/mobile-theme'
import { useMobileColorScheme } from '../../theme/use-mobile-color-scheme'
import productMark from '../../../../src/shared/product/product-mark.json'

type Props = { size?: number; color?: string }

export function OrcaLogo({ size = 24, color = colors.textPrimary }: Props) {
  useMobileColorScheme()
  return (
    <Svg width={size} height={size} viewBox={productMark.viewBox}>
      <Path fill={color} d={productMark.path} />
    </Svg>
  )
}
''')
update('resources/darwin/bin/orca', lambda s: s.replace('Orca.app path', 'Tavro.app path').replace('MacOS/Orca"', 'MacOS/Tavro"').replace('Helpers/Orca Agents.app', 'Helpers/Tavro Agents.app').replace('MacOS/Orca Agents', 'MacOS/Tavro Agents'))
for name in ['resources/linux/packaging/after-install.sh', 'resources/linux/packaging/after-remove.sh', 'src/main/cli/installation/cli-command-inspection.ts']:
    update(name, lambda s: s.replace('/opt/Orca', '/opt/Tavro'))
update('resources/linux/bin/orca-ide', lambda s: s.replace('candidate in orca-ide orca Orca', 'candidate in orca-ide tavro Tavro orca Orca').replace('locate the Orca executable', 'locate the Tavro executable'))
update('src/main/uninstall/orca-install-identity.ts', lambda s: s.replace('/opt/Orca/orca-ide', '/opt/Tavro/orca-ide'))
update('src/main/orcad/browser-providers/orcad-browser-provider.ts', lambda s: s.replace('/Applications/Orca.app/Contents/MacOS/Orca', '/Applications/Tavro.app/Contents/MacOS/Tavro').replace('/opt/Orca/orca-ide', '/opt/Tavro/orca-ide'))
update('src/main/runtime/rpc/server/pairing/network/windows-mobile-firewall.ts', lambda s: s.replace("'Tavro.MobilePairing'", "'Orca.MobilePairing'"))
update('resources/code-workbench-extension/package.json', lambda s: s.replace('"version": "1.1.1"', '"version": "1.1.2"'))
update('resources/icon-source/icon.icon/icon.json', lambda s: s.replace('"scale": 3', '"scale": 14'))
print('Updated logo renderers and packaged launchers')
