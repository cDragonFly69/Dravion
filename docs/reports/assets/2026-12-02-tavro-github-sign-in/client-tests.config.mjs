import { resolve } from 'node:path'
import { UNIT_SETUP_FILES } from '../../../../config/scripts/ci/unit-selection/dependency-graph/ci-unit-files.mjs'
import { createWorkspaceSourceResolver } from '../../../../config/scripts/workspace/source-exports/workspace-source-exports.mjs'

const root = resolve(import.meta.dirname, '../../../..')
export default {
  root,
  resolve: { alias: createWorkspaceSourceResolver(root).aliases },
  test: {
    include: [
      'src/main/tavro-profiles/cloud-auth/profile-cloud-auth-config.test.ts',
      'src/main/tavro-profiles/cloud-auth/profile-cloud-avatar.test.ts',
      'src/main/tavro-profiles/cloud-auth/profile-cloud-device-reporting.test.ts',
      'src/main/tavro-profiles/cloud-auth/active-team-capabilities.test.ts',
      'src/main/tavro-profiles/cloud-session/profile-cloud-session-commit.test.ts',
      'src/main/tavro-profiles/cloud-session/profile-cloud-session-refresh.test.ts',
      'src/main/tavro-profiles/cloud-console/cloud-console-link.test.ts',
      'src/main/artifacts/artifact-share-record-store.test.ts',
      'src/main/tavro-profiles/tavro-cloud-server-sign-in-requests.test.ts',
      'src/main/runtime/mobile-cloud-relay/session-lifecycle/relay-renewal-origin.test.ts'
    ],
    setupFiles: UNIT_SETUP_FILES,
    exclude: ['**/node_modules/**', '**/.git/**', '**/.worktrees/**', '**/.dravion/**'],
    environment: 'node',
    maxWorkers: 2,
    testTimeout: 12000,
    hookTimeout: 12000
  }
}
