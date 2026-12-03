// Clear the launching terminal’s inherited Tavro identity so test branches depend on fixture env, not which agent launched runner.
// Clear the launching terminal's identity too: macOS /etc/zshrc and /etc/bashrc source /etc/{zsh,bash}rc_$TERM_PROGRAM.
for (const name of [
  'TAVRO_AGENT_SESSION_ID',
  'TAVRO_STRUCTURED_SESSION',
  'TAVRO_WORKTREE_ID',
  'TAVRO_WORKSPACE_ID',
  'TAVRO_RUNTIME_SOURCE_ID',
  'TAVRO_RUNTIME_SOURCE_INCARNATION',
  'TAVRO_RUNTIME_SOURCE_PROFILE_PATH',
  'TERM_PROGRAM',
  'TERM_PROGRAM_VERSION',
  'TERM_SESSION_ID'
]) {
  delete process.env[name]
}
