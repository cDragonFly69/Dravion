import type { CancellationToken } from '@codingame/monaco-vscode-api/vscode/vs/base/common/cancellation'
import { match, type IExpression } from '@codingame/monaco-vscode-api/vscode/vs/base/common/glob'
import {
  SearchRange,
  type IFileQuery,
  type ITextQuery,
  type ISearchResultProvider,
  type ISearchComplete,
  type IFileMatch,
  type ISearchProgressItem
} from '@codingame/monaco-vscode-api/vscode/vs/workbench/services/search/common/search'
import { CODE_WORKBENCH_MAX_SEARCH_RESULTS } from '../../shared/code-workbench/workbench-protocol'
import type { ProjectFiles } from './project-files'
import type { WorkbenchHostBridge } from './host-bridge'

function patterns(expression: IExpression | undefined): string | undefined {
  const keys = Object.entries(expression ?? {})
    .filter(([, enabled]) => enabled === true)
    .map(([key]) => key)
  return keys.length ? keys.join(',') : undefined
}

function includesPath(query: IFileQuery | ITextQuery, path: string, files: ProjectFiles): boolean {
  if (query.excludePattern && match(query.excludePattern, path)) {
    return false
  }
  if (query.includePattern && !match(query.includePattern, path)) {
    return false
  }
  return query.folderQueries.some((folder) => {
    const base = files.path(folder.folder)
    const relative = base
      ? path.startsWith(`${base}/`)
        ? path.slice(base.length + 1)
        : null
      : path
    if (relative === null || (folder.includePattern && !match(folder.includePattern, relative))) {
      return false
    }
    return !folder.excludePattern?.some((exclude) => match(exclude.pattern, relative))
  })
}

export class ProjectSearch implements ISearchResultProvider {
  constructor(
    private readonly bridge: WorkbenchHostBridge,
    private readonly files: ProjectFiles
  ) {}

  async getAIName(): Promise<undefined> {
    return undefined
  }
  async clearCache(): Promise<void> {}

  private async cancellable<T>(
    token: CancellationToken | undefined,
    run: (signal: AbortSignal) => Promise<T>
  ): Promise<T> {
    const controller = new AbortController()
    const subscription = token?.onCancellationRequested(() => controller.abort())
    if (token?.isCancellationRequested) {
      controller.abort()
    }
    try {
      return await run(controller.signal)
    } finally {
      subscription?.dispose()
    }
  }

  async fileSearch(query: IFileQuery, token?: CancellationToken): Promise<ISearchComplete> {
    return this.cancellable(token, async (signal) => {
      const result = await this.bridge.request(
        'searchFiles',
        {
          query: query.filePattern ?? '',
          limit: Math.min(query.maxResults ?? 512, CODE_WORKBENCH_MAX_SEARCH_RESULTS)
        },
        signal
      )
      return {
        results: result.files
          .filter((path) => includesPath(query, path, this.files))
          .map((path) => ({ resource: this.files.uri(path) })),
        messages: [],
        limitHit: result.truncated
      }
    })
  }

  async textSearch(
    query: ITextQuery,
    onProgress?: (item: ISearchProgressItem) => void,
    token?: CancellationToken
  ): Promise<ISearchComplete> {
    return this.cancellable(token, async (signal) => {
      const pattern = query.contentPattern
      const result = await this.bridge.request(
        'searchText',
        {
          query: pattern.pattern,
          caseSensitive: pattern.isCaseSensitive,
          wholeWord: pattern.isWordMatch,
          useRegex: pattern.isRegExp,
          includePattern: patterns(query.includePattern),
          excludePattern: patterns(query.excludePattern),
          maxResults: Math.min(
            query.maxResults ?? CODE_WORKBENCH_MAX_SEARCH_RESULTS,
            CODE_WORKBENCH_MAX_SEARCH_RESULTS
          )
        },
        signal
      )
      const results: IFileMatch[] = result.files
        .filter((file) => includesPath(query, file.relativePath, this.files))
        .map((file) => ({
          resource: this.files.uri(file.relativePath),
          results: file.matches.map((match) => ({
            previewText: match.lineContent,
            rangeLocations: [
              {
                source: new SearchRange(
                  match.line - 1,
                  match.column - 1,
                  match.line - 1,
                  match.column - 1 + match.matchLength
                ),
                preview: new SearchRange(
                  0,
                  (match.displayColumn ?? match.column) - 1,
                  0,
                  (match.displayColumn ?? match.column) -
                    1 +
                    (match.displayMatchLength ?? match.matchLength)
                )
              }
            ]
          }))
        }))
      for (const item of results) {
        onProgress?.(item)
      }
      return { results, messages: [], limitHit: result.truncated }
    })
  }
}
