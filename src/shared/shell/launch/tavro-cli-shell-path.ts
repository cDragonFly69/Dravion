// Login profiles can rebuild PATH; re-add Tavro's CLI first and Tavro's own agent copies last.
export const TAVRO_CLI_POSIX_PATH_RESTORE = `if [ -n "\${TAVRO_CLI_BIN_DIR:-}" ]; then
  case "\${PATH:-}" in
    "$TAVRO_CLI_BIN_DIR"|"$TAVRO_CLI_BIN_DIR":*) ;;
    *) export PATH="$TAVRO_CLI_BIN_DIR\${PATH:+:$PATH}" ;;
  esac
fi
if [ -n "\${TAVRO_MANAGED_AGENT_PATH:-}" ]; then
  case ":\${PATH:-}:" in
    *":$TAVRO_MANAGED_AGENT_PATH:"*) ;;
    *) export PATH="\${PATH:+$PATH:}$TAVRO_MANAGED_AGENT_PATH" ;;
  esac
fi`
