import type { Translate } from '@/i18n/use-translate'
import {
  canonicalExecutionHostId,
  parseRoutableExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  PROJECT_CONTEXT_EVIDENCE,
  type ProjectContextEntry,
  type ProjectContextKind
} from '../../../../shared/project-context/project-context-contract'

export function projectContextEvidenceLabel(evidence: string, t: Translate): string {
  switch (evidence) {
    case PROJECT_CONTEXT_EVIDENCE.user:
      return t(
        'projectContext.evidence.user',
        'Explicitly stated by the user; not a claim of implementation.'
      )
    case PROJECT_CONTEXT_EVIDENCE.reviewed:
      return t('projectContext.evidence.reviewed', 'Confirmed by the user in Project context.')
    case PROJECT_CONTEXT_EVIDENCE.statement:
      return t(
        'projectContext.evidence.statement',
        'A statement awaiting verification; not an established result.'
      )
    case PROJECT_CONTEXT_EVIDENCE.diff:
      return t(
        'projectContext.evidence.diff',
        'The journal recorded a code diff. This does not establish correctness or a passing test.'
      )
    case PROJECT_CONTEXT_EVIDENCE.exit:
      return t(
        'projectContext.evidence.exit',
        'The tool recorded a process exit code; inspect the source for test coverage.'
      )
    case PROJECT_CONTEXT_EVIDENCE.noExit:
      return t('projectContext.evidence.noExit', 'No authoritative process exit code was recorded.')
    default:
      return evidence
  }
}

export function projectContextKindLabel(kind: ProjectContextKind, t: Translate): string {
  switch (kind) {
    case 'requirement':
      return t('projectContext.kind.requirement', 'Requirements')
    case 'constraint':
      return t('projectContext.kind.constraint', 'Constraints')
    case 'assignment':
      return t('projectContext.kind.assignment', 'Assignments')
    case 'change':
      return t('projectContext.kind.change', 'Code changes')
    case 'test':
      return t('projectContext.kind.test', 'Tests')
    case 'hypothesis':
      return t('projectContext.kind.hypothesis', 'Hypotheses')
  }
}

export function projectContextStatusLabel(
  status: ProjectContextEntry['status'],
  t: Translate
): string {
  switch (status) {
    case 'confirmed':
      return t('projectContext.status.confirmed', 'Confirmed')
    case 'verified':
      return t('projectContext.status.verified', 'Verified')
    case 'pending':
      return t('projectContext.status.pending', 'Pending verification')
  }
}

export function projectContextHostLabel(repo: Repo, t: Translate): string {
  const host = parseRoutableExecutionHostId(canonicalExecutionHostId(repo.executionHostId))
  if (host?.kind === 'runtime' && host.environmentId.trim()) {
    return t('projectContext.host.runtime', 'Runtime: {{name}}', { name: host.environmentId })
  }
  if (host?.kind === 'ssh' || repo.connectionId?.trim()) {
    return t('projectContext.host.ssh', 'SSH: {{name}}', {
      name: host?.kind === 'ssh' ? host.targetId : repo.connectionId
    })
  }
  if (host?.kind === 'local' || !repo.executionHostId?.trim()) {
    return t('projectContext.host.local', 'This host')
  }
  return t('projectContext.host.unknown', 'Unknown host')
}
