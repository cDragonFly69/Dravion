const { execFileSync, spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} = require('node:fs')
const { tmpdir } = require('node:os')
const { dirname, join } = require('node:path')
const { compatibility } = require('../../../../src/shared/product/product-identity.json')

function parseSigningIdentities(output) {
  return [...output.matchAll(/^\s*\d+\) ([A-F0-9]{40}) "([^"]+)"\s*$/gm)]
    .map(([, sha1, name]) => ({ sha1, name }))
    .filter(({ name }) =>
      /^(Apple Development|Mac Developer|Developer ID Application): /.test(name)
    )
}

function selectLocalSigningIdentity(identities, pinned, selectors = []) {
  if (pinned && (pinned.version !== 1 || !/^[A-F0-9]{40}$/.test(pinned.sha1))) {
    throw new Error('Invalid local signing pin. Inspect .dravion/macos-signing-identity.json.')
  }
  let candidates = identities
  if (pinned) {
    candidates = candidates.filter(({ sha1 }) => sha1 === pinned.sha1)
  }
  for (const selector of selectors) {
    if (selector === undefined) {
      continue
    }
    if (typeof selector !== 'string' || !selector.trim() || selector === '-') {
      throw new Error(
        'Installable macOS builds require a certificate; unsigned/ad-hoc signing is forbidden.'
      )
    }
    candidates = candidates.filter(({ sha1, name }) => selector === sha1 || selector === name)
  }
  if (candidates.length !== 1) {
    throw new Error(
      'No unique stable macOS signing identity. Install/unlock the pinned certificate, or select one exact name/SHA-1 with CSC_NAME. Inspect .dravion/macos-signing-identity.json before intentionally changing identity.'
    )
  }
  return candidates[0]
}

function prepareLocalMacSigning(packager, pinPath, env = process.env) {
  if (process.platform !== 'darwin') {
    throw new Error('Local macOS signing requires a macOS host.')
  }
  const mac = packager.platformSpecificBuildOptions
  if (mac.forceCodeSigning === false || packager.config.forceCodeSigning === false) {
    throw new Error('Installable macOS builds cannot disable forceCodeSigning.')
  }
  const pinned = existsSync(pinPath) ? JSON.parse(readFileSync(pinPath, 'utf8')) : null
  const output = execFileSync('/usr/bin/security', ['find-identity', '-v', '-p', 'codesigning'], {
    encoding: 'utf8',
    timeout: 15000
  })
  const identity = selectLocalSigningIdentity(parseSigningIdentities(output), pinned, [
    mac.identity,
    env.CSC_NAME,
    env.TAVRO_COMPUTER_MACOS_SIGN_IDENTITY
  ])
  if (!pinned) {
    mkdirSync(dirname(pinPath), { recursive: true })
    writeFileSync(pinPath, `${JSON.stringify({ version: 1, ...identity }, null, 2)}\n`, {
      flag: 'wx',
      mode: 0o600
    })
  }
  mac.identity = identity.sha1
  mac.type = identity.name.startsWith('Developer ID Application:') ? 'distribution' : 'development'
  mac.forceCodeSigning = true
  console.log(`[mac-sign] pinned local certificate: ${identity.name}`)
  return { ...identity, pinPath }
}

function codesignOutput(args) {
  const result = spawnSync('/usr/bin/codesign', args, { encoding: 'utf8', timeout: 60000 })
  if (result.error || result.status !== 0) {
    throw new Error(`codesign failed: ${result.error?.message ?? result.stderr ?? result.status}`)
  }
  return `${result.stdout}${result.stderr}`
}

function matchesPinnedRequirement(pinned, signed, appId) {
  if (pinned === signed) {
    return true
  }
  const { legacyMacBundleId, macBundleId } = compatibility
  const legacyPrefix = `identifier "${legacyMacBundleId}" and `
  // Allow the one-way Tavro rename only when every other signing constraint is identical.
  return (
    appId === macBundleId &&
    typeof pinned === 'string' &&
    pinned.startsWith(legacyPrefix) &&
    signed === `identifier "${macBundleId}" and ${pinned.slice(legacyPrefix.length)}`
  )
}

function verifyLocalMacSignature(appPath, identity, appId) {
  codesignOutput(['--verify', '--deep', '--strict', appPath])
  const details = codesignOutput(['-d', '--verbose=4', appPath])
  const requirement = codesignOutput(['-d', '-r-', appPath]).match(/^designated => (.+)$/m)?.[1]
  const teamId = details.match(/^TeamIdentifier=(.+)$/m)?.[1]
  const identifier = details.match(/^Identifier=(.+)$/m)?.[1]
  if (
    identifier !== appId ||
    !teamId ||
    teamId === 'not set' ||
    !requirement ||
    /\bcdhash\b/.test(requirement) ||
    /^Signature=adhoc$/m.test(details)
  ) {
    throw new Error('Packaged app does not have the required stable certificate identity.')
  }
  const temporary = mkdtempSync(join(tmpdir(), 'tavro-public-signing-certificate-'))
  try {
    const prefix = join(temporary, 'certificate-')
    codesignOutput(['-d', `--extract-certificates=${prefix}`, appPath])
    const sha1 = createHash('sha1')
      .update(readFileSync(`${prefix}0`))
      .digest('hex')
      .toUpperCase()
    if (sha1 !== identity.sha1) {
      throw new Error('Packaged certificate differs from the pinned identity.')
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
  const pinned = JSON.parse(readFileSync(identity.pinPath, 'utf8'))
  if (
    pinned.sha1 !== identity.sha1 ||
    (pinned.requirement && !matchesPinnedRequirement(pinned.requirement, requirement, appId)) ||
    (pinned.teamId && pinned.teamId !== teamId)
  ) {
    throw new Error('Signing identity changed during packaging; refusing the app.')
  }
  const verified = { ...pinned, teamId, requirement }
  writeFileSync(identity.pinPath, `${JSON.stringify(verified, null, 2)}\n`, { mode: 0o600 })
  return verified
}

module.exports = {
  matchesPinnedRequirement,
  parseSigningIdentities,
  selectLocalSigningIdentity,
  prepareLocalMacSigning,
  verifyLocalMacSignature
}
