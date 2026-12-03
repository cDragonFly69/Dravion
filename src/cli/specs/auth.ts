import type { CommandSpec } from '../discovery/command-spec'
import { CLI_GLOBAL_FLAGS as GLOBAL_FLAGS } from '../../shared/cli/cli-argument-boundary'

// Separate from `tavro account` (agent accounts): this is the host's own Tavro account.
export const AUTH_COMMAND_SPECS: CommandSpec[] = [
  {
    path: ['auth', 'login'],
    summary: "Sign this host's Tavro in to your Tavro account",
    usage: 'tavro auth login [--org <id|name>] [--switch] [--json]',
    allowedFlags: [...GLOBAL_FLAGS, 'org', 'switch'],
    notes: [
      'Prints a link to open in any browser, and a code. Sign in there, check the page shows the same code, and approve; nothing is pasted back.',
      'The running Tavro on this host keeps the sign-in; this command never writes it. Start Tavro on this host first.',
      '--switch replaces an account that is already signed in. --org picks the organization when you belong to more than one.'
    ],
    examples: ['tavro auth login', 'tavro auth login --org Acme', 'tavro auth login --switch']
  },
  {
    path: ['auth', 'status'],
    summary: "Show which Tavro account this host's Tavro is signed in to",
    usage: 'tavro auth status [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    notes: ['Exits 0 when signed in and 1 otherwise.'],
    examples: ['tavro auth status']
  },
  {
    path: ['auth', 'logout'],
    summary: "Sign this host's Tavro out of its Tavro account",
    usage: 'tavro auth logout [--json]',
    allowedFlags: [...GLOBAL_FLAGS],
    examples: ['tavro auth logout']
  }
]
