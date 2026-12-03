import type { CommandSpec } from '../discovery/command-spec'
import { LOCAL_COMMAND_FLAGS } from '../arguments/args'

export const AGENT_HOOK_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['agent', 'hooks', 'prepare-codex'],
    summary: "Prepare a WSL pane's Tavro-managed Codex home before a shell launch",
    usage: 'tavro agent hooks prepare-codex',
    allowedFlags: [...LOCAL_COMMAND_FLAGS]
  },
  {
    path: ['agent', 'hooks', 'status'],
    summary: 'Show whether Tavro-managed agent status hooks are enabled',
    usage: 'tavro agent hooks status [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['tavro agent hooks status', 'tavro agent hooks status --json']
  },
  {
    path: ['agent', 'hooks', 'off'],
    summary: 'Disable Tavro-managed agent status hooks and remove local hook entries',
    usage: 'tavro agent hooks off [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['tavro agent hooks off']
  },
  {
    path: ['agent', 'hooks', 'on'],
    summary: 'Enable Tavro-managed agent status hooks',
    usage: 'tavro agent hooks on [--json]',
    allowedFlags: [...LOCAL_COMMAND_FLAGS],
    examples: ['tavro agent hooks on']
  }
]
