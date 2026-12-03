import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { getE2ECompletedOnboardingProfile } from '../../e2e/desktop/electron-fixtures/e2e-completed-onboarding-profile'

export function createPackagedCodeFixture(evidence: string) {
  const temp = mkdtempSync('/private/tmp/dravion-code-mode-smoke-')
  const userDataDir = path.join(temp, 'profile')
  const project = path.join(temp, 'current-project')
  const otherWorktree = path.join(temp, 'older-worktree')
  const folder = path.join(temp, 'plain-folder')
  const subfolder = path.join(project, 'src')
  for (const directory of [userDataDir, subfolder, folder, path.join(evidence, 'verification')]) {
    mkdirSync(directory, { recursive: true })
  }
  const filePath = path.join(project, 'review.ts')
  const current = 'export const revision = "latest checkout"\n'
  writeFileSync(filePath, 'export const revision = "older checkout"\n')
  writeFileSync(path.join(subfolder, 'nested.ts'), 'export const nested = "selected subfolder"\n')
  writeFileSync(path.join(folder, 'plain.ts'), 'export const folder = "ordinary folder"\n')
  execFileSync('git', ['init', '-b', 'main', project], { stdio: 'ignore' })
  execFileSync('git', ['-C', project, 'add', '.'])
  execFileSync(
    'git',
    [
      '-C',
      project,
      '-c',
      'user.name=Dravion Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-m',
      'Initialize disposable fixture'
    ],
    { stdio: 'ignore' }
  )
  execFileSync('git', ['-C', project, 'worktree', 'add', '-b', 'older-copy', otherWorktree], {
    stdio: 'ignore'
  })
  writeFileSync(filePath, current)
  const seed = getE2ECompletedOnboardingProfile()
  writeFileSync(
    path.join(userDataDir, 'orca-data.json'),
    JSON.stringify({
      ...seed,
      settings: { ...seed.settings, theme: 'dark', uiLanguage: 'zh', experimentalAppRail: true }
    })
  )
  return { temp, userDataDir, project, otherWorktree, folder, subfolder, filePath, current }
}
