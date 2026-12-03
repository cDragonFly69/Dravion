import {
  CODE_WORKBENCH_CHANNEL,
  CODE_WORKBENCH_REQUEST_TIMEOUT,
  isWorkbenchEnvelope,
  type WorkbenchMessage,
  type WorkbenchOperation,
  type WorkbenchOperations,
  type WorkbenchProject,
  type WorkbenchErrorCode
} from '../../shared/code-workbench/workbench-protocol'
import { getWorkbenchMessageOrigins } from '../../shared/code-workbench/workbench-message-origin'
import { CancellationError } from '@codingame/monaco-vscode-api/vscode/vs/base/common/errors'

export class HostBridgeError extends Error {
  constructor(
    message: string,
    readonly code: WorkbenchErrorCode
  ) {
    super(message)
  }
}

export class WorkbenchHostBridge {
  private readonly session = new URLSearchParams(location.hash.slice(1)).get('session') ?? ''
  private readonly origins = getWorkbenchMessageOrigins(location)
  private nextId = 0
  private readonly pending = new Map<
    number,
    {
      resolve: (result: unknown) => void
      reject: (error: Error) => void
      cleanup: () => void
    }
  >()
  private readonly listeners = new Set<(message: WorkbenchMessage) => void>()

  constructor() {
    window.addEventListener('message', (event) => {
      if (
        event.source !== window.parent ||
        event.origin !== this.origins.receiveOrigin ||
        !isWorkbenchEnvelope(event.data, this.session)
      ) {
        return
      }
      const message = event.data.message
      if (message.type === 'response' || message.type === 'failure') {
        const pending = this.pending.get(message.id)
        if (!pending) {
          return
        }
        this.pending.delete(message.id)
        pending.cleanup()
        if (message.type === 'failure') {
          pending.reject(new HostBridgeError(message.error.message, message.error.code))
        } else {
          pending.resolve(message.result)
        }
      } else {
        for (const listener of this.listeners) {
          listener(message)
        }
      }
    })
  }

  send(message: WorkbenchMessage): void {
    window.parent.postMessage(
      { channel: CODE_WORKBENCH_CHANNEL, session: this.session, message },
      this.origins.targetOrigin
    )
  }

  subscribe(listener: (message: WorkbenchMessage) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  connect(): Promise<WorkbenchProject> {
    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        unsubscribe()
        reject(new Error('Tavro did not connect this project to the Code workbench.'))
      }, CODE_WORKBENCH_REQUEST_TIMEOUT)
      const unsubscribe = this.subscribe((message) => {
        if (message.type !== 'init') {
          return
        }
        clearTimeout(timeout)
        unsubscribe()
        resolve(message.project)
      })
      this.send({ type: 'hello' })
    })
  }

  request<K extends WorkbenchOperation>(
    operation: K,
    args: WorkbenchOperations[K]['args'],
    signal?: AbortSignal
  ): Promise<WorkbenchOperations[K]['result']> {
    if (signal?.aborted) {
      return Promise.reject(new CancellationError())
    }
    const id = ++this.nextId
    return new Promise((resolve, reject) => {
      const cancel = (error: Error): void => {
        this.pending.delete(id)
        cleanup()
        this.send({ type: 'cancel', id })
        reject(error)
      }
      const onAbort = (): void => cancel(new CancellationError())
      const timeout = window.setTimeout(
        () => cancel(new Error('Code workbench request timed out.')),
        CODE_WORKBENCH_REQUEST_TIMEOUT
      )
      const cleanup = (): void => {
        clearTimeout(timeout)
        signal?.removeEventListener('abort', onAbort)
      }
      this.pending.set(id, {
        resolve: (result) => resolve(result as WorkbenchOperations[K]['result']),
        reject,
        cleanup
      })
      signal?.addEventListener('abort', onAbort, { once: true })
      this.send({ type: 'request', id, operation, args } as WorkbenchMessage)
    })
  }
}
