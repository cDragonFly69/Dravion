import path from 'node:path'
import config from '../../../../tests/playwright.config'

const root = path.resolve(__dirname, '../../../..')
const run = process.env.DRAVION_ACCEPTANCE_RUN ?? 'recheck-e2e'
const destination = path.join(root, '.dravion/full-acceptance')

export default {
  ...config,
  globalSetup: undefined,
  testDir: path.join(root, 'tests/e2e'),
  globalTeardown: path.join(root, 'tests/e2e/global-teardown.ts'),
  workers: 1,
  reporter: [['list'], ['json', { outputFile: path.join(destination, `${run}-result.json`) }]],
  outputDir: path.join(destination, `${run}-artifacts`)
}
