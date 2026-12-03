import assert from 'node:assert/strict'
import { readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { createPackagedCodeFixture } from './packaged-code-fixture'
import {
  createElectronHomeIsolation,
  assertElectronResolvedIsolatedHome
} from '../../e2e/desktop/electron-fixtures/electron-home-isolation'
import { closeElectronAppForE2E } from '../../e2e/desktop/electron-fixtures/electron-process-shutdown'

const root = process.cwd()
const [appPath, evidence] = process.argv.slice(2)
assert.ok(appPath && evidence, 'Pass the packaged .app path and evidence directory.')
const require = createRequire(path.join(root, 'package.json'))
const { _electron, expect } = require('@stablyai/playwright-test')

async function main() {
  const { temp, userDataDir, project, otherWorktree, folder, subfolder, filePath, current } =
    createPackagedCodeFixture(evidence)
  const isolation = createElectronHomeIsolation({
    inheritedEnv: { PATH: process.env.PATH, TMPDIR: '/private/tmp', LANG: 'zh_CN.UTF-8' },
    launchEnv: {},
    extraEnv: {},
    userDataDir
  })
  const record: Record<string, unknown> = {
    appPath,
    production: true,
    viewport: { width: 1440, height: 960 },
    temp,
    nativePicker:
      'Only the OS chooser result is substituted; registration, ownership, reads and saves use production code.'
  }
  const errors: string[] = []
  let app, page, processHandle
  try {
    app = await _electron.launch({
      executablePath: path.join(appPath, 'Contents/MacOS/Dravion'),
      args: [
        '--password-store=basic',
        '--use-mock-keychain',
        '-ApplePersistenceIgnoreState',
        'YES'
      ],
      env: {
        ...isolation.env,
        TAVRO_BACKGROUND_LAUNCH: '1',
        TAVRO_E2E_HEADLESS: '1',
        NODE_ENV: 'production'
      },
      timeout: 45_000
    })
    processHandle = app.process()
    const identity = await app.evaluate(({ app }) => ({
      name: app.getName(),
      version: app.getVersion(),
      packaged: app.isPackaged,
      home: app.getPath('home')
    }))
    record.identity = identity
    assert.equal(identity.name, 'Dravion')
    assert.equal(identity.packaged, true)
    assertElectronResolvedIsolatedHome(identity.home, isolation)
    page = await app.firstWindow({ timeout: 45_000 })
    page.setDefaultTimeout(20_000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize({ width: 1440, height: 960 })
    await page.waitForFunction(() => Boolean(window.api?.repos))
    assert.equal(await page.evaluate(() => typeof window.__store), 'undefined')
    assert.equal(await page.title(), 'Dravion')
    const added = await page.evaluate(
      (projectPath) => window.api.repos.add({ path: projectPath }),
      project
    )
    assert.ok(!('error' in added), JSON.stringify(added))
    await page.reload()
    await page.locator('[data-worktree-id]').filter({ hasText: 'main' }).first().click()
    await expect(page.locator('.titlebar-app-name-main').first()).toHaveText('Dravion')
    await page.screenshot({ path: path.join(evidence, 'collaboration-mode.png') })
    const toggleBounds = await page
      .getByRole('button', { name: 'Code 模式', exact: true })
      .boundingBox()
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    const surface = page.locator('[data-code-mode]')
    const frame = page.frameLocator('iframe[title="Dravion Code 工作台"]')
    await expect(frame.locator('.monaco-workbench')).toBeVisible({ timeout: 30_000 })
    await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
    const returnBounds = await surface
      .getByRole('button', { name: 'Dravion 协作', exact: true })
      .boundingBox()
    assert.ok(toggleBounds && returnBounds)
    assert.ok(
      Math.abs(toggleBounds.x - returnBounds.x) <= 1,
      JSON.stringify({ toggleBounds, returnBounds })
    )
    assert.ok(Math.abs(toggleBounds.y - returnBounds.y) <= 1)
    assert.equal(toggleBounds.width, returnBounds.width)
    await expect(page.locator('[data-collaboration-mode]')).toBeHidden()
    await expect(page.locator('button[data-floating-terminal-toggle]')).toBeHidden()
    await expect(page.locator('[data-setup-script-prompt-layer]')).toBeHidden()
    assert.equal(await surface.getByRole('button', { name: '返回工作台' }).count(), 0)
    record.modeToggleSamePosition = { collaboration: toggleBounds, code: returnBounds }
    const openFile = async (name: string) => {
      await frame.getByRole('treeitem').filter({ hasText: name }).first().dblclick()
      return frame
        .locator('.monaco-editor')
        .filter({ has: frame.locator('.view-lines') })
        .first()
    }
    let editor = await openFile('review.ts')
    await expect(editor).toContainText('latest checkout')
    record.currentDiskContent = true
    await page.screenshot({ path: path.join(evidence, 'code-mode.png') })
    let input = editor.locator('textarea.inputarea, .native-edit-context').first()
    await input.focus()
    await page.keyboard.press('ControlOrMeta+End')
    await page.keyboard.type('// unsaved draft\n')
    await expect(surface.getByText('1 个未保存', { exact: true })).toBeVisible()
    const frameUrl = await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src')
    await surface.getByRole('button', { name: 'Dravion 协作', exact: true }).click()
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    assert.equal(
      await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src'),
      frameUrl
    )
    await expect(editor).toContainText('unsaved draft')
    record.draftSurvivesModeSwitch = true
    await surface.getByRole('button', { name: '打开文件夹…', exact: true }).click()
    await expect(
      page.getByText('Code 模式还有未保存的编辑。请先保存或撤销，再打开另一个项目。', {
        exact: true
      })
    ).toBeVisible()
    assert.equal(
      await page.locator('iframe[title="Dravion Code 工作台"]').getAttribute('src'),
      frameUrl
    )
    record.dirtyFolderSwitchBlocked = true
    await input.focus()
    await page.keyboard.press('ControlOrMeta+S')
    await expect.poll(() => readFileSync(filePath, 'utf8')).toContain('unsaved draft')
    await expect(surface.getByText('1 个未保存', { exact: true })).toHaveCount(0)
    writeFileSync(filePath, `${current}// external update\n`)
    await expect(editor).toContainText('external update', { timeout: 15_000 })
    record.externalChangeObserved = true
    await surface.getByRole('button', { name: 'Dravion 协作', exact: true }).click()
    const beforeStat = statSync(filePath)
    writeFileSync(filePath, `${current}// changed on disk\n`)
    utimesSync(filePath, beforeStat.atime, beforeStat.mtime)
    await page.getByRole('button', { name: 'Code 模式', exact: true }).click()
    await expect(editor).toContainText('changed on disk')
    record.returnReadsDisk = true
    await input.focus()
    await page.keyboard.press('ControlOrMeta+Shift+F')
    const search = frame.getByRole('textbox', { name: /Search: Type Search Term/i })
    await search.fill('latest checkout')
    await search.press('Enter')
    await expect(frame.locator('.search-view')).toContainText('review.ts')
    record.projectSearch = true

    const chooseFolder = async (chosen: string | null) => {
      await app.evaluate(({ dialog }, chosenPath) => {
        dialog.showOpenDialog = async (...args) => {
          const options = args.at(-1)
          if (!options.properties?.includes('openDirectory')) {
            throw new Error('Expected a directory chooser')
          }
          return { canceled: chosenPath === null, filePaths: chosenPath ? [chosenPath] : [] }
        }
      }, chosen)
    }
    await chooseFolder(null)
    await surface.getByRole('button', { name: '打开文件夹…', exact: true }).click()
    await expect(surface.getByRole('button', { name: '打开文件夹…', exact: true })).toBeEnabled()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
    record.cancelKeepsProject = true
    await chooseFolder(folder)
    await surface.getByRole('button', { name: '打开文件夹…', exact: true }).click()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(folder)
    editor = await openFile('plain.ts')
    await expect(editor).toContainText('ordinary folder')
    const plainRepo = await page.evaluate(
      (folderPath) =>
        window.api.repos.list().then((repos) => repos.find((repo) => repo.path === folderPath)),
      folder
    )
    assert.equal(plainRepo.kind, 'folder')
    record.nonGitFolderOpened = true
    await page.screenshot({ path: path.join(evidence, 'opened-folder.png') })
    await chooseFolder(otherWorktree)
    input = editor.locator('textarea.inputarea, .native-edit-context').first()
    await input.focus()
    await page.keyboard.press('ControlOrMeta+Shift+P')
    const palette = frame.locator('.quick-input-widget')
    await palette.locator('input').fill('>File: Open Folder')
    await palette
      .getByRole('option', { name: /File: Open Folder/ })
      .first()
      .click()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(otherWorktree)
    editor = await openFile('review.ts')
    await expect(editor).toContainText('older checkout')
    await expect(surface.getByText('older-copy', { exact: true })).toBeVisible()
    record.commandPaletteOpensExactWorktree = true
    await page.screenshot({ path: path.join(evidence, 'worktree-path.png') })
    await chooseFolder(subfolder)
    await surface.getByRole('button', { name: '打开文件夹…', exact: true }).click()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(subfolder)
    editor = await openFile('nested.ts')
    await expect(editor).toContainText('selected subfolder')
    assert.equal(await frame.getByRole('treeitem').filter({ hasText: 'review.ts' }).count(), 0)
    record.subfolderScope = true
    await surface.getByRole('button', { name: '当前工作区', exact: true }).click()
    await expect(surface.locator('[data-code-project-root]')).toHaveText(project)
    editor = await openFile('review.ts')
    await expect(editor).toContainText('changed on disk')
    record.returnToWorkspace = true
    record.hidden = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((win) => !win.isVisible())
    )
    assert.equal(record.hidden, true)
    assert.deepEqual(errors, [])
    record.passed = true
  } catch (error) {
    record.passed = false
    record.error = error instanceof Error ? error.stack : String(error)
    if (page) {
      writeFileSync(
        path.join(evidence, 'verification/failure-snapshot.txt'),
        await page.locator('body').ariaSnapshot()
      )
      await page.screenshot({ path: path.join(evidence, 'failure.png') })
    }
    throw error
  } finally {
    record.pageErrors = errors
    if (app) {
      await closeElectronAppForE2E(app, { cleanupDaemonsForUserDataDir: userDataDir })
    }
    record.processExited = processHandle
      ? processHandle.exitCode !== null || processHandle.signalCode !== null
      : true
    rmSync(temp, { recursive: true, force: true })
    record.profileRemoved = true
    writeFileSync(
      path.join(evidence, 'verification/packaged-smoke.json'),
      `${JSON.stringify(record, null, 2)}\n`
    )
  }
  assert.equal(record.processExited, true)
  console.log(JSON.stringify(record, null, 2))
}

const keepAlive = setInterval(() => {}, 1_000)
main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => clearInterval(keepAlive))
