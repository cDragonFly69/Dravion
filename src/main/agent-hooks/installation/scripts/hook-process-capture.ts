/** Capture before Tavro inserts its managed-script shell. */
export const HOOK_PARENT_CAPTURE = 'TAVRO_HOOK_AGENT_PID="${PPID:-}"; export TAVRO_HOOK_AGENT_PID; '

// Uncached, as no builtin tells a reused PID from its old process: Linux reads /proc, macOS runs only ps.
export function buildHookProcessCapture(): string[] {
  return [
    'tavro_agent_process= tavro_agent_pid="${TAVRO_HOOK_AGENT_PID:-}"',
    // Field 2 after the command name is ppid; field 20 is the start time in clock ticks since boot.
    'tavro_agent_stat_fields() { tavro_agent_ppid=${2-}; tavro_agent_start=${20-}; }',
    '[ -z "${TAVRO_PANE_KEY:-}" ] || case "$tavro_agent_pid" in ""|*[!0-9]*) ;; *)',
    '  if [ -r "/proc/$tavro_agent_pid/stat" ]; then',
    '    tavro_agent_stat= tavro_agent_line= tavro_agent_boot= tavro_agent_start= tavro_agent_ppid= tavro_agent_cmdline=',
    // Read to EOF: a command name may contain a newline, and the strip below takes the last ") ".
    '    while IFS= read -r tavro_agent_line || [ -n "$tavro_agent_line" ]; do tavro_agent_stat="$tavro_agent_stat$tavro_agent_line "; tavro_agent_line=; done 2>/dev/null < "/proc/$tavro_agent_pid/stat"',
    '    tavro_agent_stat_fields ${tavro_agent_stat##*) }',
    // agy runs hooks via `sh -c`; a shell that forks for it leaves $PPID on that short-lived wrapper.
    '    case "${tavro_agent_stat%%) *}" in *" (sh"|*" (dash"|*" (bash"|*" (zsh")',
    '      while IFS= read -r tavro_agent_line || [ -n "$tavro_agent_line" ]; do tavro_agent_cmdline="$tavro_agent_cmdline$tavro_agent_line "; tavro_agent_line=; done 2>/dev/null < "/proc/$tavro_agent_pid/cmdline"',
    '      case "$tavro_agent_cmdline" in *TAVRO_HOOK_AGENT_PID=*)',
    '        case "$tavro_agent_ppid" in ""|0|1|*[!0-9]*) ;; *)',
    '          if [ -r "/proc/$tavro_agent_ppid/stat" ]; then',
    '            tavro_agent_pid=$tavro_agent_ppid tavro_agent_stat= tavro_agent_line= tavro_agent_start=',
    '            while IFS= read -r tavro_agent_line || [ -n "$tavro_agent_line" ]; do tavro_agent_stat="$tavro_agent_stat$tavro_agent_line "; tavro_agent_line=; done 2>/dev/null < "/proc/$tavro_agent_pid/stat"',
    '            tavro_agent_stat_fields ${tavro_agent_stat##*) }',
    '          fi ;; esac ;; esac ;; esac',
    '    IFS= read -r tavro_agent_boot 2>/dev/null < /proc/sys/kernel/random/boot_id',
    '    case "$tavro_agent_start" in ""|*[!0-9]*) ;; *)',
    '      [ -z "$tavro_agent_boot" ] || tavro_agent_process="{\\"pid\\":$tavro_agent_pid,\\"platform\\":\\"linux\\",\\"startTime\\":\\"$tavro_agent_boot:$tavro_agent_start\\"}" ;; esac',
    // Bash sets OSTYPE on macOS; other shells still ask uname.
    '  elif case "${OSTYPE-}" in darwin*) ;; *) [ "$(uname -s 2>/dev/null)" = Darwin ] ;; esac; then',
    '    tavro_agent_cmdline=$(exec /bin/ps -p "$tavro_agent_pid" -o ppid=,args= 2>/dev/null)',
    '    tavro_agent_cmdline=${tavro_agent_cmdline#"${tavro_agent_cmdline%%[! ]*}"}',
    '    tavro_agent_ppid=${tavro_agent_cmdline%% *}',
    '    tavro_agent_cmdline=${tavro_agent_cmdline#* }',
    '    tavro_agent_cmdline=${tavro_agent_cmdline#"${tavro_agent_cmdline%%[! ]*}"}',
    // Match the shell on argv[0] only: an agent's prompt in its args can quote this wrapper.
    '    case "${tavro_agent_cmdline%% *}" in sh|*/sh|dash|*/dash|bash|*/bash|zsh|*/zsh)',
    '      case "$tavro_agent_cmdline" in *TAVRO_HOOK_AGENT_PID=*)',
    '        case "$tavro_agent_ppid" in ""|0|1|*[!0-9]*) ;; *) tavro_agent_pid=$tavro_agent_ppid ;; esac ;; esac ;; esac',
    // Match the host probe's timezone when comparing local-time lstart strings.
    '    tavro_agent_start=$(TZ=UTC0 LC_ALL=C exec /bin/ps -p "$tavro_agent_pid" -o lstart= 2>/dev/null)',
    '    tavro_agent_start=${tavro_agent_start#"${tavro_agent_start%%[! ]*}"}',
    '    tavro_agent_start=${tavro_agent_start%"${tavro_agent_start##*[! ]}"}',
    '    [ -z "$tavro_agent_start" ] || tavro_agent_process="{\\"pid\\":$tavro_agent_pid,\\"platform\\":\\"darwin\\",\\"startTime\\":\\"$tavro_agent_start\\"}"',
    '  fi ;;',
    'esac',
    ...buildHookTmuxPaneCapture()
  ]
}

/** A tmux pane's own server, socket and pane id: a hook from inside tmux names a conversation its
 *  server, not the Tavro pane, keeps alive; also a lookup hint for the host's attachment check. */
export function buildHookTmuxPaneCapture(): string[] {
  return [
    'tavro_tmux_pane=',
    'case "${TMUX_PANE:-}" in %[0-9]*) [ -z "${TMUX:-}" ] || tavro_tmux_pane="$TMUX_PANE ${TMUX%,*,*}" ;; esac',
    '[ "$tavro_tmux_pane" != "${TAVRO_INHERITED_TMUX:-}" ] || tavro_tmux_pane='
  ]
}
