import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const patchMainActivityDensity = require('../plugins/android-window-density.js')
  .patchMainActivity as (contents: string) => string
const patchMainActivityNavigation = require('../plugins/android-navigation-bar-theme.js')
  .patchMainActivity as (contents: string) => string
const patchAndroidReleaseSigning = require('../plugins/android-release-signing.js')
  .patchAppBuildGradle as (contents: string) => string
const patchIosPodfile = require('../plugins/ios-pod-deployment-target-floor.js').patchPodfile as (
  contents: string
) => string
const patchIosSceneDelegate = require('../plugins/ios-scene-lifecycle.js').patchSceneDelegate as (
  contents: string
) => string

describe('mobile generated identity marker migration', () => {
  it('rewrites old generated markers without duplicating platform configuration', () => {
    const fixtures: [string, (contents: string) => string][] = [
      ['// orca: window density', patchMainActivityDensity],
      ['// orca: navigation bar theme', patchMainActivityNavigation],
      ['// orca: release signing', patchAndroidReleaseSigning],
      ['# orca: pod deployment target floor', patchIosPodfile],
      ['// orca: UIScene reconnect', patchIosSceneDelegate]
    ]

    for (const [legacyMarker, patch] of fixtures) {
      const updated = patch(legacyMarker)
      expect(updated).toContain('tavro:')
      expect(updated).not.toContain('orca:')
      expect(patch(updated)).toBe(updated)
    }
  })
})
