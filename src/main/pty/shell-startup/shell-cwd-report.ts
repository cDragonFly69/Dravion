// Encode only on folder changes; re-send each prompt so a child shell's report cannot stick.
export const BASH_CWD_REPORT_BLOCK = `__tavro_osc133_cwd_report() {
  if [[ -n "\${MSYSTEM:-}" && -z "\${WSL_DISTRO_NAME:-}" ]]; then
    # Virtual MSYS mounts need a native path probe; never publish them as Windows root folders.
    case "$PWD" in /[A-Za-z]|/[A-Za-z]/*|//*) ;; *) return 0 ;; esac
  fi
  if [[ "$PWD" != "\${__tavro_cwd_reported-}" ]]; then
    __tavro_cwd_reported=$PWD
    local LC_ALL=C __tavro_e= __tavro_c __tavro_i
    for (( __tavro_i = 0; __tavro_i < \${#PWD}; __tavro_i++ )); do
      __tavro_c=\${PWD:__tavro_i:1}
      case $__tavro_c in
        [A-Za-z0-9/._~-]) __tavro_e+=$__tavro_c ;;
        *) builtin printf -v __tavro_c '%d' "'$__tavro_c"; builtin printf -v __tavro_c '%%%02X' $(( __tavro_c & 255 )); __tavro_e+=$__tavro_c ;;
      esac
    done
    if [[ -n "\${MSYSTEM:-}" && -z "\${WSL_DISTRO_NAME:-}" && "$__tavro_e" != //* ]]; then
      __tavro_e="/\${__tavro_e:1:1}:/\${__tavro_e:3}"
    fi
    __tavro_cwd_encoded=$__tavro_e
  fi
  builtin printf '\\033]7;file://localhost%s\\007' "\${__tavro_cwd_encoded-}"
}`

export const ZSH_CWD_REPORT_BLOCK = `__tavro_cwd_report() {
  builtin emulate -L zsh
  builtin setopt no_multibyte
  if [[ $PWD != \${__tavro_cwd_reported-} ]]; then
    builtin typeset -g __tavro_cwd_reported=$PWD
    local __tavro_e= __tavro_c __tavro_i
    for (( __tavro_i = 1; __tavro_i <= $#PWD; __tavro_i++ )); do
      __tavro_c=$PWD[__tavro_i]
      case $__tavro_c in
        ([A-Za-z0-9/._~-]) __tavro_e+=$__tavro_c ;;
        (*) builtin printf -v __tavro_c '%d' "'$__tavro_c"; builtin printf -v __tavro_c '%%%02X' $(( __tavro_c & 255 )); __tavro_e+=$__tavro_c ;;
      esac
    done
    builtin typeset -g __tavro_cwd_encoded=$__tavro_e
  fi
  builtin printf '\\033]7;file://localhost%s\\007' "\${__tavro_cwd_encoded-}"
}`
