/** `node --import tavro-test-register.mjs`: installs the plugin test hooks shipped beside it. */
import { register } from 'node:module'

register('./tavro-test-hooks.mjs', import.meta.url)
