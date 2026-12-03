const { execFileSync } = require('node:child_process')
const { existsSync, readdirSync, renameSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

function readPlist(file, run) {
  return JSON.parse(
    run('/usr/bin/plutil', ['-convert', 'json', '-o', '-', file], { encoding: 'utf8' })
  )
}

// Electron resolves Helpers by CFBundleName, which remains stable for macOS Keychain compatibility.
// Run before signing; only internal bundle/executable names change, never their display names or IDs.
function alignMacHelperBundleNames(appPath, productFilename, run = execFileSync) {
  const { CFBundleName: runtimeName } = readPlist(join(appPath, 'Contents', 'Info.plist'), run)
  if (typeof runtimeName !== 'string' || !runtimeName || /[/\\\0]/.test(runtimeName)) {
    throw new Error('The macOS application has an invalid CFBundleName')
  }
  if (runtimeName === productFilename) {
    return
  }

  const frameworks = join(appPath, 'Contents', 'Frameworks')
  const helpers = readdirSync(frameworks, { withFileTypes: true }).filter(
    (entry) =>
      entry.isDirectory() &&
      entry.name.startsWith(`${productFilename} Helper`) &&
      entry.name.endsWith('.app')
  )
  if (!helpers.some((entry) => entry.name === `${productFilename} Helper.app`)) {
    throw new Error('The macOS application is missing its primary Electron Helper')
  }
  for (const entry of helpers) {
    const source = join(frameworks, entry.name)
    const suffix = entry.name.slice(productFilename.length, -'.app'.length)
    const executable = `${runtimeName}${suffix}`
    const destination = join(frameworks, `${executable}.app`)
    if (existsSync(destination)) {
      throw new Error(`Duplicate macOS Helper bundle: ${destination}`)
    }
    const plist = join(source, 'Contents', 'Info.plist')
    const info = readPlist(plist, run)
    if (info.CFBundleExecutable !== `${productFilename}${suffix}`) {
      throw new Error(`Unexpected macOS Helper executable in ${entry.name}`)
    }
    renameSync(
      join(source, 'Contents', 'MacOS', info.CFBundleExecutable),
      join(source, 'Contents', 'MacOS', executable)
    )
    writeFileSync(plist, JSON.stringify({ ...info, CFBundleExecutable: executable }))
    run('/usr/bin/plutil', ['-convert', 'xml1', plist], { encoding: 'utf8' })
    renameSync(source, destination)
  }
}

module.exports = { alignMacHelperBundleNames }
