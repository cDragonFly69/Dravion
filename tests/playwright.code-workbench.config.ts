import { existsSync } from 'node:fs'
import path from 'node:path'
import config from './playwright.config'

const root = process.cwd()
for (const entry of ['out/main/index.js', 'out/cli/index.js']) {
  if (!existsSync(path.join(root, entry))) {
    throw new Error(
      'Build the Electron app in E2E mode and the CLI before running Code workbench checks.'
    )
  }
}

// The existing fixtures own isolated repos/profiles; reuse the build without installing a global CLI.
export default {
  ...config,
  globalSetup: undefined,
  projects: config.projects?.map((project) => ({
    ...project,
    testMatch: '**/golden-code-workbench.spec.ts'
  })),
  outputDir: '../.cache/code-workbench-e2e'
}
