import { createHash } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { TAVROD_SERVER_ENTRY_FILENAME } from '../../shared/remote-runtime/tavrod-distribution/tavrod-artifacts'
import {
  assertTavrodServerRuntime,
  handoffToBundledTavrod
} from './runtime-launch/tavrod-bundled-runtime'
import { TAVROD_EXIT_CONFIGURATION } from './serve-startup/tavrod-configuration-exit'
import { enableManagedTavrodCompileCache } from './runtime-launch/tavrod-compile-cache'

declare const TAVROD_SERVER_SHA256: string

let loadServer: (() => void) | undefined

try {
  if (!handoffToBundledTavrod()) {
    assertTavrodServerRuntime()
    const entry = realpathSync(process.argv[1] ?? __filename)
    const server = join(dirname(entry), TAVROD_SERVER_ENTRY_FILENAME)
    if (createHash('sha256').update(readFileSync(server)).digest('hex') !== TAVROD_SERVER_SHA256) {
      throw new Error('The Tavro server does not match its launcher')
    }
    loadServer = () => {
      enableManagedTavrodCompileCache(dirname(entry))
      createRequire(entry)(server)
    }
  }
} catch (error) {
  console.error('tavrod: failed to launch:', error)
  process.exit(TAVROD_EXIT_CONFIGURATION)
}

loadServer?.()
