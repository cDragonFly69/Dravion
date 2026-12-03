import assert from 'node:assert/strict'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setAppEnvironment } from '../../../../src/shared/app-lifecycle/app-environment'
import { setSecretStore } from '../../../../src/shared/secure-storage/secret-store'
import type { RpcContext } from '../../../../src/main/runtime/rpc/core'

const output = join(process.cwd(), 'docs/reports/assets/2026-12-01-antigravity-google-sign-in')
const temporary = mkdtempSync(join(tmpdir(), 'tavro-google-persistence-'))
const profile = join(temporary, 'profile')
const owner = 'isolated-persistence-verification'
const key = randomBytes(32)
let protectionAvailable = true
let notices = 0
const result: Record<string, unknown> = {
  simulated: ['Google authorization and CLI response', 'secret-store key held in this process'],
  real: ['login state machine', 'host sign-in completion', 'credential file reading', 'encrypted vault persistence and account selection'],
  realAccountAccessed: false,
  networkRequests: 0
}

mkdirSync(profile, { recursive: true, mode: 0o700 })
setAppEnvironment({
  getPath: (name) => name === 'userData' ? profile : temporary,
  getAppPath: () => process.cwd(),
  getVersion: () => 'isolated-verification',
  isPackaged: () => false,
  onWillQuit: () => {},
  exit: () => { throw new Error('Unexpected app exit') },
  getAppMetrics: () => []
})
// Force agy's documented file store only inside this disposable verifier process.
process.env.SSH_CONNECTION = '127.0.0.1 1 127.0.0.1 2'
setSecretStore({
  isEncryptionAvailable: () => protectionAvailable,
  describeProtectionGap: () => protectionAvailable ? null : 'Synthetic locked store',
  encryptString: (text) => {
    const nonce = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', key, nonce)
    const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
    return Buffer.concat([nonce, cipher.getAuthTag(), body])
  },
  decryptString: (bytes) => {
    const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
    decipher.setAuthTag(bytes.subarray(12, 28))
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8')
  }
})

async function main() {
  const flow = await import('../../../../src/main/antigravity/antigravity-chat-sign-in')
  const { createAgySignInHost } = await import('../../../../src/main/runtime/rpc/methods/accounts/antigravity-chat-sign-in-host')
  const { getAntigravityAccountService, getAntigravityAccountVaultPath } = await import('../../../../src/main/antigravity/native-account-host')
  const { createEncryptedAntigravityAccountStore } = await import('../../../../src/main/antigravity/native-account-store')
  const { AntigravityAccountService } = await import('../../../../src/main/antigravity/native-account-service')
  const { createAntigravityFileCredentialBackend } = await import('../../../../src/main/antigravity/native-file-credentials')
  const executable = join(temporary, 'agy-fixture')
  writeFileSync(executable, `#!${process.execPath}\n${readFileSync(join(output, 'agy-fixture.cjs'), 'utf8')}`)
  chmodSync(executable, 0o700)
  const host = createAgySignInHost({} as RpcContext, () => { notices += 1 })
  host.agy = async () => ({ command: executable, env: { HOME: temporary, SSH_CONNECTION: process.env.SSH_CONNECTION! } })
  const status = () => flow.readAntigravityChatSignInStatus(owner)
  const phases: string[] = []
  const unsubscribe = flow.subscribeAntigravityChatSignIn(() => phases.push(status().flow?.phase ?? 'none'))
  const waitPhase = async (wanted: string) => {
    await new Promise<void>((resolve, reject) => {
      let dispose = () => {}
      const timer = setTimeout(() => { dispose(); reject(new Error(`Expected ${wanted}; received ${status().flow?.phase}`)) }, 5_000)
      const check = () => {
        if (status().flow?.phase === wanted) {
          clearTimeout(timer)
          dispose()
          resolve()
        }
      }
      dispose = flow.subscribeAntigravityChatSignIn(check)
      check()
    })
  }
  const logIn = async (code: string, expected: string) => {
    const started = flow.startAntigravityChatSignIn(host, owner, 'signIn')
    await waitPhase('waiting')
    await flow.completeAntigravityChatSignIn(owner, started.flowId, code)
    await waitPhase(expected)
    await new Promise<void>((resolve) => setImmediate(resolve))
  }
  try {
    await logIn('first', 'signedIn')
    const service = await getAntigravityAccountService({ runtime: 'host' })
    const first = await service.listAccounts()
    assert.equal(first.accounts.length, 1)
    assert.equal(first.currentAccount?.email, 'first@example.invalid')
    assert.equal(first.activeAccountId, first.selectedAccountId)
    assert.ok(first.selectedAccountId)
    assert.equal(notices, 1)
    const vaultPath = getAntigravityAccountVaultPath()
    assert.ok(existsSync(vaultPath))
    assert.equal(readFileSync(vaultPath).includes(Buffer.from('synthetic-access')), false)
    result.firstSignInSavedAndSelected = true

    await logIn('second', 'signedIn')
    const second = await service.listAccounts()
    assert.equal(second.accounts.length, 2)
    assert.equal(second.currentAccount?.email, 'second@example.invalid')
    assert.equal(second.activeAccountId, second.selectedAccountId)
    assert.equal(notices, 2)
    result.secondSignInRetainsFirst = true

    const credentialPath = join(temporary, '.gemini/antigravity-cli/antigravity-oauth-token')
    const reopened = new AntigravityAccountService(createEncryptedAntigravityAccountStore(vaultPath), createAntigravityFileCredentialBackend(credentialPath))
    assert.deepEqual(await reopened.listAccounts(), second)
    await reopened.selectAccount(first.selectedAccountId!)
    assert.equal((await reopened.listAccounts()).currentAccount?.email, 'first@example.invalid')
    result.vaultReloadAndAccountSwitch = true

    const beforeFailure = readFileSync(vaultPath)
    protectionAvailable = false
    await logIn('second', 'failed')
    assert.match(status().flow?.error ?? '', /Protected secret storage is unavailable/)
    assert.equal(notices, 2)
    assert.deepEqual(readFileSync(vaultPath), beforeFailure)
    result.persistenceFailureShownWithoutSuccessOrOverwrite = true
    result.phases = phases
    result.passed = true
  } finally {
    unsubscribe()
    const current = status().flow
    if (current?.flowId && ['preparing', 'starting', 'waiting', 'verifying'].includes(current.phase))
      await flow.cancelAntigravityChatSignIn(owner, current.flowId)
  }
}

void main().catch((error) => {
  result.failure = String(error)
  process.exitCode = 1
}).finally(() => {
  rmSync(temporary, { recursive: true, force: true })
  result.cleanedUp = !existsSync(temporary)
  writeFileSync(join(output, 'login-persistence-verification.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 2))
})
