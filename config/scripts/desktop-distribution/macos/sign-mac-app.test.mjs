import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { isMachOFile, signMacApp } from './sign-mac-app.mjs'

async function captureSigningOptions(options) {
  let captured
  await signMacApp(options, {
    sign: async (value) => {
      captured = value
    },
    retry: (attempt) => attempt()
  })
  return captured
}

test('local macOS app signing disables the Apple timestamp service', async () => {
  const previous = process.env.TAVRO_MAC_RELEASE
  delete process.env.TAVRO_MAC_RELEASE
  try {
    const options = await captureSigningOptions({})
    assert.equal(options.timestamp, 'none')
    assert.equal(options.optionsForFile('/tmp/Tavro.app', { platform: 'darwin' }).timestamp, 'none')
    assert.equal(options.batchCodesignCalls, true)
  } finally {
    if (previous === undefined) {
      delete process.env.TAVRO_MAC_RELEASE
    } else {
      process.env.TAVRO_MAC_RELEASE = previous
    }
  }
})

test('local signing skips data files while keeping Mach-O files and bundles signed', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'tavro-mac-sign-test-'))
  const imagePath = join(directory, 'image.png')
  const bundlePath = join(directory, 'Helper.app')
  mkdirSync(bundlePath)
  writeFileSync(imagePath, Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  try {
    const options = await captureSigningOptions({ ignore: [/existing-ignore/] })
    assert.equal(isMachOFile(process.execPath), true)
    assert.equal(isMachOFile(imagePath), false)
    assert.equal(options.ignore(imagePath), true)
    assert.equal(options.ignore(process.execPath), false)
    assert.equal(options.ignore(bundlePath), false)
    assert.equal(options.ignore('/existing-ignore/resource'), true)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('release macOS app signing preserves the Apple timestamp configuration', async () => {
  for (const releaseFlag of [
    'TAVRO_MAC_RELEASE',
    'TAVRO_MAC_HOURLY',
    'TAVRO_MAC_DAILY',
    'TAVRO_MAC_ADHOC'
  ]) {
    const previous = process.env[releaseFlag]
    process.env[releaseFlag] = '1'
    try {
      const options = await captureSigningOptions({ timestamp: 'http://timestamp.example' })
      assert.equal(options.timestamp, 'http://timestamp.example', releaseFlag)
    } finally {
      if (previous === undefined) {
        delete process.env[releaseFlag]
      } else {
        process.env[releaseFlag] = previous
      }
    }
  }
})

test('release signing does not skip non-Mach-O bundle resources', async () => {
  const previous = process.env.TAVRO_MAC_RELEASE
  process.env.TAVRO_MAC_RELEASE = '1'
  const directory = mkdtempSync(join(tmpdir(), 'tavro-mac-sign-test-'))
  const imagePath = join(directory, 'image.png')
  writeFileSync(imagePath, Buffer.from([0x89, 0x50, 0x4e, 0x47]))
  try {
    const options = await captureSigningOptions({})
    assert.equal(options.ignore(imagePath), false)
  } finally {
    rmSync(directory, { recursive: true, force: true })
    if (previous === undefined) {
      delete process.env.TAVRO_MAC_RELEASE
    } else {
      process.env.TAVRO_MAC_RELEASE = previous
    }
  }
})
