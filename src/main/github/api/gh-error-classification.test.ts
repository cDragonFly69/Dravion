import { describe, expect, it } from 'vitest'
import { classifyListIssuesError, classifyListPrsError } from './gh-error-classification'

describe('GitHub list setup failures', () => {
  it('retains launch failures for both lists without presenting them as API or permission errors', () => {
    const error = Object.assign(new Error('spawn gh ENOENT'), {
      code: 'ENOENT',
      syscall: 'spawn gh',
      path: 'gh'
    })
    for (const classify of [classifyListIssuesError, classifyListPrsError]) {
      expect(classify(error)).toEqual({
        type: 'unknown',
        code: 'github.cliUnavailable',
        message:
          'GitHub CLI (gh) could not start. Install it on the source host and check its PATH, then retry.',
        detail: 'spawn gh ENOENT'
      })
    }
  })

  it('recognizes authentication diagnostics carried separately from the process message', () => {
    const error = Object.assign(new Error('Process exited with code 4'), {
      stderr: 'To get started with GitHub CLI, please run: gh auth login'
    })
    expect(classifyListIssuesError(error)).toMatchObject({
      type: 'permission_denied',
      code: 'github.authRequired',
      detail: 'To get started with GitHub CLI, please run: gh auth login'
    })
  })

  it('keeps repository permissions, outages, and unknown diagnostics distinct from setup', () => {
    expect(classifyListIssuesError('HTTP 403: Resource not accessible by integration')).toEqual({
      type: 'permission_denied',
      message:
        "You don't have permission to read issues for this repository. Check your GitHub token scopes."
    })
    expect(classifyListIssuesError('HTTP 404: Not Found').type).toBe('not_found')
    expect(classifyListIssuesError('API rate limit exceeded (HTTP 403)').type).toBe('rate_limited')
    expect(classifyListIssuesError('connect ETIMEDOUT: timeout').type).toBe('network_error')
    expect(classifyListIssuesError('Repository author is unknown')).toEqual({
      type: 'unknown',
      message: 'Failed to load issues: Repository author is unknown'
    })
  })
})
