const assert = require('node:assert/strict')
const { test } = require('node:test')
const { deriveExecutableUuid } = require('./macos-executable-uuid.cjs')

const EXPECTED_UUIDS = new Map([
  [16777223, 'F7918F6AD7C887A1AE5C558B10739B7A'],
  [16777228, '57694595F6A78465B30D0B5FC4452625']
])

test('the Tavro bundle ID preserves the legacy macOS executable UUID per architecture', () => {
  for (const [cpuType, expected] of EXPECTED_UUIDS) {
    assert.equal(
      deriveExecutableUuid('com.stablyai.tavro', 'Tavro', cpuType).toString('hex').toUpperCase(),
      expected
    )
    assert.equal(
      deriveExecutableUuid('com.stablyai.orca', 'Tavro', cpuType).toString('hex').toUpperCase(),
      expected
    )
  }
})
