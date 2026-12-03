import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import * as asar from '@electron/asar'

const application = '/Applications/Muyu.app'
const archive = `${application}/Contents/Resources/app.asar`
const hash = (data) => createHash('sha256').update(data).digest('hex')
const read = (file) => asar.extractFile(archive, file)
const stylesheet = 'out/renderer/assets/client-Te-lvDJf.css'
const chrome = 'out/renderer/assets/App-v7OwHBof.js'
const tabs = 'out/renderer/assets/WorkspacePaneOverlayLayers-u1R7A_HW.js'
const css = read(stylesheet).toString()
const tabSource = read(tabs).toString()
assert.ok(css.includes('.titlebar-left{') && css.includes('height:36px'))
assert.ok(css.includes('.titlebar-traffic-light-pad{width:calc(80px'))
assert.ok(tabSource.includes('h-full px-1.5 text-xs'))
const result = {
  reference: {
    product: 'Muyu',
    version: execFileSync(
      '/usr/libexec/PlistBuddy',
      ['-c', 'Print :CFBundleShortVersionString', `${application}/Contents/Info.plist`],
      { encoding: 'utf8' }
    ).trim(),
    archiveSHA256: hash(readFileSync(archive)),
    resources: [stylesheet, chrome, tabs].map((file) => ({ file, sha256: hash(read(file)) }))
  },
  observed: {
    inspection: 'Read-only installed package style inspection; no live reference screenshot',
    headerHeight: 36,
    macTrafficLightGutter: 80,
    tabHorizontalPadding: 6,
    tabFontSize: 12,
    titlebarIconTrailingMargin: 8,
    layout: 'Window controls, navigation, scrolling tabs and new-tab action have distinct regions.'
  },
  adaptation: {
    headerHeight: 48,
    tabRowHeight: 44,
    tabFontSize: 14,
    tabLeadingIcon: 18,
    tabLeadingPadding: 12,
    iconLabelGap: 8,
    closeTarget: 32,
    createTarget: 36,
    touchTarget: 44,
    reason:
      'Keep the reference region separation while honoring the user’s larger click-target requirement and Dravion’s additional Code-mode control.'
  },
  privateImplementationCopied: false,
  accountsOrMessagesRead: false,
  sourceReuse:
    'Existing Orca TabBar, TitlebarLeftControls, Button, ResizeObserver and fixture host in this repository'
}
writeFileSync(new URL('reference.json', import.meta.url), `${JSON.stringify(result, null, 2)}\n`)
console.log(JSON.stringify(result))
