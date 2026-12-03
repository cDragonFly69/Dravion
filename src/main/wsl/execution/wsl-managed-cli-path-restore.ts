/** Leads PATH with the managed WSL CLI after startup files ran; an unusable CLI only warns. */
export const WSL_MANAGED_CLI_PATH_RESTORE = `if [ -n "\${TAVRO_WSL_CLI_DIR:-}" ]; then
  if [ -x "$TAVRO_WSL_CLI_DIR/\${TAVRO_CLI_COMMAND:-}" ]; then
    export PATH="$TAVRO_WSL_CLI_DIR\${PATH:+:$PATH}"
  else
    printf 'Tavro CLI unavailable: cannot run %s. Check WSL Windows-drive mount options.\\n' "$TAVRO_WSL_CLI_DIR/\${TAVRO_CLI_COMMAND:-}" >&2
  fi
fi`
