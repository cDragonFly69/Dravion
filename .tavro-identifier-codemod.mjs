import { existsSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

const ROOTS = [
  'src', 'config', 'tests', 'native', 'cloud', 'mobile', 'scripts', 'skills', 'skill-guides',
  'components', '.github', 'resources', 'docs/site'
]
const SKIPPED_DIRECTORIES = new Set([
  '.build',
  '.cache',
  '.git',
  '__goldens__',
  'dist',
  'node_modules',
  'out',
  'patches',
  'third_party'
])
const SKIPPED_FILES = new Set([
  'config/reliability-gates.jsonc',
  'config/main-blocking-helper-baseline.txt',
  'src/shared/product/product-identity.json',
  'src/shared/product/product-environment.ts',
  'src/shared/product/product-environment.test.ts',
  'config/scripts/desktop-distribution/macos/macos-release-policy.test.cjs',
  'src/shared/product/product-protocol.test.ts',
  'src/main/startup/open-routing/tavro-deep-link-url.test.ts',
  'src/main/cli/packaged-assets/bundled-cli-launcher-path.ts'
])
const CURRENT_CHANNEL_FILES = new Set([
  'src/preload/browser/window-controls/browser-window-close-installation.ts',
  'src/renderer/src/app-shell/chrome/zoom-events.ts',
  'src/renderer/src/app-shell/startup/lazy-with-retry.ts',
  'src/renderer/src/components/automations/events/automations-changed-window-event.ts',
  'src/renderer/src/components/browser-pane/assemble-chrome/address-bar/BrowserAddressBarSuggestionList.tsx',
  'src/renderer/src/components/browser-pane/host-guest/input/browser-focus.ts',
  'src/renderer/src/components/browser-pane/host-guest/viewport/browser-page-zoom.ts',
  'src/renderer/src/components/contextual-tours/contextual-tour-composer-events.ts',
  'src/renderer/src/components/editor/autosave/editor-autosave.ts',
  'src/renderer/src/components/editor/viewer-viewport/viewer-zoom-request.ts',
  'src/renderer/src/components/emulator-pane/session/use-emulator-pane-session-events.ts',
  'src/renderer/src/components/floating-terminal/workspace/floating-workspace-guest-bridge.ts',
  'src/renderer/src/components/onboarding/show-onboarding-event.ts',
  'src/renderer/src/components/orchestration/setup/orchestration-setup-state.ts',
  'src/renderer/src/components/sidebar/workspace-board/surface/useWorkspaceBoardPanel.ts',
  'src/renderer/src/components/terminal-pane/diagnostics/startup/terminal-startup-timing.ts',
  'src/renderer/src/components/terminal-pane/render-health/terminal-render-desync-trigger.ts',
  'src/renderer/src/components/workspace-cleanup/events/workspace-cleanup-run-finished-window-event.ts',
  'src/renderer/src/diagnostics/crash-reporting/react-error-boundary-reporting.ts',
  'src/renderer/src/hooks/skills/discovery/installed-agent-skills-change-event.ts',
  'src/renderer/src/lib/bots-changed-window-event.ts',
  'src/renderer/src/lib/mcp-servers-changed-window-event.ts',
  'src/renderer/src/lib/peer-mail-returned-window-event.ts',
  'src/renderer/src/lib/simulator/launch/content-creation-ipc-bridge.ts',
  'src/renderer/src/lib/simulator/launch/open-mobile-emulator-tab.ts',
  'src/renderer/src/lib/simulator/launch/simulator-launch-coordination.ts',
  'src/renderer/src/lib/source-control/graph/git-graph-refresh-event.ts',
  'src/renderer/src/lib/terminal/output/terminal-command-finished-event.ts',
  'src/renderer/src/lib/terminal/quick-commands/quick-commands-menu-events.ts',
  'src/renderer/src/lib/work-items/github/github-work-item-details-cache-events.ts',
  'src/renderer/src/runtime/files/watching/worktree-file-change-event.ts',
  'src/shared/app-lifecycle/shutdown/renderer-shutdown-events.ts',
  'src/shared/browser/guest-lifecycle/browser-guest-window-close.ts',
  'src/shared/editor/saving/editor-save-events.ts',
  'src/shared/updater/updater-renderer-events.ts'
])

function shouldSkipContent(path) {
  if (SKIPPED_FILES.has(path) || path.endsWith('.txt') || path.endsWith('.map')) return true
  if (/(^|\/)(LICENSE|NOTICE)(\.|$)/i.test(path)) return true
  if (path.startsWith('src/code-workbench/') && !path.endsWith('/package.json')) return true
  if (path.startsWith('resources/code-workbench/')) return true
  return false
}
const EXTERNAL_IDENTITIES = [
  'https://github.com/stablyai/orca-community-plugins.git',
  'github.com/stablyai/orca-community-plugins',
  'github.com/stablyai/orca',
  'stablyai/orca-community-plugins',
  'stablyai/orca',
  'orca-community-plugins',
  'orca-hourly',
  'orca-daily',
  'orca-adhoc',
  'orca://',
  'orca:',
  'orca-runtime.json',
  'orca-data.json',
  'orca.yaml',
  'orca-plugin',
  'orca.',
  'orca"',
  "orca'",
  'com.stably.orca.mobile',
  'dev.orca.app',
  'orca-ide/id6766130217',
  'orca.dev',
  'onorca.dev',
  'com.stablyai.orca',
  'com.stably.orca.mobile',
  'dev.orca.app',
  '@orca_build'
]

const TOKEN_REPLACEMENTS = [
  [/(?<![A-Z])ORCAD(?=[A-Z0-9_-]|$|[^a-z])/g, 'TAVROD'],
  [/(?<![A-Z])Orcad(?=[A-Z0-9_-]|$|[^a-z])/g, 'Tavrod'],
  [/orcad/g, 'tavrod'],
  [/(?<![A-Z])ORCA(?=[A-Z0-9_-]|$|[^a-z])/g, 'TAVRO'],
  [/(?<![A-Z])Orca(?=[A-Z0-9_-]|$|[^a-z])/g, 'Tavro'],
  [/(?<![A-Za-z0-9])orca(?=[A-Z0-9_/-])/g, 'tavro'],
  [/(?<![A-Za-z0-9])orca(?=-[a-z])/g, 'tavro'],
  [/(?<![A-Za-z0-9])orca(?=$|[^A-Za-z0-9])/gi, (match) => match === 'Orca' ? 'Tavro' : 'tavro'],
  [/(?<=\.)orca(?=[./'"`\s)]|$)/g, 'tavro'],
  [/@orca(?=[/-])/g, '@tavro']
]

const DRY_RUN = process.argv.includes('--dry-run')
const LIST_CHANGES = process.argv.includes('--list')

function replaceProductTokens(value) {
  const placeholders = []
  let result = value
  for (const identity of EXTERNAL_IDENTITIES) {
    const placeholder = `\u0000TAVRO_EXTERNAL_${placeholders.length}\u0000`
    if (result.includes(identity)) {
      placeholders.push([placeholder, identity])
      result = result.replaceAll(identity, placeholder)
    }
  }
  result = result.replaceAll('secrets.ORCA_', 'secrets.TAVRO_EXTERNAL_SECRET_')
  for (const [pattern, replacement] of TOKEN_REPLACEMENTS) {
    result = result.replace(pattern, replacement)
  }
  result = result.replaceAll('secrets.TAVRO_EXTERNAL_SECRET_', 'secrets.ORCA_')
  for (const [placeholder, identity] of placeholders.reverse()) {
    result = result.replaceAll(placeholder, identity)
  }
  return result
}

function replaceCurrentChannels(path, value) {
  return CURRENT_CHANNEL_FILES.has(path)
    ? value.replace(/(['"`])orca:(?![:/])/g, '$1tavro:')
    : value
}

function renamePathSegment(segment) {
  if (segment === 'orca') return 'tavro'
  if (segment === '.orca') return '.tavro'
  if (segment === 'orca.yaml') return 'tavro.yaml'
  return replaceProductTokens(segment)
}

function renamePath(path) {
  return path.split('/').map(renamePathSegment).join('/')
}

function walk(path, entries = []) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIPPED_DIRECTORIES.has(entry.name)) continue
    const fullPath = join(path, entry.name)
    entries.push(fullPath)
    if (entry.isDirectory()) walk(fullPath, entries)
  }
  return entries
}

function renamePathTree(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIPPED_DIRECTORIES.has(entry.name)) continue
    const source = join(directory, entry.name)
    if (entry.isDirectory()) renamePathTree(source)
    const destination = join(directory, renamePathSegment(entry.name))
    if (source === destination) continue
    if (existsSync(destination)) {
      throw new Error(`Tavro rename destination already exists: ${destination}`)
    }
    renameSync(source, destination)
  }
}

const allPaths = ROOTS.filter((path) => {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}).flatMap((path) => walk(path))
const rootRelativePaths = allPaths.map((path) => relative(process.cwd(), path))
const renamedPaths = rootRelativePaths
  .map((path) => [path, renamePath(path)])
  .filter(([source, destination]) => source !== destination)
const destinations = new Map()
for (const [source, destination] of renamedPaths) {
  const previous = destinations.get(destination)
  if (previous && previous !== source) {
    throw new Error(`Tavro rename collision: ${previous} and ${source} both map to ${destination}`)
  }
  destinations.set(destination, source)
}
for (const [, destination] of renamedPaths) {
  if (!rootRelativePaths.includes(destination)) continue
  const source = destinations.get(destination)
  if (source !== destination) {
    throw new Error(`Tavro rename destination already exists: ${destination}`)
  }
}

let changedFiles = 0
const changedPathCounts = new Map()
for (const path of rootRelativePaths) {
  if (shouldSkipContent(path)) continue
  let source
  try {
    source = readFileSync(path)
  } catch {
    continue
  }
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(source)
  } catch {
    continue
  }
  const changed = replaceCurrentChannels(path, replaceProductTokens(text))
  if (changed !== text) {
    changedFiles += 1
    if (LIST_CHANGES) console.log(path)
    const root = path.split('/')[0]
    changedPathCounts.set(root, (changedPathCounts.get(root) ?? 0) + 1)
    if (!DRY_RUN) writeFileSync(path, changed)
  }
}

if (!DRY_RUN) {
  for (const root of ROOTS) {
    try {
      if (statSync(root).isDirectory()) renamePathTree(root)
    } catch (error) {
      if ((error)?.code !== 'ENOENT') throw error
    }
  }
}

console.log(
  `${DRY_RUN ? 'Would rename' : 'Renamed'} ${renamedPaths.length} product paths and ${DRY_RUN ? 'would update' : 'updated'} ${changedFiles} source files.`
)
console.log(
  Object.fromEntries([...changedPathCounts.entries()].sort(([a], [b]) => a.localeCompare(b)))
)
