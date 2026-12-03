import { readFile, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { createHash } from 'node:crypto'
import { scanCodexUsageFiles } from './src/main/codex-usage/scanner'
import { scanClaudeUsageFiles } from './src/main/claude-usage/scanner'
import { readUsageSourceCache } from './src/main/usage/cache/usage-source-cache-file'
import { readClaudeUsageSourceCache } from './src/main/claude-usage/persisted-source-cache'

type Snapshot = { size: number; identity: string }
const provider = process.argv[2]
const root = join(homedir(), 'Library/Application Support/tavro')
const round = (value: number) => Math.round(value * 100) / 100

async function snapshots(paths: string[]): Promise<Map<string, Snapshot>> {
  const entries = await Promise.all(paths.map(async (path) => {
    const value = await stat(path, { bigint: true })
    return [path, {
      size: Number(value.size),
      identity: [value.dev, value.ino, value.size, value.mtimeNs, value.ctimeNs].join(':')
    }] as const
  }))
  return new Map(entries)
}

function differences(before: Map<string, Snapshot>, after: Map<string, Snapshot>): number {
  return [...before].filter(([path, value]) => value.identity !== after.get(path)?.identity).length
}

function aggregateChecksum(result: { dailyAggregates: Record<string, unknown>[] }): string {
  const sums: Record<string, number> = {}
  const add = (value: unknown, path: string): void => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      sums[path] = (sums[path] ?? 0) + value
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, nested] of Object.entries(value)) add(nested, `${path}.${key}`)
    }
  }
  for (const aggregate of result.dailyAggregates) add(aggregate, 'daily')
  const canonical = Object.entries(sums).sort(([left], [right]) => left.localeCompare(right))
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex')
}

async function main(): Promise<void> {
  if (provider !== 'codex' && provider !== 'claude') throw new Error('provider must be codex or claude')
  if (provider === 'codex' && existsSync(join(root, 'codex-runtime-home/home/.tavro-session-copies'))) {
    throw new Error('Legacy bridge markers need the full discovery semantics')
  }
  const cachePaths = [join(root, `tavro-${provider}-usage.json`), join(root, `tavro-${provider}-usage-sources.json`)]
  const cacheBefore = await snapshots(cachePaths)
  const report = JSON.parse(await readFile(cachePaths[0], 'utf8'))
  const ref = { path: cachePaths[1], schemaVersion: report.schemaVersion, worktreeFingerprint: report.worktreeFingerprint }
  const cacheStarted = performance.now()
  const loaded = provider === 'claude'
    ? await readClaudeUsageSourceCache(ref)
    : { sources: await readUsageSourceCache<any>(ref), verifiedSources: undefined }
  const sourceCacheReadMs = round(performance.now() - cacheStarted)
  if (loaded.sources.length === 0) throw new Error('Expected non-empty persisted source cache')
  const paths = loaded.sources.map((source) => source.path).sort()
  ;(globalThis as any).__usageAuditFiles = paths
  const worktrees = JSON.parse(report.worktreeFingerprint).map((row: string) => JSON.parse(row))
  const overallBefore = await snapshots(paths)
  console.log(JSON.stringify({ provider, stage: 'scope', sourceCacheReadMs, sourceCount: paths.length,
    sourceBytes: [...overallBefore.values()].reduce((sum, value) => sum + value.size, 0),
    coverage: 'persisted-source-cache-paths-only', fullCurrentDiscovery: false,
    discoveryExcludedFromScanTiming: true, writesDisabled: true, checkpointDisabled: true }))

  const records: { stage: string; checksum: string; before: Map<string, Snapshot>; after: Map<string, Snapshot> }[] = []
  const scan = async (stage: string, previous: any[], verifiedSources?: any) => {
    const before = await snapshots(paths)
    const previousSet = new Set(previous)
    const started = performance.now()
    const result = provider === 'claude'
      ? await scanClaudeUsageFiles(worktrees, previous, undefined, [], verifiedSources)
      : await scanCodexUsageFiles(worktrees, previous)
    const scanMs = round(performance.now() - started)
    const after = await snapshots(paths)
    const checksum = aggregateChecksum(result)
    records.push({ stage, checksum, before, after })
    console.log(JSON.stringify({ provider, stage, scanMs,
      sourceCount: result.processedFiles.length,
      sourceBytes: result.processedFiles.reduce((sum, source) => sum + source.size, 0),
      reusedSourceCount: result.processedFiles.filter((source) => previousSet.has(source)).length,
      changedSourceCount: differences(before, after), aggregateChecksum: checksum }))
    return result
  }

  const cold = await scan('cold-empty-cache', [])
  await scan('warm-persisted-cache', loaded.sources, loaded.verifiedSources)
  await scan('warm-cold-result', cold.processedFiles,
    provider === 'claude' ? new WeakSet(cold.processedFiles) : undefined)
  const overallAfter = await snapshots(paths)
  const cacheAfter = await snapshots(cachePaths)
  const inputChangedCount = differences(overallBefore, overallAfter)
  const unchangedStageSnapshots = records.every((record) => differences(record.before, record.after) === 0)
  const checksumComparable = inputChangedCount === 0 && unchangedStageSnapshots
  const aggregateChecksumsMatch = new Set(records.map((record) => record.checksum)).size === 1
  console.log(JSON.stringify({ provider, stage: 'verification', inputChangedCount,
    cacheFileChangedCount: differences(cacheBefore, cacheAfter), checksumComparable,
    aggregateChecksumsMatch: checksumComparable ? aggregateChecksumsMatch : null,
    numericEqualityAsserted: checksumComparable }))
  if (checksumComparable && !aggregateChecksumsMatch) throw new Error('Stable-input aggregate checksums differ')
}

main().catch((error: unknown) => {
  console.error(JSON.stringify({ provider, stage: 'failure',
    errorName: error instanceof Error ? error.name : 'UnknownError',
    errorCode: error && typeof error === 'object' && 'code' in error ? error.code : undefined }))
  process.exitCode = 1
})
