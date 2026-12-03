import { defineFixture } from '../../../component-fixtures/component-fixture'
import { setRendererUiLanguage } from '@/i18n/i18n'
import { useAppStore } from '@/store'
import type { Repo } from '../../../../../shared/repository/repo-types'
import Landing from './Landing'

const githubRepo: Repo = {
  id: 'landing-preview-project',
  displayName: 'Example project',
  path: '/home/fixture/project',
  badgeColor: 'gray',
  addedAt: 1,
  kind: 'git',
  gitRemoteIdentity: {
    canonicalKey: 'github.com/example/project',
    remoteName: 'origin',
    remoteUrl: 'https://github.com/example/project.git'
  }
}

function landingFixture({
  width = 1200,
  height = 720,
  repos = [githubRepo],
  gitInstalled = true,
  language = 'zh'
}: {
  width?: number
  height?: number
  repos?: Repo[]
  gitInstalled?: boolean
  language?: 'zh' | 'en'
} = {}) {
  return defineFixture({
    width,
    store: {
      repos,
      preflightStatus: {
        git: { installed: gitInstalled },
        gh: { installed: false, authenticated: false }
      },
      refreshPreflightStatus: async () => {}
    },
    setup: () => {
      for (const issue of ['gh', 'gh-auth']) {
        localStorage.removeItem(`tavro.preflightBanner.dismissed.${issue}`)
      }
      useAppStore.setState(({ settings }) =>
        settings ? { settings: { ...settings, uiLanguage: language } } : {}
      )
    },
    interact: () => setRendererUiLanguage(language),
    render: () => (
      <div className="relative" style={{ height }}>
        <Landing />
      </div>
    )
  })
}

export const projects = landingFixture()
export const narrow = landingFixture({ width: 390, height: 760 })
export const empty = landingFixture({ width: 1024, height: 620, repos: [] })
export const gitMissing = landingFixture({ gitInstalled: false })
export const english = landingFixture({ language: 'en' })
