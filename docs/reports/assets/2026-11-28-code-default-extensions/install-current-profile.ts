import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { installDefaultCodeExtensions } from '../../../../src/main/code-workbench/code-default-extensions'
import { listCodeExtensions } from '../../../../src/main/code-workbench/code-server-extension-cli'
import type { PreparedCodeRuntime } from '../../../../src/main/code-workbench/code-server-runtime'
import type { CodeDefaultExtensionsState } from '../../../../src/shared/code-workbench/code-server-api'

async function main() {
  const [
    profileArgument,
    projectArgument,
    runtimeArgument,
    archiveArgument,
    evidenceArgument,
    extensionId = 'anthropic.claude-code'
  ] = process.argv.slice(2)
  assert.ok(
    profileArgument && projectArgument && runtimeArgument && archiveArgument && evidenceArgument
  )
  const profileDirectory = await realpath(profileArgument)
  const project = await realpath(projectArgument)
  const runtimeDirectory = await realpath(runtimeArgument)
  const pins = JSON.parse(await readFile('config/code-default-extensions.json', 'utf8'))
  const pin = pins.find((extension: { id: string }) => extension.id === extensionId)
  assert.ok(pin, `Unknown default extension: ${extensionId}`)
  const asset = pin.archives[`${process.platform}-${process.arch}`]
  const archive = await readFile(resolve(archiveArgument))
  assert.equal(archive.length, asset.size)
  assert.equal(createHash('sha256').update(archive).digest('hex'), asset.sha256)
  const key = createHash('sha256').update(`local\0${project}`).digest('hex')
  const directory = join(profileDirectory, 'code-workbench', key)
  const runtime: PreparedCodeRuntime = {
    supervisorEntry: '',
    program: join(runtimeDirectory, 'lib/node'),
    entry: join(runtimeDirectory, 'out/node/entry.js'),
    configPath: join(directory, 'config.yaml'),
    userDataDirectory: join(directory, 'user-data'),
    extensionsDirectory: join(directory, 'extensions')
  }
  assert.ok((await stat(runtime.configPath)).isFile(), 'Use an existing Code project only')
  const cacheDirectory = join(profileDirectory, 'code-extension-downloads')
  await mkdir(cacheDirectory, { recursive: true, mode: 0o700 })
  await copyFile(resolve(archiveArgument), join(cacheDirectory, `${asset.sha256}.vsix`))
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(new Error('Current profile installation timed out')),
    150_000
  )
  const states: CodeDefaultExtensionsState[] = []
  const record: Record<string, unknown> = {
    passed: false,
    project,
    profileDirectory,
    extension: pin.id,
    archiveSha256: asset.sha256,
    states,
    realModelRequests: 0,
    changedAccountCredentials: false
  }
  try {
    const before = await listCodeExtensions(runtime, controller.signal)
    record.before = before.get(pin.id) ?? null
    record.installedBefore = Object.fromEntries(before)
    await installDefaultCodeExtensions(runtime, controller.signal, (state) => states.push(state), {
      cacheDirectory
    })
    const after = await listCodeExtensions(runtime, controller.signal)
    record.after = after.get(pin.id) ?? null
    record.installedAfter = Object.fromEntries(after)
    record.ledger = JSON.parse(await readFile(join(directory, 'default-extensions.json'), 'utf8'))
    assert.ok(record.after, 'The requested extension must be installed')
    for (const [id, version] of before) {
      assert.equal(after.get(id), version, `Existing extension must be preserved: ${id}`)
    }
    assert.equal(after.has('openai.codex-audio'), before.has('openai.codex-audio'))
    record.passed = true
  } catch (error) {
    record.error = String(error)
    throw error
  } finally {
    clearTimeout(timer)
    await writeFile(resolve(evidenceArgument), `${JSON.stringify(record, null, 2)}\n`)
    console.log(JSON.stringify(record))
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
