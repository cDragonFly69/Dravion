import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runProcess } from '@tavro/process-host'
import type { Plugin } from 'vite'
import runtimePin from '../code-server-runtime.json'

export function createCodeWorkbenchAssetsPlugin(): Plugin {
  return {
    name: 'tavro-code-workbench-assets',
    async buildStart() {
      const builtin = resolve(
        runtimePin.runtimeDirectory,
        'lib/vscode/extensions/dravion-workbench'
      )
      if (existsSync(resolve(runtimePin.runtimeDirectory, 'runtime.json'))) {
        await mkdir(builtin, { recursive: true })
        for (const file of ['package.json', 'extension.cjs']) {
          await writeFile(
            resolve(builtin, file),
            await readFile(resolve('resources/code-workbench-extension', file))
          )
        }
      }
      const directory = resolve('src/code-workbench')
      const cli = resolve(directory, 'node_modules/vite/bin/vite.js')
      if (!existsSync(cli)) {
        throw new Error(
          'Code workbench dependencies are missing. Run npm ci --prefix src/code-workbench --ignore-scripts first.'
        )
      }
      const result = await runProcess({
        program: process.execPath,
        args: [cli, 'build', '--config', resolve(directory, 'vite.config.mjs')],
        cwd: directory,
        timeoutMs: 60_000
      })
      if (result.code !== 0) {
        throw new Error(
          `Code workbench build failed: ${result.stderr || result.stdout || result.signal || result.code}`
        )
      }
    }
  }
}
