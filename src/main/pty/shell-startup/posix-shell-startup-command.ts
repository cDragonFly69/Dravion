import { basename, win32 as pathWin32 } from 'node:path'

export const POSIX_SHELL_STARTUP_COMMAND_ENV = 'TAVRO_POSIX_SHELL_STARTUP_COMMAND'

export function supportsPosixShellStartupCommand(shellPath: string): boolean {
  const shellName = pathWin32.basename(basename(shellPath)).toLowerCase()
  return shellName === 'bash' || shellName === 'zsh' || shellName === 'fish'
}

export function getBashStartupCommandPromptBlock(): string {
  return `if [[ \${${POSIX_SHELL_STARTUP_COMMAND_ENV}+present} == present ]]; then
  __tavro_remove_startup_command_prompt_hook() {
    local __tavro_item
    local -a __tavro_remaining=()
    if (( BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 1) )); then
      for __tavro_item in "\${PROMPT_COMMAND[@]+"\${PROMPT_COMMAND[@]}"}"; do
        [[ "$__tavro_item" == "__tavro_run_startup_command" ]] || __tavro_remaining+=("$__tavro_item")
      done
      PROMPT_COMMAND=("\${__tavro_remaining[@]+"\${__tavro_remaining[@]}"}")
    else
      for __tavro_item in "\${__tavro_prompt_command_suffix[@]+"\${__tavro_prompt_command_suffix[@]}"}"; do
        [[ "$__tavro_item" == "__tavro_run_startup_command" ]] || __tavro_remaining+=("$__tavro_item")
      done
      __tavro_prompt_command_suffix=("\${__tavro_remaining[@]+"\${__tavro_remaining[@]}"}")
    fi
  }
  __tavro_run_startup_command() {
    local __tavro_command="$${POSIX_SHELL_STARTUP_COMMAND_ENV}" __tavro_status
    unset ${POSIX_SHELL_STARTUP_COMMAND_ENV}
    __tavro_remove_startup_command_prompt_hook
    unset -f __tavro_remove_startup_command_prompt_hook
    builtin history -s "$__tavro_command" 2>/dev/null || true
    builtin printf '%s\n' "$__tavro_command"
    eval "$__tavro_command"
    __tavro_status=$?
    unset -f __tavro_run_startup_command
    return "$__tavro_status"
  }
  __tavro_append_prompt_command "__tavro_run_startup_command"
fi`
}
