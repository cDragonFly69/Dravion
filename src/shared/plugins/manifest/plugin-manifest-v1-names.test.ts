import { describe, expect, it } from 'vitest'
import { upgradePluginManifestV1Names } from './plugin-manifest-v1-names'

describe('legacy plugin engine migration', () => {
  it.each([1, 2])('preserves the version constraint for manifest format %s', (manifestVersion) => {
    const legacy = Object.freeze({
      manifestVersion,
      engines: Object.freeze({ orca: '>=1.4.200' })
    })
    expect(upgradePluginManifestV1Names(legacy)).toMatchObject({
      manifestVersion,
      engines: { tavro: '>=1.4.200' }
    })
    expect(legacy.engines).toEqual({ orca: '>=1.4.200' })
    expect(
      upgradePluginManifestV1Names({
        ...legacy,
        engines: { orca: '>=1.0.0', tavro: '>=1.4.273' }
      })
    ).toMatchObject({ engines: { tavro: '>=1.4.273' } })
  })
})
