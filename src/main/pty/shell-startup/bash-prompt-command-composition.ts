export const BASH_PROMPT_COMMAND_COMPOSITION_BLOCK = `# Finish bash-preexec's deferred install now; composing PROMPT_COMMAND would strand its install string.
# Not under function tracing: there Tavro's chained DEBUG trap fires preexec during prompt hooks, pairing the wrong command.
# Not for a multi-element PROMPT_COMMAND before bash 5.1: the install rewrites only element 0, so preexec reports the later elements.
if [[ -n "\${__bp_install_string:-}" && -z "\${__bp_enable_subshells:-}" && ! -o functrace && "\${PROMPT_COMMAND[*]:-}" == *"$__bp_install_string"* ]] &&
  ! shopt -q extdebug &&
  { [[ "\${!PROMPT_COMMAND[*]}" == 0 ]] || (( BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 1) )); }; then
  # Its recursion guards skip the install's precmd run (the first prompt runs it) and keep this rcfile out of preexec.
  __bp_inside_precmd=1 __bp_inside_preexec=1
  eval "$__bp_install_string"
  __bp_preexec_interactive_mode=""
  __bp_inside_precmd=0 __bp_inside_preexec=0
fi
__tavro_normalize_prompt_command_part() {
  local __tavro_value="$1" __tavro_output_name="$2" __tavro_character __tavro_chunk
  local __tavro_value_length=\${#1} __tavro_suffix_length=0 __tavro_backslash_length=0
  local __tavro_output_length __tavro_scan_start
  while (( __tavro_value_length - __tavro_suffix_length >= 1024 )); do
    __tavro_scan_start=$(( __tavro_value_length - __tavro_suffix_length - 1024 ))
    __tavro_chunk="\${__tavro_value:__tavro_scan_start:1024}"
    case "$__tavro_chunk" in
      *[!$' \\t\\n;']*) break ;;
      *) __tavro_suffix_length=$(( __tavro_suffix_length + 1024 )) ;;
    esac
  done
  while (( __tavro_suffix_length < __tavro_value_length )); do
    __tavro_character="\${__tavro_value: -__tavro_suffix_length - 1:1}"
    case "$__tavro_character" in
      ' '|$'\\t'|$'\\n'|';') __tavro_suffix_length=$(( __tavro_suffix_length + 1 )) ;;
      *) break ;;
    esac
  done
  __tavro_output_length=$(( \${#__tavro_value} - __tavro_suffix_length ))
  while (( __tavro_output_length - __tavro_backslash_length >= 1024 )); do
    __tavro_scan_start=$(( __tavro_output_length - __tavro_backslash_length - 1024 ))
    __tavro_chunk="\${__tavro_value:__tavro_scan_start:1024}"
    case "$__tavro_chunk" in
      *[!\\\\]*) break ;;
      *) __tavro_backslash_length=$(( __tavro_backslash_length + 1024 )) ;;
    esac
  done
  while (( __tavro_backslash_length < __tavro_output_length )); do
    __tavro_character="\${__tavro_value:__tavro_output_length - __tavro_backslash_length - 1:1}"
    [[ "$__tavro_character" == '\\' ]] || break
    __tavro_backslash_length=$(( __tavro_backslash_length + 1 ))
  done
  # Preserve the first separator when an odd backslash run escapes it.
  if (( __tavro_suffix_length > 0 && __tavro_backslash_length % 2 == 1 )); then
    __tavro_suffix_length=$(( __tavro_suffix_length - 1 ))
    __tavro_backslash_length=0
  fi
  __tavro_output_length=$(( \${#__tavro_value} - __tavro_suffix_length ))
  __tavro_value="\${__tavro_value:0:__tavro_output_length}"
  # Bash 4.4-5.0 scalar prompt evaluation preserves an odd terminal backslash.
  if (( __tavro_suffix_length == 0 && ((BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] >= 4) || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] == 0)) && __tavro_backslash_length % 2 == 1 )); then
    __tavro_value="$__tavro_value\\\\"
  fi
  printf -v "$__tavro_output_name" '%s' "$__tavro_value"
}
__tavro_restore_prompt_status() {
  return "$1"
}
__tavro_update_user_debug_trap() {
  local __tavro_debug_trap_spec="$1" __tavro_unchanged_debug_trap_spec="$2"
  local __tavro_debug_trap_command
  [[ "$__tavro_debug_trap_spec" != "$__tavro_unchanged_debug_trap_spec" ]] || return 0
  [[ "$__tavro_debug_trap_spec" != "trap -- '__tavro_osc133_preexec' DEBUG" ]] || return 0
  if [[ -z "$__tavro_debug_trap_spec" ]]; then
    __tavro_user_debug_trap=""
    unset __tavro_chained_debug_trap
    return 0
  fi
  __tavro_debug_trap_command="\${__tavro_debug_trap_spec#trap -- }"
  __tavro_debug_trap_command="\${__tavro_debug_trap_command% DEBUG}"
  eval "__tavro_user_debug_trap=$__tavro_debug_trap_command"
  unset __tavro_chained_debug_trap
}
__tavro_run_user_debug_trap() {
  if [[ -n "\${__tavro_user_debug_trap:-}" ]]; then
    eval "$__tavro_user_debug_trap" || true
  fi
}
__tavro_adopt_outer_debug_trap() {
  local __tavro_debug_trap_spec="\${__tavro_outer_debug_trap_spec:-}"
  unset __tavro_outer_debug_trap_spec
  __tavro_update_user_debug_trap "$__tavro_debug_trap_spec" "trap -- '__tavro_osc133_preexec' DEBUG"
}
__tavro_run_prompt_command_array() {
  local __tavro_exit_code="\${__tavro_prompt_status:-$?}" __tavro_prompt_part __tavro_prompt_index __tavro_user_count
  local __tavro_suffix_part
  local __tavro_final_prompt_command
  local __tavro_in_prompt_dispatch=1 __tavro_dispatching_user_prompt_command=""
  unset __tavro_prompt_status
  __tavro_adopt_outer_debug_trap
  trap '__tavro_osc133_preexec' DEBUG
  for __tavro_prompt_part in "\${__tavro_prompt_command_prefix[@]+"\${__tavro_prompt_command_prefix[@]}"}"; do
    if (( __tavro_exit_code == 0 )); then
      eval "$__tavro_prompt_part"
    else
      __tavro_restore_prompt_status "$__tavro_exit_code" || eval "$__tavro_prompt_part"
    fi
  done
  __tavro_user_count=0
  for __tavro_prompt_part in "\${__tavro_prompt_command_array[@]+"\${__tavro_prompt_command_array[@]}"}"; do
    __tavro_user_count=$(( __tavro_user_count + 1 ))
  done
  for (( __tavro_prompt_index = 0; __tavro_prompt_index + 1 < __tavro_user_count; __tavro_prompt_index++ )); do
    __tavro_prompt_part="\${__tavro_prompt_command_array[__tavro_prompt_index]}"
    __tavro_dispatching_user_prompt_command=1
    if (( __tavro_exit_code == 0 )); then
      eval "$__tavro_prompt_part"
    else
      __tavro_restore_prompt_status "$__tavro_exit_code" || eval "$__tavro_prompt_part"
    fi
    __tavro_dispatching_user_prompt_command=""
  done
  if (( __tavro_user_count > 0 )); then
    __tavro_prompt_part="\${__tavro_prompt_command_array[__tavro_user_count - 1]}"
    # Why: keep the final user hook and Tavro suffixes in one status-preserving eval.
    __tavro_final_prompt_command='eval "$__tavro_prompt_part"'
    for __tavro_suffix_part in "\${__tavro_prompt_command_suffix[@]+"\${__tavro_prompt_command_suffix[@]}"}"; do
      __tavro_final_prompt_command+=$'\\n'"$__tavro_suffix_part"
    done
    __tavro_dispatching_user_prompt_command=1
    if (( __tavro_exit_code == 0 )); then
      eval "$__tavro_final_prompt_command"
    else
      __tavro_restore_prompt_status "$__tavro_exit_code" || eval "$__tavro_final_prompt_command"
    fi
    __tavro_dispatching_user_prompt_command=""
  else
    for __tavro_prompt_part in "\${__tavro_prompt_command_suffix[@]+"\${__tavro_prompt_command_suffix[@]}"}"; do
      if (( __tavro_exit_code == 0 )); then
        eval "$__tavro_prompt_part"
      else
        __tavro_restore_prompt_status "$__tavro_exit_code" || eval "$__tavro_prompt_part"
      fi
    done
  fi
  return "$__tavro_exit_code"
}
__tavro_finish_legacy_prompt_dispatch() {
  local __tavro_suffix_part
  if [[ -n "\${__tavro_in_prompt_command:-}" ]]; then
    for __tavro_suffix_part in "\${__tavro_prompt_command_suffix[@]+"\${__tavro_prompt_command_suffix[@]}"}"; do
      eval "$__tavro_suffix_part"
    done
  fi
}
__tavro_normalize_prompt_command() {
  [[ -z "\${__tavro_prompt_command_normalized:-}" ]] || return 0
  local __tavro_prompt_part
  local -a __tavro_normalized=()
  for __tavro_prompt_part in "\${PROMPT_COMMAND[@]+"\${PROMPT_COMMAND[@]}"}"; do
    __tavro_normalize_prompt_command_part "$__tavro_prompt_part" __tavro_prompt_part
    [[ -n "$__tavro_prompt_part" ]] && __tavro_normalized+=("$__tavro_prompt_part")
  done
  __tavro_prompt_command_normalized=1
  if (( BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 1) )); then
    PROMPT_COMMAND=("\${__tavro_normalized[@]+"\${__tavro_normalized[@]}"}")
  else
    __tavro_prompt_command_array=("\${__tavro_normalized[@]+"\${__tavro_normalized[@]}"}")
    __tavro_prompt_command_prefix=()
    __tavro_prompt_command_suffix=()
    unset PROMPT_COMMAND
    # Why: PID scope distinguishes legacy prompt dispatch from ordinary user command text.
    __tavro_prompt_status_variable="__tavro_prompt_status_$$"
    __tavro_prompt_status_capture_command="$__tavro_prompt_status_variable=\\$?"
    __tavro_prompt_status_value="\\\${$__tavro_prompt_status_variable}"
    # Why: a changed DEBUG trap misses the capture command, and bash <= 4.3 reverts traps set in functions.
    PROMPT_COMMAND="$__tavro_prompt_status_capture_command; __tavro_in_legacy_prompt_wrapper=1; __tavro_prompt_status=$__tavro_prompt_status_value"'; __tavro_prompt_had_functrace=""; if [[ -o functrace ]]; then __tavro_prompt_had_functrace=1; set +T; fi; __tavro_outer_debug_trap_spec="$(trap -p DEBUG)"; [[ -z "$__tavro_prompt_had_functrace" ]] || set -T; unset __tavro_prompt_had_functrace; __tavro_run_prompt_command_array; __tavro_finish_legacy_prompt_dispatch; trap __tavro_osc133_preexec DEBUG; unset __tavro_in_legacy_prompt_wrapper'
  fi
}
__tavro_prepend_prompt_command() {
  local command="$1"
  __tavro_normalize_prompt_command
  if (( BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 1) )); then
    PROMPT_COMMAND=("$command" "\${PROMPT_COMMAND[@]+"\${PROMPT_COMMAND[@]}"}")
  else
    __tavro_prompt_command_prefix=("$command" "\${__tavro_prompt_command_prefix[@]+"\${__tavro_prompt_command_prefix[@]}"}")
  fi
}
__tavro_append_prompt_command() {
  local command="$1"
  __tavro_normalize_prompt_command
  if (( BASH_VERSINFO[0] > 5 || (BASH_VERSINFO[0] == 5 && BASH_VERSINFO[1] >= 1) )); then
    PROMPT_COMMAND+=("$command")
  else
    __tavro_prompt_command_suffix+=("$command")
  fi
}`
