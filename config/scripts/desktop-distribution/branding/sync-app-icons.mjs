import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '../../../..')
const iconSources = {
  'assets/brand/tavro-mark.svg': [
    'resources/logo.svg',
    'resources/icon-source/icon.icon/Assets/logo.svg'
  ],
  'assets/brand/tavro-app-icon.icns': ['resources/build/icon.icns'],
  'assets/brand/tavro-app-icon.ico': ['resources/build/icon.ico'],
  'assets/brand/png/tavro-app-icon@2x.png': [
    'resources/build/icon.png',
    'resources/icon.png',
    'resources/icon-dev.png',
    'resources/icon-dev-mac.png'
  ],
  'assets/brand/png/tavro-menu-bar-template.png': ['resources/tray/tavro-menu-barTemplate.png'],
  'assets/brand/png/tavro-menu-bar-template@2x.png': [
    'resources/tray/tavro-menu-barTemplate@2x.png'
  ]
}

for (const [source, destinations] of Object.entries(iconSources)) {
  for (const destination of destinations) {
    copyFileSync(resolve(root, source), resolve(root, destination))
    console.log(`[app-icons] ${destination}`)
  }
}
