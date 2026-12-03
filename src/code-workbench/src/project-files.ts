import {
  FileChangeType,
  FileSystemProviderCapabilities,
  FileType,
  FileSystemProviderError,
  FileSystemProviderErrorCode,
  type IFileSystemProviderWithFileReadWriteCapability,
  type IFileChange
} from '@codingame/monaco-vscode-files-service-override'
import {
  FileOperationError,
  FileOperationResult
} from '@codingame/monaco-vscode-api/vscode/vs/platform/files/common/files'
import { Emitter, Event } from '@codingame/monaco-vscode-api/vscode/vs/base/common/event'
import { URI } from '@codingame/monaco-vscode-api/vscode/vs/base/common/uri'
import { CodeFileBaselines } from '../../shared/code-workbench/file-baselines'
import {
  assertWorkbenchRelativePath,
  CODE_WORKBENCH_SCHEME,
  type WorkbenchChange
} from '../../shared/code-workbench/workbench-protocol'
import { HostBridgeError, type WorkbenchHostBridge } from './host-bridge'

export class ProjectFiles implements IFileSystemProviderWithFileReadWriteCapability {
  readonly capabilities =
    FileSystemProviderCapabilities.FileReadWrite | FileSystemProviderCapabilities.PathCaseSensitive
  readonly onDidChangeCapabilities = Event.None
  private readonly changes = new Emitter<readonly IFileChange[]>()
  readonly onDidChangeFile = this.changes.event
  private readonly baselines = new CodeFileBaselines()
  private readonly readPaths = new Set<string>()
  isDirty: (resource: URI) => boolean = () => false

  constructor(
    readonly root: URI,
    private readonly bridge: WorkbenchHostBridge
  ) {}

  uri(path: string): URI {
    assertWorkbenchRelativePath(path)
    return path ? URI.joinPath(this.root, path) : this.root
  }

  path(resource: URI): string {
    if (
      resource.scheme !== CODE_WORKBENCH_SCHEME ||
      resource.authority !== this.root.authority ||
      (resource.path !== this.root.path && !resource.path.startsWith(`${this.root.path}/`))
    ) {
      throw FileSystemProviderError.create(
        'This resource is outside the opened project.',
        FileSystemProviderErrorCode.NoPermissions
      )
    }
    const path = resource.path.slice(this.root.path.length).replace(/^\//, '')
    assertWorkbenchRelativePath(path)
    return path
  }

  private async operation<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run()
    } catch (error) {
      if (!(error instanceof HostBridgeError)) {
        throw error
      }
      if (error.code === 'conflict') {
        throw new FileOperationError(error.message, FileOperationResult.FILE_MODIFIED_SINCE)
      }
      throw FileSystemProviderError.create(
        error.message,
        error.code === 'not-found'
          ? FileSystemProviderErrorCode.FileNotFound
          : error.code === 'permission'
            ? FileSystemProviderErrorCode.NoPermissions
            : FileSystemProviderErrorCode.Unavailable
      )
    }
  }

  async stat(resource: URI) {
    const result = await this.operation(() =>
      this.bridge.request('stat', { path: this.path(resource) })
    )
    return {
      type: result.isDirectory ? FileType.Directory : FileType.File,
      size: result.size,
      mtime: result.mtime,
      ctime: result.mtime
    }
  }

  async readdir(resource: URI): Promise<[string, FileType][]> {
    const result = await this.operation(() =>
      this.bridge.request('readDirectory', { path: this.path(resource) })
    )
    return result.map((entry) => [
      entry.name,
      (entry.isDirectory ? FileType.Directory : FileType.File) |
        (entry.isSymlink ? FileType.SymbolicLink : 0)
    ])
  }

  async readFile(resource: URI): Promise<Uint8Array> {
    const path = this.path(resource)
    const wasDirty = this.isDirty(resource)
    const result = await this.operation(() => this.bridge.request('readFile', { path }))
    this.baselines.observeRead(path, result.signature, wasDirty || this.isDirty(resource))
    this.readPaths.add(path)
    return new TextEncoder().encode(result.content)
  }

  async writeFile(resource: URI, content: Uint8Array): Promise<void> {
    const path = this.path(resource)
    const signature = this.baselines.forWrite(path)
    const result = await this.operation(() =>
      this.bridge.request('writeFile', {
        path,
        content: new TextDecoder('utf-8', { fatal: true }).decode(content),
        signature
      })
    )
    this.baselines.didWrite(path, result.signature)
    this.notify([{ path, kind: 'update' }], false)
  }

  notify(changes: WorkbenchChange[], resync: boolean): void {
    const events: IFileChange[] = changes.map((change) => ({
      resource: this.uri(change.path),
      type:
        change.kind === 'delete'
          ? FileChangeType.DELETED
          : change.kind === 'create'
            ? FileChangeType.ADDED
            : FileChangeType.UPDATED
    }))
    if (resync) {
      for (const path of this.readPaths) {
        events.push({ resource: this.uri(path), type: FileChangeType.UPDATED })
      }
      events.push({ resource: this.root, type: FileChangeType.UPDATED })
    }
    this.changes.fire(events)
  }

  watch() {
    return { dispose() {} }
  }
  async mkdir(): Promise<void> {
    this.unsupported()
  }
  async delete(): Promise<void> {
    this.unsupported()
  }
  async rename(): Promise<void> {
    this.unsupported()
  }

  private unsupported(): never {
    throw FileSystemProviderError.create(
      'Create, rename and delete files from the Tavro workspace.',
      FileSystemProviderErrorCode.NoPermissions
    )
  }
}
