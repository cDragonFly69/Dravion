import type { TavroRuntimeService } from '../../runtime/tavro-runtime'
import type { WorkspaceCleanupRunner } from './workspace-cleanup-runner'

// Keyed by runtime: desktop main and tavrod each own one runner for their own repos.
const runners = new WeakMap<TavroRuntimeService, WorkspaceCleanupRunner>()

export function setWorkspaceCleanupRunner(
  runtime: TavroRuntimeService,
  runner: WorkspaceCleanupRunner
): void {
  runners.set(runtime, runner)
}

export function getWorkspaceCleanupRunner(
  runtime: TavroRuntimeService
): WorkspaceCleanupRunner | undefined {
  return runners.get(runtime)
}

export function requireWorkspaceCleanupRunner(runtime: TavroRuntimeService): WorkspaceCleanupRunner {
  const runner = runners.get(runtime)
  if (!runner) {
    throw new Error('Workspace cleanup is not running on this host.')
  }
  return runner
}
