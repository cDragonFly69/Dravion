import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const directory = path.dirname(fileURLToPath(import.meta.url))
const read = (file) => JSON.parse(readFileSync(path.join(directory, file), 'utf8'))
const inventory = read('inventory.json')
const runs = readdirSync(directory)
  .filter((file) => file.endsWith('-result.json'))
  .map(read)
  .filter((run) => Array.isArray(run.cases))
  .sort((left, right) => left.startedAt.localeCompare(right.startedAt))
const attempts = runs.flatMap((run) => run.cases)
const latest = new Map(attempts.map((item) => [item.caseId, item]))
const quotaFiles = readdirSync(directory).filter((file) => /^quota-live(?:-\w+)?\.json$/.test(file))
const quotas = quotaFiles
  .map(read)
  .sort((left, right) => left.generatedAt.localeCompare(right.generatedAt))
const currentQuota = new Map(
  (quotas.at(-1)?.providers ?? []).map((item) => [item.providerId, item.quota])
)

function reason(item) {
  if (!item) return '尚未实测'
  if (item.status === 'passed') return '收到正确回答'
  if (item.status === 'skipped-zero-quota') return '明确无剩余额度，未发送'
  if (item.outcome === 'success' && !item.answer?.trim()) return '服务报完成，但没有回答正文'
  const text = JSON.stringify([
    item.failure,
    item.answer,
    item.diagnostics,
    item.error
  ]).toLowerCase()
  const http = (status) => new RegExp(`(?:http|status|api error)[:\\s]+${status}\\b`).test(text)
  if (item.failure?.kind === 'launchPreparationFailed')
    return '客户端启动准备失败，未证明上游可用性'
  if (
    /insufficient|余额不足|额度不足|额度已用尽|in debt|credit.*exhaust|balance.*exhaust/.test(text)
  )
    return '额度不足或账户欠费'
  if (http(521) || /origin_down/.test(text)) return '上游服务不可用（HTTP 521）'
  if (http(429) || /rate.limit/.test(text)) return '供应商限流（HTTP 429）'
  if (/no available channel for model|无可用渠道/.test(text))
    return '所选模型无可用上游渠道（HTTP 503）'
  if (/high demand|overloaded/.test(text)) return '上游繁忙，原生 CLI 重试后失败'
  if (/stream closed before response.completed/.test(text)) return '响应流在完成事件前断开'
  if (/only allows codex official clients/.test(text)) return '供应商拒绝当前原生 CLI 集成客户端'
  if (/modelunavailable|model_not_found|model.*not supported/.test(text)) return '所选模型不可用'
  if (http(401) || /invalid.*api.*key|unauthorized/.test(text)) return '认证被拒绝'
  if (http(403) || /forbidden|permission.denied/.test(text))
    return '服务端拒绝访问（HTTP 403／权限）'
  if (http(404)) return '接口或模型不存在（HTTP 404）'
  if (item.status === 'timeout') return '55 秒内未收到完整回答，已取消'
  if (!item.requestSent) return '发送前检查失败'
  return '调用失败，见脱敏回执'
}

const providers = inventory.providers.map((provider) => {
  const cases = provider.models.map((model) => {
    const matches = [...latest.values()].filter(
      (item) => item.providerId === provider.providerId && item.model === model && !item.bot
    )
    const item = matches.at(-1)
    return {
      model,
      status:
        item?.failure?.kind === 'launchPreparationFailed' ||
        (item?.status === 'failed' && !item?.requestSent)
          ? 'blocked'
          : (item?.status ?? 'untested'),
      reason: reason(item),
      elapsedMs: item?.elapsedMs ?? null,
      runName: item?.runName ?? null,
      selectionVerified: item?.selectionVerified ?? false,
      answerVisible: item?.answerVisible ?? false,
      actualResponseModel: item?.actualResponseModel ?? 'not-tested'
    }
  })
  return {
    app: provider.app,
    providerId: provider.providerId,
    name: provider.name,
    authentication: provider.authentication,
    quota: currentQuota.get(provider.providerId) ?? { classification: 'unknown' },
    status: cases.every((item) => item.status === 'passed')
      ? 'passed'
      : cases.some((item) => item.status === 'passed')
        ? 'partial'
        : cases.every((item) => item.status === 'untested')
          ? 'untested'
          : 'failed',
    cases
  }
})
const count = (values) =>
  values.reduce((sum, value) => ({ ...sum, [value]: (sum[value] ?? 0) + 1 }), {})
const summary = {
  date: '2026-11-28',
  generatedAt: new Date().toISOString(),
  providerCounts: count(providers.map((item) => item.status)),
  modelCounts: count(providers.flatMap((item) => item.cases.map((entry) => entry.status))),
  sentAttempts: attempts.filter((item) => item.requestSent).length,
  requestCountMeaning:
    'UI send actions, including launch-preparation rejections; not accepted upstream requests or HTTP requests including CLI retries.',
  actualResponseModel:
    'History exposes selected model; it does not expose per-response backend model identity.',
  runs: runs.map((run) => ({
    name: run.runName,
    finishedAt: run.finishedAt ?? null,
    hidden: run.hidden,
    processExited: run.processExited ?? null,
    profileRemoved: run.profileRemoved ?? null,
    sourceDatabaseUnchanged: run.sourceDatabaseUnchanged ?? null,
    modelRequests: run.modelRequests,
    pageErrorCount: run.pageErrors?.length ?? 0,
    fatalError: run.fatalError ?? null
  })),
  providers
}
writeFileSync(path.join(directory, 'summary.json'), JSON.stringify(summary, null, 2) + '\n')
const escape = (value) => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
const table =
  [
    '| 客户端 | 渠道 | 配置模型 | 结果 | 回答耗时 |',
    '| --- | --- | --- | --- | --- |',
    ...providers.flatMap((provider) =>
      provider.cases.map(
        (item) =>
          `| ${provider.app} | ${escape(provider.name)} | ${escape(item.model)} | ${item.reason} | ${item.elapsedMs === null ? '—' : (item.elapsedMs / 1000).toFixed(1) + ' 秒'} |`
      )
    )
  ].join('\n') + '\n'
writeFileSync(path.join(directory, 'channel-results.md'), table)
console.log(
  JSON.stringify({
    providers: summary.providerCounts,
    models: summary.modelCounts,
    sentAttempts: summary.sentAttempts
  })
)
