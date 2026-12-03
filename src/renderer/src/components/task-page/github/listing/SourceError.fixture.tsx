import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { TaskPageGitHubSourceError } from './SourceError'
import { classifiedCodeHostError } from '../../../../../../shared/source-control/code-host-failure-copy'

function SourceSetup({ signedOut = false }: { signedOut?: boolean }): React.JSX.Element {
  return (
    <div className="bg-background p-4">
      <TaskPageGitHubSourceError
        error={{
          ...classifiedCodeHostError(
            signedOut ? 'permission_denied' : 'unknown',
            signedOut ? 'github.authRequired' : 'github.cliUnavailable',
            signedOut
              ? 'To get started with GitHub CLI, please run: gh auth login'
              : 'spawn gh ENOENT'
          ),
          source: { owner: 'example', repo: 'project', host: 'github.example.com' }
        }}
        hostLabel="Mac"
        disabled={false}
        retrying={false}
        onRetry={() => {}}
      />
    </div>
  )
}

export const missingCli = defineFixture({ width: 1100, render: () => <SourceSetup /> })
export const missingCliNarrow = defineFixture({ width: 390, render: () => <SourceSetup /> })
export const signedOut = defineFixture({ width: 1100, render: () => <SourceSetup signedOut /> })
