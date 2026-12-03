import { build } from 'esbuild'
import { join } from 'node:path'
import { TAVROD_LINEAR_SDK_ENTRY } from '../../../../src/shared/remote-runtime/tavrod-distribution/tavrod-artifacts.ts'
import { TAVROD_SERVER_BUILD_TARGET } from './tavrod-entry-build.mjs'

// Bundle @linear/sdk into one CJS file for lazy require: copying would expose chunk names that change each release.
export async function stageTavrodLinearSdk(root, outputDir) {
  await build({
    stdin: {
      contents: "module.exports = require('@linear/sdk')",
      resolveDir: root,
      sourcefile: 'tavrod-linear-sdk-entry.js'
    },
    bundle: true,
    platform: 'node',
    target: TAVROD_SERVER_BUILD_TARGET,
    format: 'cjs',
    outfile: join(outputDir, TAVROD_LINEAR_SDK_ENTRY),
    minify: true,
    sourcemap: false,
    logLevel: 'error'
  })
}
