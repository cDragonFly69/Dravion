const { execFileSync } = require('node:child_process')
const { existsSync, mkdirSync, readdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

// AppKit reads the localized name; Electron's encryption identity reads the raw Info.plist.
function writeMacLocalizedAppName(appPath, name, run = execFileSync) {
  if (typeof name !== 'string' || !name.trim() || /[\0\r\n]/.test(name)) {
    throw new Error('The macOS application has an invalid display name')
  }
  const resources = join(appPath, 'Contents', 'Resources')
  const frameworkResources = join(
    appPath,
    'Contents',
    'Frameworks',
    'Electron Framework.framework',
    'Resources'
  )
  const localizations = new Set(['en.lproj'])
  for (const directory of [resources, frameworkResources]) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name.endsWith('.lproj')) {
        localizations.add(entry.name)
      }
    }
  }
  for (const locale of localizations) {
    const directory = join(resources, locale)
    const file = join(directory, 'InfoPlist.strings')
    const existing = existsSync(file)
      ? JSON.parse(
          run('/usr/bin/plutil', ['-convert', 'json', '-o', '-', file], { encoding: 'utf8' })
        )
      : {}
    if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
      throw new Error(`Invalid localized application metadata: ${file}`)
    }
    mkdirSync(directory, { recursive: true })
    writeFileSync(
      file,
      JSON.stringify({ ...existing, CFBundleName: name, CFBundleDisplayName: name })
    )
    run('/usr/bin/plutil', ['-convert', 'xml1', file], { encoding: 'utf8' })
  }
  return [...localizations].sort()
}

module.exports = { writeMacLocalizedAppName }
