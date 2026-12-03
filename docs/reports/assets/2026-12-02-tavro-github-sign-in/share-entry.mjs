// From the repository root with Node 24: node --conditions=tavro-source --import tsx <this file>
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(import.meta.dirname, '../../../..')
const id = 'demo-share_42'
const origin = 'https://share.tavro.example.test'

async function runCase(configured) {
  const require = createRequire(import.meta.url)
  const filename = require.resolve('../../../../src/shared/product/tavro-cloud.json')
  const manifest = require(filename)
  // This child reads the selected deployment from memory. The checked-in manifest stays untouched.
  require.cache[filename].exports = { ...manifest, sharingOrigin: configured ? origin : '' }
  const { DeepLinkState } = await import('../../../../src/main/startup/deep-link-state.ts')
  const { createUiViewActions } =
    await import('../../../../src/renderer/src/store/slices/ui/ui-slice-view-actions.ts')
  const { parseSkillShareId, parseBotShareId } =
    await import('../../../../src/shared/skills/sharing/skill-share-link.ts')
  const { SkillCloudService } =
    await import('../../../../src/main/skills/cloud/skill-cloud-package-service.ts')
  const launch = new DeepLinkState()
  for (const kind of ['skills', 'bots']) {
    const parse = kind === 'skills' ? parseSkillShareId : parseBotShareId
    for (const oldOrigin of ['https://app.orca.dev', 'https://app.onorca.dev']) {
      assert.equal(parse(oldOrigin + '/' + kind + '/share/' + id), null)
    }
    assert.equal(parse(origin + '/' + kind + '/share/' + id), configured ? id : null)
    assert.equal(parse('tavro://' + kind + '/share/' + id), id)
  }
  assert.ok(
    launch.capture([
      configured ? origin + '/skills/share/' + id : 'tavro://skills/share/' + id,
      'tavro://bots/share/' + id
    ])
  )
  const nextInstance = new DeepLinkState()
  const handedOff = launch.drainArguments()
  assert.deepEqual(handedOff, ['tavro://skills/share/' + id, 'tavro://bots/share/' + id])
  nextInstance.capture(handedOff)
  assert.equal(nextInstance.consumeBotShare(), id)
  let state = { activeView: 'activity', recordViewVisit() {} }
  const actions = createUiViewActions(
    (update) => {
      state = { ...state, ...(typeof update === 'function' ? update(state) : update) }
    },
    () => state
  )
  actions.openSkillShare(nextInstance.consumeSkillShare())
  assert.equal(state.activeView, 'skills')
  assert.equal(state.pendingSkillShareId, id)
  const installId = parseSkillShareId(state.pendingSkillShareId)
  assert.equal(installId, id)
  let reads = 0
  globalThis.fetch = async (url, options) => {
    reads++
    assert.equal(url.href, origin + '/v1/skill-shares/' + id)
    assert.equal(options.method, 'GET')
    assert.equal(new Headers(options.headers).has('authorization'), false)
    return Response.json({ share: { id, version: { name: 'Synthetic skill' } } })
  }
  const service = new SkillCloudService('')
  if (configured) {
    const result = await service.resolveShare(installId, {})
    assert.equal(result.status, 'ok')
    assert.equal(result.value.id, id)
    assert.equal(reads, 1)
  } else {
    await assert.rejects(service.resolveShare(installId, {}), /sharing is not configured/)
    assert.equal(reads, 0)
  }
  return {
    deployment: configured ? 'configured' : 'empty',
    skillIdDelivered: true,
    botIdDelivered: true,
    canonicalHandoff: true,
    legacyWebsiteRejected: true,
    publicPreviewTransportCalls: reads
  }
}

function catalogCounts() {
  const counts = {}
  for (const target of ['src/renderer/src', 'mobile/src']) {
    const dir = join(root, target, 'i18n/locales')
    let skills = 0
    let bots = 0
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const entries = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      const skill = entries.auto?.components?.skills?.SkillInstallReviewContent?.['66cff7a804']
      const bot = entries.bots?.share?.receive?.linkPlaceholder
      if (skill !== undefined) {
        assert.equal(skill, 'tavro://skills/share/…')
        skills++
      }
      if (bot !== undefined) {
        assert.equal(bot, 'tavro://bots/share/…')
        bots++
      }
    }
    assert.ok(bots > 0 && (target === 'mobile/src' || skills > 0))
    counts[target] = { skills, bots }
  }
  return counts
}

if (['configured', 'empty'].includes(process.argv[2])) {
  console.log(JSON.stringify(await runCase(process.argv[2] === 'configured')))
} else {
  const cases = ['configured', 'empty'].map((mode) => {
    const proc = spawnSync(
      process.execPath,
      [...process.execArgv, fileURLToPath(import.meta.url), mode],
      {
        cwd: root,
        encoding: 'utf8',
        timeout: 20_000,
        env: { ...process.env, TAVRO_BACKGROUND_LAUNCH: '1', TAVRO_ARTIFACTS_API_URL: undefined }
      }
    )
    assert.equal(proc.status, 0, proc.stderr)
    return JSON.parse(proc.stdout)
  })
  const receipt = {
    recordedAt: new Date().toISOString(),
    node: process.version,
    cases,
    localeEntries: catalogCounts(),
    scope:
      'Executed launch handoff, renderer view action, shared paste parsers and public skill preview service. The transport returned a synthetic response. No public sharing site or live Electron renderer was used.'
  }
  writeFileSync(
    join(import.meta.dirname, 'share-entry.json'),
    JSON.stringify(receipt, null, 2) + '\n'
  )
  console.info('Passed share entry checks for configured and unconfigured releases.')
}
