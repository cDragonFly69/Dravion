const assert = require('node:assert/strict')
const test = require('node:test')
const { isMacReleaseBuild } = require('./macos-release-policy.cjs')

test('every Tavro macOS release channel enables release signing policy', () => {
  for (const flag of [
    'TAVRO_MAC_RELEASE',
    'TAVRO_MAC_HOURLY',
    'TAVRO_MAC_DAILY',
    'TAVRO_MAC_ADHOC'
  ]) {
    assert.equal(isMacReleaseBuild({ [flag]: '1' }), true, flag)
  }
})

test('unrecognized, disabled, and unrecognized build flags do not enable release policy', () => {
  for (const env of [
    {},
    { TAVRO_MAC_RELEASE: 'true' },
    { TAVRO_MAC_HOURLY: '0' },
    { TAVRO_MAC_PUBLISH: '1' }
  ]) {
    assert.equal(isMacReleaseBuild(env), false)
  }
})
