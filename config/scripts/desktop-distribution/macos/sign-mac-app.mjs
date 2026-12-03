import { closeSync, openSync, readSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { isMacReleaseBuild } from './macos-release-policy.cjs'

// serve-sim launches these with `simctl spawn`, whose DYLD_ROOT_PATH the hardened runtime drops (#40509).
const IOS_SIMULATOR_HELPER_PATHS = [
  '/node_modules/serve-sim/dist/simduo/serve-sim-duo-hid',
  '/node_modules/serve-sim/dist/simax/serve-sim-ax-settings'
]
const IOS_SIMULATOR_HELPER_ENTITLEMENTS = ['com.apple.security.cs.allow-dyld-environment-variables']
const MACH_O_MAGICS = new Set([
  'feedface',
  'feedfacf',
  'cefaedfe',
  'cffaedfe',
  'cafebabe',
  'cafebabf',
  'bebafeca',
  'bfbafeca'
])

export function isMachOFile(filePath) {
  if (statSync(filePath).isDirectory()) {
    return false
  }
  const fd = openSync(filePath, 'r')
  try {
    const header = Buffer.alloc(4)
    return (
      readSync(fd, header, 0, header.length, 0) === header.length &&
      MACH_O_MAGICS.has(header.toString('hex'))
    )
  } finally {
    closeSync(fd)
  }
}

export function signMacApp(options, { sign, retry }) {
  // Local installs need a stable certificate identity; only release builds require Apple's TSA.
  const releaseBuild = isMacReleaseBuild()
  const signingOptions = releaseBuild ? options : { ...options, timestamp: 'none' }
  const ignoreRules = Array.isArray(options.ignore)
    ? options.ignore
    : options.ignore
      ? [options.ignore]
      : []
  const ignored = ignoreRules.map((rule) =>
    typeof rule === 'function' ? rule : (filePath) => filePath.match(rule)
  )
  const ignore = (filePath) =>
    ignored.some((rule) => rule(filePath)) ||
    (!releaseBuild && !statSync(filePath).isDirectory() && !isMachOFile(filePath))
  const optionsForFile = (filePath, context) => {
    const fileOptions = options.optionsForFile?.(filePath, context)
    const perFileOptions = releaseBuild ? fileOptions : { ...fileOptions, timestamp: 'none' }
    return IOS_SIMULATOR_HELPER_PATHS.some((helperPath) => filePath.endsWith(helperPath))
      ? { ...perFileOptions, entitlements: IOS_SIMULATOR_HELPER_ENTITLEMENTS }
      : perFileOptions
  }
  // A custom signer bypasses electron-builder's retry wrapper.
  return retry(
    () => sign({ ...signingOptions, ignore, optionsForFile, batchCodesignCalls: true }),
    {
      retries: 3,
      interval: 5000,
      backoff: 5000
    }
  )
}

export default async function sign(options) {
  const { sign: signApplication } = await import('@electron/osx-sign')
  const builderRequire = createRequire(createRequire(import.meta.url).resolve('electron-builder'))
  const require = createRequire(builderRequire.resolve('app-builder-lib'))
  const { retry } = require('builder-util')
  const started = performance.now()
  await signMacApp(options, { sign: signApplication, retry })
  console.log(
    `[mac-sign] batched signing completed in ${Math.round(performance.now() - started)}ms`
  )
}
