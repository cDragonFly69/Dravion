import assert from 'node:assert/strict'
import { test } from 'vitest'
import {
  matchesPinnedRequirement,
  parseSigningIdentities,
  selectLocalSigningIdentity
} from './local-mac-signing.cjs'

test('a pinned signer cannot silently rotate, disappear or downgrade to ad-hoc', () => {
  const identities = parseSigningIdentities(
    '  1) AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA "Apple Development: Local (TEAM)"\n' +
      '  2) BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB "Developer ID Application: Other (OTHER)"\n' +
      '  3) CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC "Apple Distribution: Store (TEAM)"\n' +
      '  4) DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD "Apple Development: Expired (TEAM)" (CSSMERR_TP_CERT_EXPIRED)\n'
  )
  const expected = {
    sha1: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
    name: 'Apple Development: Local (TEAM)'
  }
  assert.deepEqual(identities, [
    expected,
    {
      sha1: 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB',
      name: 'Developer ID Application: Other (OTHER)'
    }
  ])
  const pinned = { version: 1, ...expected }
  assert.deepEqual(selectLocalSigningIdentity(identities, pinned), expected)
  assert.deepEqual(selectLocalSigningIdentity(identities, null, [expected.name]), expected)
  for (const selector of ['-', null, '', identities[1].sha1]) {
    assert.throws(() => selectLocalSigningIdentity(identities, pinned, [selector]))
  }
  assert.throws(() => selectLocalSigningIdentity(identities, null), /unique/)
  assert.throws(() => selectLocalSigningIdentity(identities.slice(1), pinned), /unique/)
  assert.throws(
    () => selectLocalSigningIdentity(identities, { version: 2, ...expected }),
    /Invalid/
  )
})

test('an existing Tavro signing pin accepts only the identifier change to Tavro', () => {
  const certificateRequirement = 'anchor apple generic and certificate leaf[subject.CN] = "Local"'
  const oldRequirement = `identifier "com.stablyai.orca" and ${certificateRequirement}`
  const newRequirement = `identifier "com.stablyai.tavro" and ${certificateRequirement}`

  assert.equal(matchesPinnedRequirement(oldRequirement, newRequirement, 'com.stablyai.tavro'), true)
  assert.equal(matchesPinnedRequirement(newRequirement, newRequirement, 'com.stablyai.tavro'), true)
  assert.equal(matchesPinnedRequirement(newRequirement, oldRequirement, 'com.stablyai.orca'), false)
  assert.equal(
    matchesPinnedRequirement(
      oldRequirement,
      newRequirement.replace('Local', 'Other'),
      'com.stablyai.tavro'
    ),
    false
  )
})
