import type { Bot } from '../bot-types'

/** Agents the previous release can read; keep others in storage older builds leave untouched. */
const BOT_AGENTS_OLDER_BUILDS_READ: ReadonlySet<string> = new Set([
  'claude',
  'codex',
  'grok',
  'opencode',
  'omp',
  'pi',
  'antigravity'
])

export function splitBotsByOlderBuildSupport(bots: readonly Bot[]): {
  readable: Bot[]
  newer: Bot[]
} {
  const readable: Bot[] = []
  const newer: Bot[] = []
  for (const bot of bots) {
    const side = BOT_AGENTS_OLDER_BUILDS_READ.has(bot.agent) ? readable : newer
    side.push(bot)
  }
  return { readable, newer }
}
