import difflib
import json
import re
from pathlib import Path

root = Path(__file__).resolve().parents[4]
work = root / '.dravion/tavro-brand'
manual = json.loads((work / 'manual-files.json').read_text())
changes = {}

def edit(name, transform):
    file = root / name
    before = file.read_text()
    after = transform(before)
    if before == after:
        return
    baseline = work / 'baseline' / name
    if not baseline.exists():
        baseline.parent.mkdir(parents=True, exist_ok=True)
        baseline.write_text(before)
    if name not in manual:
        manual.append(name)
    changes[name] = (before, after)

labels = {
    'en': ['Upstream project website', 'Upstream source code', 'Upstream project on X', 'Support the upstream project', 'Star the upstream project on GitHub', 'Tavro builds on an open-source project. You can support its upstream developers on GitHub.'],
    'zh': ['上游项目网站', '上游项目源码', '上游项目的 X 账号', '支持上游项目', '为上游项目点亮 GitHub Star', 'Tavro 基于开源项目构建，你可以在 GitHub 支持上游开发者。'],
    'zh-Hant': ['上游專案網站', '上游專案原始碼', '上游專案的 X 帳號', '支持上游專案', '為上游專案點亮 GitHub Star', 'Tavro 基於開源專案建構，你可以在 GitHub 支持上游開發者。'],
    'ja': ['上流プロジェクトのサイト', '上流のソースコード', '上流プロジェクトの X', '上流プロジェクトを支援', 'GitHub で上流プロジェクトにスター', 'Tavro はオープンソースのプロジェクトを基盤としています。GitHub で上流の開発者を支援できます。'],
    'ko': ['업스트림 프로젝트 웹사이트', '업스트림 소스 코드', '업스트림 프로젝트의 X', '업스트림 프로젝트 지원', 'GitHub에서 업스트림 프로젝트에 별표', 'Tavro는 오픈 소스 프로젝트를 기반으로 합니다. GitHub에서 업스트림 개발자를 지원할 수 있습니다.'],
    'de': ['Website des Ursprungsprojekts', 'Quellcode des Ursprungsprojekts', 'Ursprungsprojekt auf X', 'Ursprungsprojekt unterstützen', 'Ursprungsprojekt auf GitHub unterstützen', 'Tavro baut auf einem Open-Source-Projekt auf. Du kannst dessen Entwickler auf GitHub unterstützen.'],
    'es': ['Web del proyecto original', 'Código fuente original', 'Proyecto original en X', 'Apoya al proyecto original', 'Dale una estrella al proyecto original en GitHub', 'Tavro se basa en un proyecto de código abierto. Puedes apoyar a sus desarrolladores en GitHub.'],
    'fr': ['Site du projet amont', 'Code source du projet amont', 'Projet amont sur X', 'Soutenir le projet amont', 'Ajouter une étoile au projet amont sur GitHub', 'Tavro repose sur un projet open source. Vous pouvez soutenir ses développeurs sur GitHub.'],
    'pt': ['Site do projeto original', 'Código-fonte original', 'Projeto original no X', 'Apoie o projeto original', 'Dê uma estrela ao projeto original no GitHub', 'O Tavro é baseado em um projeto de código aberto. Você pode apoiar seus desenvolvedores no GitHub.'],
    'ru': ['Сайт исходного проекта', 'Исходный код проекта', 'Исходный проект в X', 'Поддержать исходный проект', 'Поставить звезду исходному проекту на GitHub', 'Tavro основан на проекте с открытым исходным кодом. Его разработчиков можно поддержать на GitHub.'],
    'tr': ['Kaynak projenin web sitesi', 'Kaynak projenin kodu', "Kaynak projenin X hesabı", 'Kaynak projeyi destekleyin', "GitHub'da kaynak projeye yıldız verin", "Tavro, açık kaynaklı bir projeye dayanır. Geliştiricilerini GitHub'da destekleyebilirsiniz."],
}
keys = ['settings.aboutScreen.website', 'settings.aboutScreen.sourceCode', 'settings.aboutScreen.socialProfile', 'auto.components.settings.GeneralSupportSection.55a87e5fd1', 'auto.components.settings.GeneralSupportSection.6922c1fa2b', 'auto.components.StarNagCard.30c36231c1', 'auto.components.star.nag.StarNagToastHost.body']

def translations(source, locale):
    values = labels[locale]
    mapping = dict(zip(keys, values + [values[-1]]))
    data = json.loads(source)
    def walk(node, prefix=''):
        if not isinstance(node, dict):
            return
        for key, value in node.items():
            full = f'{prefix}.{key}' if prefix else key
            if full in mapping:
                node[key] = mapping[full]
            else:
                walk(value, full)
    walk(data)
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'

for directory in ['mobile/src/i18n/locales', 'src/renderer/src/i18n/locales']:
    for file in (root / directory).glob('*.json'):
        edit(str(file.relative_to(root)), lambda s, lang=file.stem: translations(s, lang))

replacements = {
    'mobile/src/settings/about-screen.tsx': dict(zip(['Tavro website', 'Tavro source code', 'Tavro on X'], labels['en'][:3])),
    'src/renderer/src/components/settings/general/GeneralSupportSection.tsx': {'Support Tavro': labels['en'][3], 'Star Tavro on GitHub': labels['en'][4]},
    'src/renderer/src/components/star-nag/StarNagCard.tsx': {'Tavro is open source. If it helped today, a GitHub star helps other developers find it.': labels['en'][5]},
    'src/renderer/src/components/star-nag/StarNagToastHost.tsx': {'If you’re enjoying Tavro so far, a GitHub star helps other developers discover it.': labels['en'][5]},
    'config/scripts/build/mobile-web-app/build-mobile-web-app-bundle.mjs': {'<title>Orca</title>': '<title>Tavro</title>'},
    'src/cli/runtime/serve/supervision/serve-service-unit.ts': {"'Library', 'Logs', 'Tavro'": "'Library', 'Logs', 'Orca'"},
    'resources/linux/packaging/after-install.sh': {'for candidate in /opt/Tavro/resources/bin/orca-ide ': 'for candidate in /opt/Tavro/resources/bin/orca-ide /opt/Orca/resources/bin/orca-ide ', 'for dir in /opt/Tavro ': 'for dir in /opt/Tavro /opt/Orca '},
    'resources/linux/packaging/after-remove.sh': {'/opt/Tavro/*|': '/opt/Tavro/*|/opt/Orca/*|'},
}
for name, mapping in replacements.items():
    def replace(source, mapping=mapping):
        for old, new in mapping.items():
            source = source.replace(old, new)
        return source
    edit(name, replace)

patch = ['*** Begin Patch']
for name, (before, after) in changes.items():
    lines = list(difflib.unified_diff(before.splitlines(True), after.splitlines(True)))
    patch += ['*** Update File: ' + name] + ['@@' if line.startswith('@@') else line.rstrip('\n') for line in lines[2:]]
patch.append('*** End Patch')
(work / 'refine-copy.patch').write_text('\n'.join(patch) + '\n')
(work / 'manual-files.json').write_text(json.dumps(manual, indent=2) + '\n')
print(f'Prepared {len(changes)} refinements')
