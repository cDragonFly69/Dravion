"""Reuse signed package checks, with Tavro display and stable storage identities."""
from pathlib import Path

evidence = Path(__file__).resolve().parent
source = evidence.parent / '2026-11-28-tabbar-spacing/verify-package.py'
code = source.read_text()
replacements = {
    "assert record['name'] == 'Dravion'": "assert record['name'] == 'Tavro'\n    assert info['CFBundleName'] == 'Dravion'\n    assert info['CFBundleIdentifier'] == 'com.stablyai.orca'\n    assert info['CFBundleExecutable'] == 'Tavro'\n    record['compatibleStorageIdentity'] = True",
    "assert record['version'] == '1.4.214-local.20261128.tabbar-spacing'": "assert record['version'] == '1.4.214-local.20261129.tavro'",
    "str(contents / 'MacOS/Dravion')": "str(contents / 'MacOS/Tavro')",
}
for before, after in replacements.items():
    assert code.count(before) == 1, f'Package checker changed: {before}'
    code = code.replace(before, after)
code = code.replace("    record['compatibleStorageIdentity'] = True", """    record['compatibleStorageIdentity'] = True
    framework_resources = contents / 'Frameworks/Electron Framework.framework/Resources'
    localizations = {'en.lproj'} | {p.name for p in framework_resources.iterdir() if p.is_dir() and p.name.endswith('.lproj')}
    for locale in localizations:
        localized = plistlib.loads((contents / 'Resources' / locale / 'InfoPlist.strings').read_bytes())
        assert localized['CFBundleName'] == 'Tavro'
        assert localized['CFBundleDisplayName'] == 'Tavro'
    record['localizedNativeName'] = {'name': 'Tavro', 'languages': sorted(localizations), 'rawStorageName': info['CFBundleName']}
    helper_names = []
    for suffix in ['', ' (Renderer)', ' (GPU)', ' (Plugin)']:
        internal_name = f"{info['CFBundleName']} Helper{suffix}"
        helper = contents / 'Frameworks' / f'{internal_name}.app' / 'Contents'
        helper_info = plistlib.loads((helper / 'Info.plist').read_bytes())
        assert helper_info['CFBundleExecutable'] == internal_name
        assert helper_info['CFBundleDisplayName'] == f'Tavro Helper{suffix}'
        assert (helper / 'MacOS' / internal_name).is_file()
        for key in ['NSDesktopFolderUsageDescription', 'NSDocumentsFolderUsageDescription', 'NSDownloadsFolderUsageDescription']:
            assert helper_info[key].startswith('Tavro ')
            assert info[key].startswith('Tavro ')
        helper_names.append(internal_name)
    record['electronHelpersResolveUsingBundleName'] = helper_names""")
exec(compile(code, str(source), 'exec'), {'__file__': str(evidence / 'verify-package.py')})
