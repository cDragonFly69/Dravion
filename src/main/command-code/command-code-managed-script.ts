import { posixCurlCommand } from '../agent-hooks/installation/scripts/hook-post-command'
import { TAVRO_AGENT_HOOKS_DISABLED_ENV } from '../../shared/agent-hook-listener/transport/agent-hook-suppression-env'
import { buildPosixScrubSafeEnvRestoreLines } from '../../shared/agent-hook-listener/transport/agent-hook-scrub-safe-env'
import { buildWindowsAgentHookPostCommand } from '../agent-hooks/installation/commands/windows-agent-hook-post-command'
import {
  buildPosixHookPayloadCapture,
  buildPosixHookSpoolLines,
  buildWindowsHookEnvironmentGuardLines
} from '../agent-hooks/installation/scripts/hook-stdin-contract'

export type CommandCodeManagedScriptTarget = 'local' | 'posix'

export function buildCommandCodeManagedScript(
  target: CommandCodeManagedScriptTarget = 'local'
): string {
  if (target === 'local' && process.platform === 'win32') {
    return [
      '@echo off',
      'setlocal',
      `if "%${TAVRO_AGENT_HOOKS_DISABLED_ENV}%"=="1" exit /b 0`,
      'if "%TAVRO_AGENT_HOOK_PORT%"=="" if defined TAVRO_AGENT_HOOK_ENDPOINT if exist "%TAVRO_AGENT_HOOK_ENDPOINT%" call "%TAVRO_AGENT_HOOK_ENDPOINT%" 2>nul',
      'if "%TAVRO_AGENT_HOOK_TOKEN%"=="" if not "%TAVRO_AGENT_HOOK_PORT%"=="" call :sourceEndpointByPort',
      ...buildWindowsHookEnvironmentGuardLines(),
      buildWindowsAgentHookPostCommand('command-code'),
      'exit /b 0',
      ':sourceEndpointByPort',
      'if not defined APPDATA exit /b 0',
      'if exist "%APPDATA%\\tavro-dev\\agent-hooks" for /r "%APPDATA%\\tavro-dev\\agent-hooks" %%F in (endpoint.cmd) do call :maybeSourceEndpoint "%%~fF"',
      // Per-worktree `pnpm dev` profiles live one level down; FOR /R cannot take a FOR variable as its root.
      'if "%TAVRO_AGENT_HOOK_TOKEN%"=="" if exist "%APPDATA%\\tavro-dev-wt" for /d %%P in ("%APPDATA%\\tavro-dev-wt\\*") do call :scanEndpointDir "%%~fP\\agent-hooks"',
      'if "%TAVRO_AGENT_HOOK_TOKEN%"=="" if exist "%APPDATA%\\tavro\\agent-hooks" for /r "%APPDATA%\\tavro\\agent-hooks" %%F in (endpoint.cmd) do call :maybeSourceEndpoint "%%~fF"',
      'exit /b 0',
      ':scanEndpointDir',
      'if not "%TAVRO_AGENT_HOOK_TOKEN%"=="" exit /b 0',
      'if exist "%~1" for /r "%~1" %%F in (endpoint.cmd) do call :maybeSourceEndpoint "%%~fF"',
      'exit /b 0',
      ':maybeSourceEndpoint',
      'if not "%TAVRO_AGENT_HOOK_TOKEN%"=="" exit /b 0',
      'for /f "tokens=2 delims==" %%P in (\'findstr /b /c:"set TAVRO_AGENT_HOOK_PORT=" "%~1" 2^>nul\') do if "%%P"=="%TAVRO_AGENT_HOOK_PORT%" call "%~1" 2>nul',
      'exit /b 0',
      ''
    ].join('\r\n')
  }

  return [
    '#!/bin/sh',
    // Command Code strips TOKEN-named variables from hook env; pane identity survives.
    ...buildPosixScrubSafeEnvRestoreLines(),
    ...buildPosixHookPayloadCapture(),
    `if [ "\${${TAVRO_AGENT_HOOKS_DISABLED_ENV}:-}" = 1 ]; then exit 0; fi`,
    ...buildPosixHookSpoolLines('command-code'),
    '__tavro_read_ancestor_var() {',
    '  __tavro_name="$1"',
    '  __tavro_pid="${PPID:-}"',
    '  while [ -n "$__tavro_pid" ] && [ "$__tavro_pid" != "0" ] && [ "$__tavro_pid" != "1" ]; do',
    '    __tavro_env=""',
    '    if [ -r "/proc/$__tavro_pid/environ" ]; then',
    '      __tavro_env=$(tr "\\000" "\\n" < "/proc/$__tavro_pid/environ" 2>/dev/null)',
    '    fi',
    '    if [ -z "$__tavro_env" ]; then',
    '      __tavro_env=$(ps eww -p "$__tavro_pid" -o command= 2>/dev/null | tr " " "\\n")',
    '    fi',
    // A scrubbed hook may recover identity, but must never cross a background launch.
    `    if printf '%s\\n' "$__tavro_env" | grep -qx '${TAVRO_AGENT_HOOKS_DISABLED_ENV}=1'; then return 1; fi`,
    '    __tavro_value=$(printf "%s\\n" "$__tavro_env" | sed -n "s/^${__tavro_name}=//p" | head -n 1)',
    '    if [ -n "$__tavro_value" ]; then',
    '      printf "%s\\n" "$__tavro_value"',
    '      return 0',
    '    fi',
    '    __tavro_pid=$(ps -o ppid= -p "$__tavro_pid" 2>/dev/null | tr -d " ")',
    '  done',
    '  return 1',
    '}',
    '__tavro_fill_token_from_ancestor() {',
    '  __tavro_value=$(__tavro_read_ancestor_var TAVRO_AGENT_HOOK_TOKEN) || return 0',
    '  [ -n "$__tavro_value" ] && export "TAVRO_AGENT_HOOK_TOKEN=$__tavro_value"',
    '}',
    '__tavro_endpoint_value() {',
    '  __tavro_endpoint_name="$1"',
    '  __tavro_endpoint_path="$2"',
    '  sed -n "s/^${__tavro_endpoint_name}=//p" "$__tavro_endpoint_path" 2>/dev/null | head -n 1',
    '}',
    '__tavro_fill_from_endpoint_file() {',
    '  __tavro_endpoint_path="$1"',
    '  [ -r "$__tavro_endpoint_path" ] || return 0',
    '  __tavro_endpoint_port=$(__tavro_endpoint_value TAVRO_AGENT_HOOK_PORT "$__tavro_endpoint_path")',
    '  if [ -n "${TAVRO_AGENT_HOOK_PORT:-}" ] && [ -n "$__tavro_endpoint_port" ] && [ "$__tavro_endpoint_port" != "$TAVRO_AGENT_HOOK_PORT" ]; then',
    '    return 0',
    '  fi',
    '  for __tavro_endpoint_name in TAVRO_AGENT_HOOK_PORT TAVRO_AGENT_HOOK_TOKEN TAVRO_AGENT_HOOK_ENV TAVRO_AGENT_HOOK_VERSION; do',
    '    eval "__tavro_current=\\${$__tavro_endpoint_name:-}"',
    '    [ -z "$__tavro_current" ] || continue',
    '    __tavro_endpoint_value=$(__tavro_endpoint_value "$__tavro_endpoint_name" "$__tavro_endpoint_path")',
    '    [ -n "$__tavro_endpoint_value" ] && export "$__tavro_endpoint_name=$__tavro_endpoint_value"',
    '  done',
    '}',
    'if [ -n "$TAVRO_AGENT_HOOK_ENDPOINT" ] && [ -r "$TAVRO_AGENT_HOOK_ENDPOINT" ]; then',
    '  __tavro_fill_from_endpoint_file "$TAVRO_AGENT_HOOK_ENDPOINT"',
    'fi',
    '# Recover stripped token metadata by matching the preserved loopback port.',
    'if [ -z "$TAVRO_AGENT_HOOK_TOKEN" ] && [ -n "$TAVRO_AGENT_HOOK_PORT" ]; then',
    '  for endpoint in \\',
    '    "$HOME/Library/Application Support/tavro-dev/agent-hooks"/*/endpoint.env \\',
    '    "$HOME/Library/Application Support/tavro-dev/agent-hooks/endpoint.env" \\',
    '    "${XDG_CONFIG_HOME:-$HOME/.config}/tavro-dev/agent-hooks"/*/endpoint.env \\',
    '    "${XDG_CONFIG_HOME:-$HOME/.config}/tavro-dev/agent-hooks/endpoint.env" \\',
    '    "$HOME/Library/Application Support/tavro-dev-wt"/*/agent-hooks/*/endpoint.env \\',
    '    "${XDG_CONFIG_HOME:-$HOME/.config}/tavro-dev-wt"/*/agent-hooks/*/endpoint.env \\',
    '    "$HOME/Library/Application Support/tavro/agent-hooks/endpoint.env" \\',
    '    "${XDG_CONFIG_HOME:-$HOME/.config}/tavro/agent-hooks/endpoint.env"; do',
    '    [ -r "$endpoint" ] || continue',
    '    endpoint_port=$(sed -n "s/^TAVRO_AGENT_HOOK_PORT=//p" "$endpoint" | head -n 1)',
    '    if [ "$endpoint_port" = "$TAVRO_AGENT_HOOK_PORT" ]; then',
    '      __tavro_fill_from_endpoint_file "$endpoint"',
    '      break',
    '    fi',
    '  done',
    'fi',
    // Last resort for hosts without an endpoint file: read only the token from the parent TUI.
    'if [ -z "$TAVRO_AGENT_HOOK_TOKEN" ] && [ -n "$TAVRO_PANE_KEY" ] && [ -n "$TAVRO_AGENT_HOOK_PORT" ]; then',
    '  __tavro_fill_token_from_ancestor',
    'fi',
    'if [ -z "$TAVRO_AGENT_HOOK_PORT" ] || [ -z "$TAVRO_AGENT_HOOK_TOKEN" ] || [ -z "$TAVRO_PANE_KEY" ]; then',
    '  spool_hook_event',
    '  exit 0',
    'fi',
    // Bound stalled posts and pipe large payloads through stdin to avoid EDR command-line false positives.
    `printf '%s' "$payload" | ${posixCurlCommand()} -sS -X POST "http://127.0.0.1:\${TAVRO_AGENT_HOOK_PORT}/hook/command-code" \\`,
    '  --connect-timeout 0.5 --max-time 1.5 \\',
    '  -H "Content-Type: application/x-www-form-urlencoded" \\',
    '  -H "X-Tavro-Agent-Hook-Token: ${TAVRO_AGENT_HOOK_TOKEN}" \\',
    '  --data-urlencode "paneKey=${TAVRO_PANE_KEY}" \\',
    '  --data-urlencode "tabId=${TAVRO_TAB_ID}" \\',
    '  --data-urlencode "launchToken=${TAVRO_AGENT_LAUNCH_TOKEN}" \\',
    '  --data-urlencode "worktreeId=${TAVRO_WORKTREE_ID}" \\',
    '  --data-urlencode "env=${TAVRO_AGENT_HOOK_ENV}" \\',
    '  --data-urlencode "version=${TAVRO_AGENT_HOOK_VERSION}" \\',
    '  --data-urlencode "payload@-" >/dev/null 2>&1 || spool_hook_event',
    'exit 0',
    ''
  ].join('\n')
}
