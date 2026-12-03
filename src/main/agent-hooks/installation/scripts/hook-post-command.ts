import type { AgentHookSource } from '../../../../shared/agent-hook-listener/transport/agent-hook-relay'
import { TAVRO_HOOK_RAW_JSON_TRANSPORT } from '../../../../shared/agent-hook-listener/configuration/agent-hook-types'
import { AGENT_HOOK_METADATA_CACHE_DIR } from '../../../../shared/agent-hook-listener/transport/agent-hook-spool'

// Older curl needs C numeric parsing; keep the parent script's UTF-8 locale unchanged.
export function posixCurlCommand(curlCommand = 'curl'): string {
  return `LC_ALL= LC_NUMERIC=C ${curlCommand}`
}

const PACK_HOOK_METADATA = `printf '%s\\037%s\\037%s\\037%s\\037%s\\037%s' "$TAVRO_PANE_KEY" "$TAVRO_TAB_ID" "$TAVRO_AGENT_LAUNCH_TOKEN" "$TAVRO_WORKTREE_ID" "$TAVRO_AGENT_HOOK_ENV" "$TAVRO_AGENT_HOOK_VERSION" | base64 | tr -d '\\n'`

/** Defines `tavro_hook_pack_metadata`, which reuses a pane's packed header while every input matches. */
export function buildPosixHookMetadataCacheLines(): string[] {
  return [
    'tavro_hook_pack_metadata() {',
    // Length prefixes keep different inputs from forming the same key.
    '  tavro_hook_meta_key="${#TAVRO_PANE_KEY}:$TAVRO_PANE_KEY ${#TAVRO_TAB_ID}:$TAVRO_TAB_ID ${#TAVRO_AGENT_LAUNCH_TOKEN}:$TAVRO_AGENT_LAUNCH_TOKEN ${#TAVRO_WORKTREE_ID}:$TAVRO_WORKTREE_ID ${#TAVRO_AGENT_HOOK_ENV}:$TAVRO_AGENT_HOOK_ENV ${#TAVRO_AGENT_HOOK_VERSION}:$TAVRO_AGENT_HOOK_VERSION"',
    '  tavro_hook_meta_file=',
    // A stale variable must not create state for an absent Tavro installation.
    '  if [ -r "${TAVRO_AGENT_HOOK_ENDPOINT:-}" ]; then',
    '    tavro_hook_meta_id=$TAVRO_PANE_KEY',
    // Name it like the spool file, which may sit on a Windows drive under WSL.
    '    while :; do case "$tavro_hook_meta_id" in *[/:]*) tavro_hook_meta_id="${tavro_hook_meta_id%%[/:]*}_${tavro_hook_meta_id#*[/:]}" ;; *) break ;; esac; done',
    `    tavro_hook_meta_file="\${TAVRO_AGENT_HOOK_ENDPOINT%/*}/${AGENT_HOOK_METADATA_CACHE_DIR}/pane-$tavro_hook_meta_id"`,
    '    tavro_hook_meta_line=',
    '    IFS= read -r tavro_hook_meta_line 2>/dev/null < "$tavro_hook_meta_file"',
    '    tavro_hook_metadata=${tavro_hook_meta_line%% *}',
    '    [ -z "$tavro_hook_metadata" ] || [ "${tavro_hook_meta_line#* }" != "$tavro_hook_meta_key" ] || return 0',
    '  fi',
    `  tavro_hook_metadata=$(${PACK_HOOK_METADATA}) && [ -n "$tavro_hook_metadata" ] || return 1`,
    '  [ -n "$tavro_hook_meta_file" ] || return 0',
    '  [ -d "${tavro_hook_meta_file%/*}" ] || mkdir -m 700 "${tavro_hook_meta_file%/*}" 2>/dev/null || return 0',
    // Rename so a concurrent event never reads half a line.
    `  printf '%s %s\\n' "$tavro_hook_metadata" "$tavro_hook_meta_key" 2>/dev/null > "$tavro_hook_meta_file.$$" && mv -f "$tavro_hook_meta_file.$$" "$tavro_hook_meta_file" 2>/dev/null`,
    '  return 0',
    '}'
  ]
}

type PosixAgentHookPostOptions = {
  curlCommand?: string
  indent?: string
  decisionHeaderVar?: string
  /** Take the header from `buildPosixHookMetadataCacheLines` instead of packing it every event. */
  cachedMetadata?: boolean
}

export function buildPosixAgentHookPostCommand(
  source: AgentHookSource,
  options: PosixAgentHookPostOptions = {}
): string[] {
  const curlCommand = posixCurlCommand(options.curlCommand ?? 'curl')
  const indent = options.indent ?? '  '
  // Only Claude's and Codex's scripts capture this; the host checks the attachment before trusting it.
  const tmux = source === 'claude' || source === 'codex'
  // Names the decision format the script prints; absent, Tavro never waits on plugins.
  const decision = options.decisionHeaderVar
    ? [`  ${indent}-H "X-Tavro-Hook-Decision: \${${options.decisionHeaderVar}:-}" \\`]
    : []
  const url = `"http://127.0.0.1:\${TAVRO_AGENT_HOOK_PORT}/hook/${source}"`
  const packMetadata = options.cachedMetadata
    ? ['  tavro_hook_pack_metadata && \\']
    : [
        `  tavro_hook_metadata=$(${PACK_HOOK_METADATA}) && \\`,
        '  [ -n "$tavro_hook_metadata" ] && \\'
      ]
  return [
    `if [ "\${TAVRO_AGENT_HOOK_TRANSPORT:-}" = "${TAVRO_HOOK_RAW_JSON_TRANSPORT}" ] && command -v base64 >/dev/null 2>&1 && command -v tr >/dev/null 2>&1; then`,
    ...packMetadata,
    `  printf '%s' "$payload" | ${curlCommand} -sS -X POST ${url} \\`,
    `  ${indent}--connect-timeout "\${connect_timeout:-0.5}" --max-time "\${max_time:-1.5}" \\`,
    `  ${indent}--noproxy "127.0.0.1" \\`,
    `  ${indent}-H "Content-Type: application/json" \\`,
    `  ${indent}-H "X-Tavro-Agent-Hook-Token: \${TAVRO_AGENT_HOOK_TOKEN}" \\`,
    `  ${indent}-H "X-Tavro-Agent-Hook-Meta-Encoding: base64" \\`,
    `  ${indent}-H "X-Tavro-Agent-Hook-Meta: \${tavro_hook_metadata}" \\`,
    `  ${indent}-H "X-Tavro-Agent-Process: \${tavro_agent_process:-}" \\`,
    ...(tmux ? [`  ${indent}-H "X-Tavro-Tmux-Pane: \${tavro_tmux_pane:-}" \\`] : []),
    ...decision,
    `  ${indent}--data-binary @-`,
    'else',
    `  printf '%s' "$payload" | ${curlCommand} -sS -X POST ${url} \\`,
    `  ${indent}--connect-timeout "\${connect_timeout:-0.5}" --max-time "\${max_time:-1.5}" \\`,
    `  ${indent}--noproxy "127.0.0.1" \\`,
    `  ${indent}-H "Content-Type: application/x-www-form-urlencoded" \\`,
    `  ${indent}-H "X-Tavro-Agent-Hook-Token: \${TAVRO_AGENT_HOOK_TOKEN}" \\`,
    ...decision,
    `  ${indent}--data-urlencode "paneKey=\${TAVRO_PANE_KEY}" \\`,
    `  ${indent}--data-urlencode "tabId=\${TAVRO_TAB_ID}" \\`,
    `  ${indent}--data-urlencode "launchToken=\${TAVRO_AGENT_LAUNCH_TOKEN}" \\`,
    `  ${indent}--data-urlencode "worktreeId=\${TAVRO_WORKTREE_ID}" \\`,
    `  ${indent}--data-urlencode "env=\${TAVRO_AGENT_HOOK_ENV}" \\`,
    `  ${indent}--data-urlencode "version=\${TAVRO_AGENT_HOOK_VERSION}" \\`,
    `  ${indent}--data-urlencode "agentProcess=\${tavro_agent_process:-}" \\`,
    ...(tmux ? [`  ${indent}--data-urlencode "tmuxPane=\${tavro_tmux_pane:-}" \\`] : []),
    `  ${indent}--data-urlencode "payload@-"`,
    'fi'
  ]
}
