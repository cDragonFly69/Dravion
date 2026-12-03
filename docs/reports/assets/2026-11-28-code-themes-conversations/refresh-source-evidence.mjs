import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const evidence = path.join(root, 'docs/reports/assets/2026-11-28-code-themes-conversations')
const gate = JSON.parse(readFileSync(path.join(evidence, 'gate-base.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(path.join(evidence, 'change-manifest.json'), 'utf8'))
const previous = JSON.parse(readFileSync(path.join(evidence, 'source-changes.json'), 'utf8'))
const hash = (value) => createHash('sha256').update(value).digest('hex')
const index = path.join(root, '.git/index')
assert.equal(hash(readFileSync(index)), gate.realIndexSha256)
const git = (args) =>
  execFileSync('git', args, {
    cwd: root,
    env: {
      ...process.env,
      GIT_DIR: gate.gitDir,
      GIT_INDEX_FILE: path.join(gate.gitDir, 'index'),
      GIT_WORK_TREE: root
    },
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024
  })
const changed = git(['diff', '--name-only', gate.base]).trim().split('\n').filter(Boolean)
const files = manifest.map((file) => {
  const original = previous.files.find((item) => item.path === file)
  assert.ok(original, `Missing source baseline: ${file}`)
  return { ...original, afterSha256: hash(readFileSync(path.join(root, file))) }
})
const diff = git(['diff', '--binary', gate.base, '--', ...manifest])
writeFileSync(path.join(evidence, 'source-changes.diff'), diff)
const taskDiff = diff
  .split(/(?=^diff --git )/m)
  .map((section) => {
    if (!section.startsWith('diff --git a/src/renderer/src/i18n/locales/')) {
      return section
    }
    const [header, ...hunks] = section.split(/(?=^@@ )/m)
    return (
      header.replace(/^index .*\n/m, '') +
      hunks.filter((hunk) => hunk.includes('"codeMode"')).join('')
    )
  })
  .join('')
writeFileSync(path.join(evidence, 'task-changes.diff'), taskDiff)
writeFileSync(
  path.join(evidence, 'source-changes.json'),
  `${JSON.stringify(
    {
      date: '2026-11-28',
      refreshedAt: new Date().toISOString(),
      base: gate.base,
      realIndexUnmodified: true,
      realIndexSha256: gate.realIndexSha256,
      concurrentFilesOutsideThisChange: changed.filter((file) => !manifest.includes(file)),
      sharedFileConcurrentChanges: {
        files: manifest.filter((file) => file.includes('/i18n/locales/')),
        description:
          'WorkBuddy/Doubao label additions are concurrent work. Complete snapshot diffs and hashes retain them; task-changes.diff includes only this task’s codeMode locale hunks.'
      },
      files
    },
    null,
    2
  )}\n`
)
assert.equal(hash(readFileSync(index)), gate.realIndexSha256)
console.log(JSON.stringify({ files: files.length, realIndexUnmodified: true }))
