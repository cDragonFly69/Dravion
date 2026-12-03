import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setAppEnvironment } from '../../../../src/shared/app-lifecycle/app-environment'

const evidence = dirname(new URL(import.meta.url).pathname)
const temporary = mkdtempSync(join(tmpdir(), 'tavro-agy-live-'))
const userData = join(homedir(), 'Library', 'Application Support', 'tavro')
const executable = join(userData, 'agent-runtimes', 'agy', '1.5.21', 'agy')
const prepareOnly = process.argv.includes('--prepare-only')
const catalogOnly = process.argv.includes('--catalog-only')
const catalogAndUsage = process.argv.includes('--catalog-and-usage')
const proxyIndex = process.argv.indexOf('--proxy-url')
const proxyUrl = proxyIndex === -1 ? null : process.argv[proxyIndex + 1]
const record: Record<string, unknown> = {
  startedAt: new Date().toISOString(),
  kind: prepareOnly ? 'local preparation only' : catalogAndUsage ? 'production system proxy: official model catalog and usage; no inference' : catalogOnly ? 'official ACP model catalog read; no inference' : 'real official CLI attempts using the existing login',
  requestedInferencePrompts: prepareOnly || catalogOnly || catalogAndUsage ? 0 : 1,
  prompt: 'Reply with exactly OK. Do not call tools, read files, run commands, or inspect any project.',
  settingsReadOnly: true,
  credentialsRecorded: false,
  accountOrProxySettingsChanged: false,
  browserOrElectronStarted: false,
  cli: executable
}

function safeError(error: unknown): string {
  return String(error)
    .replace(/https?:\/\/[^\s<>"']+/gi, '[URL removed]')
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[email removed]')
    .replace(/\b(?:Bearer\s+)?[A-Za-z0-9_+\/.=-]{40,}\b/g, '[long value removed]')
    .replace(/(?:token|secret|credential|authorization|api.?key)\s*[:=]\s*[^\s,;]+/gi, '[credential value removed]')
    .slice(0, 1400)
}

function failureKind(error: unknown): string {
  const message = String(error)
  if (/operation not permitted|permission denied|EACCES|EPERM|keychain|locked/i.test(message)) return 'local-permission'
  if (/unauthenticated|authentication required|sign.?in|not logged|401/i.test(message)) return 'authentication'
  if (/quota|exhausted|429|billing|entitle|subscription|403/i.test(message)) return 'quota-or-entitlement'
  if (/deadline|timed? ?out|fetch|network|proxy|dial tcp|DNS|connect|TLS|ENOTFOUND/i.test(message)) return 'network-or-timeout'
  return 'cli-or-protocol'
}

setAppEnvironment({
  getPath: (name) => name === 'userData' ? userData : name === 'home' ? homedir() : temporary,
  getAppPath: () => resolve(evidence, '../../../..'),
  getVersion: () => 'live-verification',
  isPackaged: () => false,
  onWillQuit: () => {},
  exit: () => { throw new Error('Unexpected app exit') },
  getAppMetrics: () => []
})

async function bounded<T>(work: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Verification timed out after ${milliseconds}ms`)), milliseconds)
      })
    ])
  } finally {
    clearTimeout(timer!)
  }
}

async function main() {
  if (catalogAndUsage && proxyUrl !== null) throw new Error('Production system proxy verification cannot use a diagnostic proxy override')
  if (process.platform !== 'darwin') throw new Error('This evidence runner targets the observed macOS installation')
  if (!existsSync(executable)) throw new Error('The verified official agy 1.5.21 executable is absent')
  const index = JSON.parse(readFileSync(join(userData, 'tavro-profile-index.json'), 'utf8'))
  if (typeof index.activeProfileId !== 'string' || !/^[A-Za-z0-9_-]+$/.test(index.activeProfileId)) {
    throw new Error('The active profile identifier is invalid')
  }
  const profile = join(userData, 'profiles', index.activeProfileId)
  const db = new DatabaseSync(join(profile, 'profile-state.db'), { readOnly: true })
  let settings: Record<string, unknown>
  try {
    const row = db.prepare('SELECT payload FROM profile_state_documents WHERE domain = ?').get('settings')
    if (typeof row?.payload !== 'string') throw new Error('The settings domain is unavailable')
    const stored = JSON.parse(row.payload)
    const keys = [
      'agentDefaultEnv', 'agentDefaultArgs', 'agentLaunchChoices', 'agentPermissionDefault',
      'agentPermissionOverrides', 'terminalWindowsShell', 'agentCmdOverrides',
      'nativeChatInheritShellEnvironment', 'nativeChatShellEnvironmentVariables',
      'httpProxyUrl', 'httpProxyBypassRules', 'antigravityChatAuth', 'antigravityManagedAgyEnabled'
    ]
    settings = Object.fromEntries(keys.filter((key) => Object.hasOwn(stored, key)).map((key) => [key, stored[key]]))
  } finally {
    db.close()
  }
  const { resolveHostStructuredAgentLaunchEnvironment } = await import('../../../../src/main/runtime/agent-session/launch/structured-agent-launch-support')
  const { acpHostBackendInput } = await import('../../../../src/main/acp/launch/acp-launch-command')
  const { ANTIGRAVITY_LAUNCH_SPEC } = await import('../../../../src/main/antigravity/antigravity-acp-launch-spec')
  const { rememberManagedAgentRelease } = await import('../../../../src/main/managed-agent-cli/managed-agent-cli-registry')
  rememberManagedAgentRelease('antigravity', dirname(executable))
  const environment = await resolveHostStructuredAgentLaunchEnvironment('antigravity', settings as never)
  const launch = await acpHostBackendInput(ANTIGRAVITY_LAUNCH_SPEC, environment, profile, settings as never)
  if (!launch || !isAbsolute(launch.command)) throw new Error('The production launcher did not resolve an absolute command')
  if (launch.command !== executable) throw new Error('The resolved CLI differs from the verified official version')
  const env: NodeJS.ProcessEnv = { ...launch.env, TMPDIR: temporary }
  for (const name of launch.envToDelete) delete env[name]
  if (proxyUrl !== null) {
    if (!proxyUrl) throw new Error('--proxy-url requires a value')
    const proxy = new URL(proxyUrl)
    if (proxy.protocol !== 'http:' || proxy.hostname !== '127.0.0.1' || proxy.username || proxy.password || !proxy.port) {
      throw new Error('The diagnostic proxy must be an unauthenticated local HTTP listener')
    }
    const { buildConfiguredProxyEnv } = await import('../../../../src/shared/network/network-proxy')
    Object.assign(env, buildConfiguredProxyEnv({ httpProxyUrl: proxyUrl, httpProxyBypassRules: 'localhost;127.0.0.1;::1' }))
    record.temporaryProxy = { origin: proxy.origin, productionProxyOverlay: true, persistentSettingsChanged: false }
  }
  record.preparation = {
    productionEnvironmentResolver: true,
    productionCommandResolver: true,
    inheritedAccountHome: launch.homePath === homedir(),
    proxyVariableNames: Object.keys(env).filter((name) => /^(https?|all|no)_proxy$/i.test(name)),
    autoUpdateDisabled: env.AGY_CLI_DISABLE_AUTO_UPDATE === 'true'
  }
  if (prepareOnly) return

  const { runProcess } = await import('@tavro/process-host')
  if (proxyUrl && !catalogOnly) {
    const original = JSON.parse(readFileSync(join(evidence, 'live-cli-verification.json'), 'utf8'))
    if (original.acp?.sentPrompts !== 0) throw new Error('The earlier run already sent an inference prompt; refusing a duplicate')
    const diagnostics = []
    for (const url of ['https://daily-cloudcode-pa.googleapis.com/', 'https://oauth2.googleapis.com/']) {
      const result = await runProcess({
        program: '/usr/bin/curl',
        args: ['--proxy', proxyUrl, '--head', '--silent', '--show-error', '--output', '/dev/null',
          '--connect-timeout', '8', '--max-time', '12', '--write-out', '%{http_connect} %{http_code} %{time_connect} %{time_appconnect} %{time_total}', url],
        env,
        cwd: temporary,
        timeoutMs: 15_000,
        maxOutputBytes: 4096
      })
      diagnostics.push({ origin: new URL(url).origin, exitCode: result.code,
        timedOut: result.timedOut, connectHttpAndTiming: result.stdout.trim(),
        stderr: safeError(result.stderr) })
    }
    record.proxyConnectivity = diagnostics
    if (diagnostics.some((entry) => entry.exitCode !== 0)) throw new Error('The local proxy could not establish TLS to the official service')
  }

  const { createAcpAgentConnection } = await import('../../../../src/main/acp/process/acp-agent-connection')
  const { AGY_ACP_CLIENT_INFO } = await import('../../../../src/main/antigravity/antigravity-acp-runtime-probe')
  const { AcpRpcError } = await import('../../../../src/main/acp/transport/acp-errors')
  const { denyAcpTextTaskPermission } = await import('../../../../src/main/acp/text-task/acp-text-task-policy')
  const acp: Record<string, unknown> = { sentPrompts: 0, stages: [], toolRequestsDenied: 0, toolUpdates: 0 }
  record.acp = acp
  let assistantText = ''
  const stages = acp.stages as string[]
  const connection = createAcpAgentConnection({
    command: launch.command,
    args: ['acp', '--log-file', join(temporary, 'acp.log'), '--include-default-customizations=false'],
    env: env as Record<string, string>,
    envToDelete: launch.envToDelete,
    cwd: temporary
  }, {
    clientInfo: AGY_ACP_CLIENT_INFO,
    onPermission: (request) => {
      acp.toolRequestsDenied = Number(acp.toolRequestsDenied) + 1
      return denyAcpTextTaskPermission(request)
    },
    onRequest: () => {
      acp.toolRequestsDenied = Number(acp.toolRequestsDenied) + 1
      throw new AcpRpcError(-32601, 'Tools are unavailable during this verification')
    }
  })
  const unsubscribe = connection.subscribe((event) => {
    const update = event.kind === 'known' ? event.notification.update : event.raw.update
    if (update.sessionUpdate === 'agent_message_chunk' && 'content' in update) {
      const content = update.content as { type?: string; text?: string }
      if (content.type === 'text') assistantText += content.text ?? ''
    }
    if (update.sessionUpdate === 'tool_call') {
      acp.toolUpdates = Number(acp.toolUpdates) + 1
      void connection.cancel().catch(() => {})
    }
  })
  try {
    const initialized = await bounded(connection.initialize(), 10_000)
    stages.push('initialize')
    acp.agent = initialized.agentInfo?.name
    acp.version = initialized.agentInfo?.version
    const session = await bounded(connection.start({ cwd: temporary, mcpServers: [] }), 20_000)
    stages.push('session/new')
    acp.currentModelId = session.response.models?.currentModelId ?? null
    acp.availableModelCount = session.response.models?.availableModels.length ?? null
    if (catalogOnly || catalogAndUsage) {
      const models = session.response.models
      if (!models?.availableModels.length) throw new Error('The official ACP session returned no models')
      const displayText = (value: string) => safeError(value)
      const choice = (option: Record<string, unknown>): Record<string, unknown> => ({
        ...('group' in option ? { group: displayText(String(option.group)) } : { value: displayText(String(option.value)) }),
        name: displayText(String(option.name)),
        ...(typeof option.description === 'string' ? { description: displayText(option.description) } : {}),
        ...(Array.isArray(option.options) ? { options: option.options.map(choice) } : {})
      })
      record.source = {
        provider: 'Antigravity', method: 'official agy ACP initialize and session/new',
        version: initialized.agentInfo?.version, fetchedAt: new Date().toISOString(),
        clientInfo: AGY_ACP_CLIENT_INFO,
        scope: 'All models and config options reported by this official session; not proof of account inference eligibility'
      }
      record.models = models.availableModels.map((model) => ({
        id: displayText(model.modelId), name: displayText(model.name),
        ...(model.description ? { description: displayText(model.description) } : {})
      }))
      record.modelCount = models.availableModels.length
      record.currentModelId = displayText(models.currentModelId)
      record.configOptions = (session.response.configOptions ?? []).map((option) => ({
        id: displayText(option.id), name: displayText(option.name), type: option.type,
        category: option.category ?? null,
        currentValue: typeof option.currentValue === 'string' ? displayText(option.currentValue) : option.currentValue,
        ...(option.description ? { description: displayText(option.description) } : {}),
        ...('options' in option ? { options: option.options.map((value) => choice(value)) } : {})
      }))
      acp.passed = true
      record.passed = true
      if (catalogOnly) return
    } else {
      acp.sentPrompts = 1
      const result = await bounded(connection.prompt([{ type: 'text', text: String(record.prompt) }]), 30_000)
      stages.push('session/prompt')
      acp.stopReason = result.stopReason
      acp.exactOkReply = assistantText.trim() === 'OK'
      acp.reply = assistantText.trim() === 'OK' ? 'OK' : '[non-OK reply omitted]'
      acp.replyCharacters = assistantText.length
      acp.passed = acp.exactOkReply && acp.toolRequestsDenied === 0 && acp.toolUpdates === 0
    }
  } catch (error) {
    acp.failureKind = failureKind(error)
    acp.error = safeError(error)
    acp.passed = false
  } finally {
    unsubscribe()
    await connection.close()
    acp.processExited = connection.exited
    acp.processTreeUnproven = connection.processTreeUnproven
    const stderr = connection.stderrTail()
    if (stderr) acp.stderr = safeError(stderr)
    const logPath = join(temporary, 'acp.log')
    if (existsSync(logPath)) {
      const log = readFileSync(logPath, 'utf8')
      const patterns = ['deadline exceeded', 'context canceled', 'connection refused', 'proxyconnect',
        'TLS handshake', 'authentication required', 'permission denied', 'keychain', '401', '403', '429']
      acp.logSignals = patterns.filter((text) => log.toLowerCase().includes(text.toLowerCase()))
    }
  }

  const { fetchAntigravityRateLimits } = await import('../../../../src/main/rate-limits/providers/antigravity/antigravity-usage-fetcher')
  const usage: Record<string, unknown> = { command: 'agy --log-file /dev/null -p /usage --output-format json' }
  record.usage = usage
  const reading = await fetchAntigravityRateLimits({
    launch: { command: launch.command, env, envToDelete: launch.envToDelete, authConfigured: true },
    signal: AbortSignal.timeout(45_000),
    resolveCwd: () => temporary,
    runCommand: async (spec) => {
      const result = await runProcess(spec)
      if (spec.args?.includes('--version')) usage.version = result.stdout.trim()
      else {
        usage.exitCode = result.code
        usage.timedOut = result.timedOut
        usage.signal = result.signal
        if (result.stderr) usage.stderr = safeError(result.stderr)
        if (result.timedOut) usage.failureKind = 'network-or-timeout'
        else if (result.code !== 0) usage.failureKind = failureKind(result.stderr)
        try {
          const response = JSON.parse(result.stdout)
          usage.officialCommandEnvelope = response?.command?.name === 'usage'
          usage.status = response?.status
          usage.totalTokens = response?.usage?.total_tokens ?? null
          usage.envelopeKeys = response && typeof response === 'object' ? Object.keys(response) : []
          if (response?.status === 'ERROR') {
            usage.errorFieldType = typeof response.error
            usage.errorFieldKeys = response.error && typeof response.error === 'object' ? Object.keys(response.error) : []
            usage.responseFieldType = typeof response.response
            const detail = typeof response.error === 'string' ? response.error : response.error?.message
            if (typeof detail === 'string') usage.envelopeError = safeError(detail)
          }
        } catch {
          usage.officialCommandEnvelope = false
        }
      }
      return result
    }
  })
  usage.reading = reading
  usage.passed = reading.status === 'ok' && usage.officialCommandEnvelope === true
  record.passed = acp.passed === true && usage.passed === true
}

void main().catch((error) => {
  record.failureKind = failureKind(error)
  record.failure = safeError(error)
  record.passed = false
  process.exitCode = 1
}).finally(() => {
  rmSync(temporary, { recursive: true, force: true })
  record.temporaryFilesRemoved = !existsSync(temporary)
  record.finishedAt = new Date().toISOString()
  if (!prepareOnly && record.passed !== true) process.exitCode = 1
  const target = catalogAndUsage
    ? prepareOnly ? 'system-proxy-live-preparation.json' : 'system-proxy-live-verification.json'
    : catalogOnly
    ? 'official-antigravity-models.json'
    : proxyUrl
    ? prepareOnly ? 'proxied-live-cli-preparation.json' : 'proxied-live-cli-verification.json'
    : prepareOnly ? 'live-cli-preparation.json' : 'live-cli-verification.json'
  writeFileSync(join(evidence, target), JSON.stringify(record, null, 2) + '\n')
  console.log(JSON.stringify(record, null, 2))
})
