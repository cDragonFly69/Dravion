import { quotePosixShell } from '../../../shared/shell/launch/shell-argument-quoting'
import type { RemoveLocalWorktreeMarkerOptions } from './local-worktree-filesystem'

const PARSE_TAVRO_GITDIR_LINE = [
  'tavro_line=$(LC_ALL=C head -n 1 ./.git)',
  'tavro_line="${tavro_line%"${tavro_line##*[![:space:]]}"}"',
  'case "$tavro_line" in [Gg][Ii][Tt][Dd][Ii][Rr]:*) tavro_gitdir=${tavro_line#*:}; tavro_gitdir="${tavro_gitdir#"${tavro_gitdir%%[![:space:]]*}"}" ;; *) tavro_gitdir="" ;; esac'
].join(' && ')

const VERIFY_MARKER_BATCH_AND_RM = quotePosixShell(
  [
    'tavro_t=$1; tavro_rm=$2; tavro_mid=$3; tavro_sgd=$4; shift 4;',
    '[ "$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_t" 2>/dev/null)" = "$tavro_rm" ] || exit 4;',
    '[ "$(LC_ALL=C stat -c \'%F#%d:%i\' -- . 2>/dev/null)" = "$tavro_rm" ] || exit 4;',
    "if tavro_m=$(LC_ALL=C stat -c '%F#%d:%i' -- ./.git 2>&1); then",
    "case \"$tavro_m\" in 'regular file#'*|'regular empty file#'*) ;; *) exit 4 ;; esac;",
    '[ "${tavro_m#*#}" = "$tavro_mid" ] || exit 4;',
    'tavro_line=$(LC_ALL=C head -n 1 ./.git) || exit 4;',
    'tavro_line="${tavro_line%"${tavro_line##*[![:space:]]}"}";',
    'case "$tavro_line" in [Gg][Ii][Tt][Dd][Ii][Rr]:*) tavro_gd=${tavro_line#*:}; tavro_gd="${tavro_gd#"${tavro_gd%%[![:space:]]*}"}" ;; *) tavro_gd="" ;; esac;',
    '[ "$tavro_gd" = "$tavro_sgd" ] || exit 4;',
    'LC_ALL=C exec rm -rf -- "$@";',
    "else case \"$tavro_m\" in *': No such file or directory'|*': Not a directory') exit 0 ;; *) printf '%s\\n' \"$tavro_m\" >&2; exit 1 ;; esac; fi"
  ].join(' ')
)

const VERIFY_MARKERLESS_BATCH_AND_RM = quotePosixShell(
  [
    'tavro_t=$1; tavro_rm=$2; shift 2;',
    '[ "$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_t" 2>/dev/null)" = "$tavro_rm" ] || exit 4;',
    '[ "$(LC_ALL=C stat -c \'%F#%d:%i\' -- . 2>/dev/null)" = "$tavro_rm" ] || exit 4;',
    "if LC_ALL=C stat -c '%F' -- ./.git >/dev/null 2>&1; then exit 4; fi;",
    'LC_ALL=C exec rm -rf -- "$@"'
  ].join(' ')
)

// Pin the sweep to a subshell cwd verified against tavro_root_meta, re-verify before each rm batch, and exit the subshell before rmdir (#16463).
export function buildWslMarkerLastScript(
  target: string,
  {
    expectedMarker,
    forbidAnyMarker = false,
    expectedRoot,
    requireMarker = false
  }: RemoveLocalWorktreeMarkerOptions
): string {
  const expectedClause = forbidAnyMarker
    ? ' || true'
    : expectedMarker !== undefined
      ? ` || [ "$tavro_gitdir#$tavro_marker_ino" != ${quotePosixShell(expectedMarker)} ]`
      : ''
  const expectedRootClause =
    expectedRoot !== undefined
      ? `if [ "\${tavro_root_meta#*#}" != ${quotePosixShell(expectedRoot)} ]; then exit 4; fi;`
      : ''
  const markerlessBranch = requireMarker
    ? "if LC_ALL=C stat -c '%F' -- ./.git >/dev/null 2>&1; then exit 4; fi;"
    : [
        "if LC_ALL=C stat -c '%F' -- ./.git >/dev/null 2>&1; then exit 4; fi &&",
        `tavro_find_status=0; LC_ALL=C find -P . -mindepth 1 -maxdepth 1 ! -name .git -exec sh -c ${VERIFY_MARKERLESS_BATCH_AND_RM} sh "$tavro_target" "$tavro_root_meta" {} + || tavro_find_status=$?;`,
        'tavro_cur_root=$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_target") || exit $? &&',
        'case "$tavro_cur_root" in \'directory#\'*) ;; *) echo "Refusing to delete non-directory worktree path" >&2; exit 3 ;; esac &&',
        'if [ "$tavro_cur_root" != "$tavro_root_meta" ]; then exit 4; fi &&',
        "if tavro_after=$(LC_ALL=C stat -c '%F' -- ./.git 2>&1); then exit 4;",
        'else case "$tavro_after" in *\': No such file or directory\'|*\': Not a directory\') if [ "$tavro_find_status" -ne 0 ]; then exit "$tavro_find_status"; fi ;; *) printf \'%s\\n\' "$tavro_after" >&2; exit 1 ;; esac; fi;'
      ].join(' ')
  return [
    `tavro_target=${target};`,
    'tavro_root_meta=$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_target") || exit $?;',
    'case "$tavro_root_meta" in \'directory#\'*) ;; *) echo "Refusing to delete non-directory worktree path" >&2; exit 3 ;; esac;',
    expectedRootClause,
    '( cd -P -- "$tavro_target" || exit $?;',
    "tavro_pwd_meta=$(LC_ALL=C stat -c '%F#%d:%i' -- .) || exit $?;",
    'if [ "$tavro_pwd_meta" != "$tavro_root_meta" ]; then exit 4; fi;',
    "if tavro_meta=$(LC_ALL=C stat -c '%F#%d:%i#%i' -- ./.git 2>&1); then tavro_has_git=1;",
    "else case \"$tavro_meta\" in *': No such file or directory'|*': Not a directory') tavro_has_git=0 ;; *) printf '%s\\n' \"$tavro_meta\" >&2; exit 1 ;; esac; fi;",
    'if [ "$tavro_has_git" = 1 ]; then',
    "case \"$tavro_meta\" in 'regular file#'*|'regular empty file#'*) ;; *) exit 4 ;; esac &&",
    'tavro_rest=${tavro_meta#*#} && tavro_marker_id=${tavro_rest%#*} && tavro_marker_ino=${tavro_rest#*#} &&',
    `${PARSE_TAVRO_GITDIR_LINE} &&`,
    `if [ -z "$tavro_gitdir" ]${expectedClause}; then exit 4; fi &&`,
    'tavro_saved_gitdir=$tavro_gitdir &&',
    `tavro_find_status=0; if [ -n "$(LC_ALL=C find -P . -mindepth 1 -maxdepth 1 -name .git -print)" ]; then LC_ALL=C find -P . -mindepth 1 -maxdepth 1 ! -name .git -exec sh -c ${VERIFY_MARKER_BATCH_AND_RM} sh "$tavro_target" "$tavro_root_meta" "$tavro_marker_id" "$tavro_saved_gitdir" {} + || tavro_find_status=$?; else LC_ALL=C find -P . -mindepth 1 -maxdepth 1 \\( ! -iname .git -o ! -samefile ./.git \\) -exec sh -c ${VERIFY_MARKER_BATCH_AND_RM} sh "$tavro_target" "$tavro_root_meta" "$tavro_marker_id" "$tavro_saved_gitdir" {} + || tavro_find_status=$?; fi;`,
    'tavro_cur_root=$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_target") || exit $? &&',
    'case "$tavro_cur_root" in \'directory#\'*) ;; *) echo "Refusing to delete non-directory worktree path" >&2; exit 3 ;; esac &&',
    'if [ "$tavro_cur_root" != "$tavro_root_meta" ]; then exit 4; fi &&',
    "if tavro_after=$(LC_ALL=C stat -c '%F#%d:%i' -- ./.git 2>&1); then",
    "case \"$tavro_after\" in 'regular file#'*|'regular empty file#'*) ;; *) exit 4 ;; esac &&",
    'if [ "${tavro_after#*#}" != "$tavro_marker_id" ]; then exit 4; fi &&',
    `${PARSE_TAVRO_GITDIR_LINE} &&`,
    'if [ "$tavro_gitdir" != "$tavro_saved_gitdir" ]; then exit 4; fi &&',
    'if [ "$tavro_find_status" -ne 0 ]; then exit "$tavro_find_status"; fi &&',
    'LC_ALL=C rm -f -- ./.git;',
    'else case "$tavro_after" in *\': No such file or directory\'|*\': Not a directory\') if [ "$tavro_find_status" -ne 0 ]; then exit "$tavro_find_status"; fi ;; *) printf \'%s\\n\' "$tavro_after" >&2; exit 1 ;; esac; fi;',
    'else',
    markerlessBranch,
    'fi ) || exit $?;',
    'tavro_cur_root=$(LC_ALL=C stat -c \'%F#%d:%i\' -- "$tavro_target") || exit $?;',
    'case "$tavro_cur_root" in \'directory#\'*) ;; *) echo "Refusing to delete non-directory worktree path" >&2; exit 3 ;; esac;',
    'if [ "$tavro_cur_root" != "$tavro_root_meta" ]; then exit 4; fi;',
    'if ! LC_ALL=C rmdir -- "$tavro_target"; then',
    'if LC_ALL=C stat -c \'%F\' -- "$tavro_target/.git" >/dev/null 2>&1; then exit 4; fi;',
    `if [ -n "$(LC_ALL=C ls -A -- "$tavro_target" 2>/dev/null)" ]; then exit ${requireMarker ? '4' : '5'}; fi;`,
    'exit 1;',
    'fi'
  ]
    .filter(Boolean)
    .join(' ')
}
