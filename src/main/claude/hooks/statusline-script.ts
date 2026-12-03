import {
  WINDOWS_CLAUDE_BACKGROUND_JOB_GUARD,
  buildPosixClaudeBackgroundJobGuardLines
} from '../../agent-hooks/installation/scripts/claude-background-job-guard'
import { posixCurlCommand } from '../../agent-hooks/installation/scripts/hook-post-command'
import { WINDOWS_HOOK_STDIN_READER } from '../../agent-hooks/installation/scripts/hook-stdin-contract'
import {
  CLAUDE_STATUSLINE_MIN_POST_INTERVAL_SECONDS,
  CLAUDE_STATUSLINE_PATHNAME
} from '../../../shared/agent-usage/rate-limits/claude-statusline-rate-limits'
import { wrapWindowsDirectCmdHookCommand } from '../../agent-hooks/installation/commands/windows-direct-cmd-hook-command'
import { getManagedCommand } from './hook-settings'

const STATUSLINE_CLEANUP_LABEL = 'tavro_statusline_cleanup'
const STATUSLINE_PROBE_LABEL = 'tavro_statusline_probe'

// PowerShell needs a bare safe path; unsafe paths keep runtime HOME to avoid per-tick PowerShell spawns.
export function getManagedStatusLineCommand(scriptPath: string): string {
  return (
    (process.platform === 'win32' ? wrapWindowsDirectCmdHookCommand(scriptPath) : null) ??
    getManagedCommand(scriptPath)
  )
}

// Forward live usage without OAuth polling; emit no stdout to preserve the terminal statusline.
export function getManagedStatusLineScript(target: 'local' | 'posix' = 'local'): string {
  if (target === 'local' && process.platform === 'win32') {
    return [
      '@echo off',
      'setlocal',
      WINDOWS_CLAUDE_BACKGROUND_JOB_GUARD,
      // Endpoint refresh never sets the pane key, so this guard can precede stdin capture.
      'if "%TAVRO_PANE_KEY%"=="" exit /b 0',
      // UUID suffixes and sanitized legacy delimiters keep filenames safe.
      'set "TAVRO_STATUSLINE_PANE_ID=%TAVRO_PANE_KEY:~-36%"',
      'set "TAVRO_STATUSLINE_PANE_ID=%TAVRO_STATUSLINE_PANE_ID::=_%"',
      // Buffer before spawning curl; per-pane names avoid same-second %RANDOM% collisions.
      'set "TAVRO_STATUSLINE_PAYLOAD_FILE=%TEMP%\\tavro-claude-statusline-%TAVRO_STATUSLINE_PANE_ID%.tmp"',
      `${WINDOWS_HOOK_STDIN_READER} >"%TAVRO_STATUSLINE_PAYLOAD_FILE%" 2>nul`,
      // Builtin throttling avoids findstr and curl spawns on streaming ticks.
      'set "TAVRO_STATUSLINE_STAMP_FILE=%TEMP%\\tavro-claude-statusline-last-%TAVRO_STATUSLINE_PANE_ID%.tmp"',
      'set "TAVRO_STATUSLINE_NOW="',
      'set "TAVRO_STATUSLINE_TIME=%TIME: =0%"',
      'for /f "tokens=1-3 delims=:.," %%a in ("%TAVRO_STATUSLINE_TIME%") do set /a "TAVRO_STATUSLINE_NOW=(1%%a %% 100)*3600+(1%%b %% 100)*60+(1%%c %% 100)" 2>nul',
      'set "TAVRO_STATUSLINE_LAST="',
      'set "TAVRO_STATUSLINE_ELAPSED="',
      'if exist "%TAVRO_STATUSLINE_STAMP_FILE%" set /p TAVRO_STATUSLINE_LAST=<"%TAVRO_STATUSLINE_STAMP_FILE%"',
      'if defined TAVRO_STATUSLINE_LAST for /f "delims=0123456789" %%d in ("%TAVRO_STATUSLINE_LAST%") do set "TAVRO_STATUSLINE_LAST="',
      'if defined TAVRO_STATUSLINE_NOW if defined TAVRO_STATUSLINE_LAST set /a "TAVRO_STATUSLINE_ELAPSED=TAVRO_STATUSLINE_NOW-TAVRO_STATUSLINE_LAST" 2>nul',
      `if not defined TAVRO_STATUSLINE_ELAPSED goto :${STATUSLINE_PROBE_LABEL}`,
      `if %TAVRO_STATUSLINE_ELAPSED% GEQ 0 if %TAVRO_STATUSLINE_ELAPSED% LSS ${CLAUDE_STATUSLINE_MIN_POST_INTERVAL_SECONDS} goto :${STATUSLINE_CLEANUP_LABEL}`,
      `:${STATUSLINE_PROBE_LABEL}`,
      // Non-subscriber payloads lack rate_limits; skip their endpoint lookup and curl spawn.
      // Escaped quotes match the JSON key, avoiding false matches in paths.
      '"%SystemRoot%\\System32\\findstr.exe" /c:\\"rate_limits\\" "%TAVRO_STATUSLINE_PAYLOAD_FILE%" >nul 2>nul',
      `if errorlevel 1 goto :${STATUSLINE_CLEANUP_LABEL}`,
      // Refresh stale endpoint coordinates after Tavro restarts, falling back to PTY env.
      'if defined TAVRO_AGENT_HOOK_ENDPOINT if exist "%TAVRO_AGENT_HOOK_ENDPOINT%" call "%TAVRO_AGENT_HOOK_ENDPOINT%" 2>nul',
      `if "%TAVRO_AGENT_HOOK_PORT%"=="" goto :${STATUSLINE_CLEANUP_LABEL}`,
      `if "%TAVRO_AGENT_HOOK_TOKEN%"=="" goto :${STATUSLINE_CLEANUP_LABEL}`,
      // Stamp only eligible posts so skipped ticks never postpone the next post.
      'if defined TAVRO_STATUSLINE_NOW (>"%TAVRO_STATUSLINE_STAMP_FILE%" echo %TAVRO_STATUSLINE_NOW%)',
      // An always-defined field posts empty configDir when unset, rather than a literal %VAR%.
      'set "TAVRO_STATUSLINE_CONFIG_DIR_FIELD=configDir="',
      'if defined CLAUDE_CONFIG_DIR set "TAVRO_STATUSLINE_CONFIG_DIR_FIELD=configDir=%CLAUDE_CONFIG_DIR%"',
      [
        '"%SystemRoot%\\System32\\curl.exe" -sS -X POST',
        `"http://127.0.0.1:%TAVRO_AGENT_HOOK_PORT%${CLAUDE_STATUSLINE_PATHNAME}"`,
        '--connect-timeout 0.5 --max-time 1.5',
        '-H "Content-Type: application/x-www-form-urlencoded"',
        '-H "X-Tavro-Agent-Hook-Token: %TAVRO_AGENT_HOOK_TOKEN%"',
        '--data-urlencode "paneKey=%TAVRO_PANE_KEY%"',
        '--data-urlencode "%TAVRO_STATUSLINE_CONFIG_DIR_FIELD%"',
        '--data-urlencode "env=%TAVRO_AGENT_HOOK_ENV%"',
        '--data-urlencode "version=%TAVRO_AGENT_HOOK_VERSION%"',
        '--data-urlencode "payload@%TAVRO_STATUSLINE_PAYLOAD_FILE%"',
        '>nul 2>&1'
      ].join(' '),
      `:${STATUSLINE_CLEANUP_LABEL}`,
      'del "%TAVRO_STATUSLINE_PAYLOAD_FILE%" >nul 2>nul',
      'exit /b 0',
      ''
    ].join('\r\n')
  }

  return [
    '#!/bin/sh',
    // Builtin capture avoids per-tick cat spawns.
    'payload=',
    'while IFS= read -r tavro_statusline_line || [ -n "$tavro_statusline_line" ]; do',
    '  payload="${payload}${tavro_statusline_line}\n"',
    'done',
    'payload=${payload%?}',
    'if [ -z "$payload" ]; then',
    '  exit 0',
    'fi',
    ...buildPosixClaudeBackgroundJobGuardLines(),
    // Non-subscriber payloads lack rate_limits; avoid spawning curl for them.
    'case "$payload" in',
    '  *\'"rate_limits"\'*) ;;',
    '  *) exit 0 ;;',
    'esac',
    'if [ -n "$TAVRO_AGENT_HOOK_ENDPOINT" ] && [ -r "$TAVRO_AGENT_HOOK_ENDPOINT" ]; then',
    '  . "$TAVRO_AGENT_HOOK_ENDPOINT" 2>/dev/null || :',
    'fi',
    'if [ -z "$TAVRO_AGENT_HOOK_PORT" ] || [ -z "$TAVRO_AGENT_HOOK_TOKEN" ] || [ -z "$TAVRO_PANE_KEY" ]; then',
    '  exit 0',
    'fi',
    // The stable leaf UUID excludes path-unsafe and overlong tab IDs.
    'tavro_statusline_pane_id=${TAVRO_PANE_KEY##*:}',
    // Legacy numeric leaf IDs were tab-local; include a safe tab ID to isolate their stamps.
    'case "$tavro_statusline_pane_id" in',
    "  ''|*[!0-9]*) ;;",
    '  *)',
    '    tavro_statusline_tab_id=${TAVRO_PANE_KEY%:*}',
    '    case "$tavro_statusline_tab_id" in',
    "      ''|*[!A-Za-z0-9._-]*) ;;",
    '      *) tavro_statusline_pane_id="${tavro_statusline_tab_id}_${tavro_statusline_pane_id}" ;;',
    '    esac',
    '    ;;',
    'esac',
    'tavro_statusline_stamp="${TMPDIR:-/tmp}/tavro-claude-statusline-last-${tavro_statusline_pane_id}"',
    // Use the payload clock to avoid per-tick date spawns; fall back if the schema changes.
    'tavro_statusline_now=',
    'case "$payload" in',
    '  *\'"total_duration_ms"\'*)',
    '    tavro_statusline_duration=${payload#*\'"total_duration_ms"\'}',
    '    tavro_statusline_duration=${tavro_statusline_duration#*:}',
    '    tavro_statusline_duration=${tavro_statusline_duration#"${tavro_statusline_duration%%[![:space:]]*}"}',
    '    tavro_statusline_duration=${tavro_statusline_duration%%[!0-9]*}',
    '    case "$tavro_statusline_duration" in',
    '      0|[1-9]|[1-9][0-9]*)',
    '        if [ "${#tavro_statusline_duration}" -le 15 ]; then',
    '          tavro_statusline_now=$((tavro_statusline_duration / 1000))',
    '        fi',
    '        ;;',
    '    esac',
    '    ;;',
    'esac',
    'if [ -z "$tavro_statusline_now" ]; then',
    '  tavro_statusline_now=$(date +%s 2>/dev/null) || tavro_statusline_now=',
    'fi',
    // Canonical decimals avoid fatal dash octal errors (008); malformed stamps must fail open.
    'case "$tavro_statusline_now" in 0|[1-9]|[1-9][0-9]*) ;; *) tavro_statusline_now= ;; esac',
    'if [ -n "$tavro_statusline_now" ] && [ -f "$tavro_statusline_stamp" ]; then',
    '  tavro_statusline_last=',
    '  IFS= read -r tavro_statusline_last <"$tavro_statusline_stamp" 2>/dev/null || :',
    '  case "$tavro_statusline_last" in 0|[1-9]|[1-9][0-9]*) ;; *) tavro_statusline_last= ;; esac',
    '  if [ "${#tavro_statusline_last}" -gt 15 ]; then tavro_statusline_last=; fi',
    '  if [ -n "$tavro_statusline_last" ]; then',
    '    tavro_statusline_elapsed=$((tavro_statusline_now - tavro_statusline_last))',
    `    if [ "$tavro_statusline_elapsed" -ge 0 ] && [ "$tavro_statusline_elapsed" -lt ${CLAUDE_STATUSLINE_MIN_POST_INTERVAL_SECONDS} ]; then`,
    '      exit 0',
    '    fi',
    '  fi',
    'fi',
    'if [ -n "$tavro_statusline_now" ]; then',
    '  printf \'%s\' "$tavro_statusline_now" >"$tavro_statusline_stamp" 2>/dev/null || :',
    'fi',
    `printf '%s' "$payload" | ${posixCurlCommand()} -sS -X POST "http://127.0.0.1:\${TAVRO_AGENT_HOOK_PORT}${CLAUDE_STATUSLINE_PATHNAME}" \\`,
    '  --connect-timeout 0.5 --max-time 1.5 \\',
    '  -H "Content-Type: application/x-www-form-urlencoded" \\',
    '  -H "X-Tavro-Agent-Hook-Token: ${TAVRO_AGENT_HOOK_TOKEN}" \\',
    '  --data-urlencode "paneKey=${TAVRO_PANE_KEY}" \\',
    '  --data-urlencode "configDir=${CLAUDE_CONFIG_DIR}" \\',
    '  --data-urlencode "env=${TAVRO_AGENT_HOOK_ENV}" \\',
    '  --data-urlencode "version=${TAVRO_AGENT_HOOK_VERSION}" \\',
    '  --data-urlencode "payload@-" >/dev/null 2>&1 || true',
    'exit 0',
    ''
  ].join('\n')
}
