import { describe, expect, it } from 'vitest'
import {
  assertWorkbenchRelativePath,
  isWorkbenchEnvelope,
  isWorkbenchRequest,
  CODE_WORKBENCH_CHANNEL
} from './workbench-protocol'
import { CodeFileBaselines } from './file-baselines'
import { getWorkbenchMessageOrigins } from './workbench-message-origin'

describe('Code workbench file boundaries', () => {
  it('uses opaque message origins for local files and preserves web origin boundaries', () => {
    expect(getWorkbenchMessageOrigins({ protocol: 'file:', origin: 'file://' })).toEqual({
      receiveOrigin: 'null',
      targetOrigin: '*'
    })
    expect(getWorkbenchMessageOrigins({ protocol: 'file:', origin: 'null' })).toEqual({
      receiveOrigin: 'null',
      targetOrigin: '*'
    })
    expect(
      getWorkbenchMessageOrigins({ protocol: 'http:', origin: 'http://localhost:5173' })
    ).toEqual({ receiveOrigin: 'http://localhost:5173', targetOrigin: 'http://localhost:5173' })
    expect(
      getWorkbenchMessageOrigins({ protocol: 'https:', origin: 'https://tavro.example' })
    ).toEqual({
      receiveOrigin: 'https://tavro.example',
      targetOrigin: 'https://tavro.example'
    })
  })

  it('rejects traversal and absolute paths before dispatching file operations', () => {
    for (const path of [
      '../secret',
      'src/../../secret',
      '/etc/passwd',
      'C:/secret',
      'C:secret',
      '\\\\host\\share',
      'src\\..\\secret',
      'a\0b'
    ]) {
      expect(() => assertWorkbenchRelativePath(path)).toThrow()
    }
    expect(() => assertWorkbenchRelativePath('src/代码.ts')).not.toThrow()
    expect(() => assertWorkbenchRelativePath('')).not.toThrow()
    expect(
      isWorkbenchRequest({
        type: 'request',
        id: 1,
        operation: 'writeFile',
        args: { path: 'src/app.ts', content: 'new' }
      })
    ).toBe(false)
    expect(
      isWorkbenchEnvelope(
        { channel: CODE_WORKBENCH_CHANNEL, session: 'old-project', message: { type: 'hello' } },
        'current-project'
      )
    ).toBe(false)
  })

  it('keeps the edit baseline when conflict comparison reads newer disk bytes', () => {
    const baselines = new CodeFileBaselines()
    baselines.observeRead('src/app.ts', 'first-read', false)
    baselines.observeRead('src/app.ts', 'agent-edit', true)
    expect(baselines.forWrite('src/app.ts')).toBe('first-read')
    baselines.didWrite('src/app.ts', 'saved-edit')
    expect(baselines.forWrite('src/app.ts')).toBe('saved-edit')
    expect(() => baselines.forWrite('never-opened.ts')).toThrow()
  })
})
