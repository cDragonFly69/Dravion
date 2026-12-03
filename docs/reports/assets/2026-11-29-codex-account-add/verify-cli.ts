import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  buildCodexOAuthLoginArgs,
  codexOAuthLoginEnvironment
} from '../../../../src/main/codex-cli/codex-oauth-login'
import { applyManagedCodexOAuthConfig } from '../../../../src/main/codex/configuration/settings/codex-managed-oauth-config'

const temporary = mkdtempSync('/private/tmp/dravion-codex-login-status-')
const evidence = path.resolve('docs/reports/assets/2026-11-29-codex-account-add')
const record: Record<string, unknown> = { passed: false, networkRequests: 0 }
try {
  const home = path.join(temporary, '.codex')
  mkdirSync(home)
  const config =
    'model_provider="custom"\nforced_login_method="api"\ncli_auth_credentials_store="keyring"\n[model_providers.custom]\nname="Synthetic API"\nbase_url="https://fixture.invalid/v1"\nwire_api="responses"\n'
  writeFileSync(path.join(home, 'config.toml'), config)
  const args = [...buildCodexOAuthLoginArgs(), 'status']
  const result = spawnSync('/opt/homebrew/bin/codex', args, {
    env: { ...codexOAuthLoginEnvironment(process.env), CODEX_HOME: home, HOME: temporary },
    encoding: 'utf8',
    timeout: 10000
  })
  record.args = args
  record.exitCode = result.status
  record.output = result.stdout + result.stderr
  assert.equal(result.error, undefined)
  assert.equal(result.status, 1)
  assert.match(result.stdout + result.stderr, /Not logged in/)
  assert.equal(readFileSync(path.join(home, 'config.toml'), 'utf8'), config)
  const runtimeConfig = applyManagedCodexOAuthConfig(config)
  writeFileSync(path.join(home, 'config.toml'), runtimeConfig)
  const payload = Buffer.from(
    JSON.stringify({
      email: 'cli@example.test',
      'https://api.openai.com/auth': { chatgpt_account_id: 'synthetic-account' }
    })
  ).toString('base64url')
  const auth = JSON.stringify({
    auth_mode: 'chatgpt',
    tokens: {
      id_token: `fixture.${payload}.fixture`,
      access_token: 'synthetic-access',
      refresh_token: 'synthetic-refresh',
      account_id: 'synthetic-account'
    }
  })
  writeFileSync(path.join(home, 'auth.json'), auth)
  const runtime = spawnSync('/opt/homebrew/bin/codex', ['login', 'status'], {
    env: { ...codexOAuthLoginEnvironment(process.env), CODEX_HOME: home, HOME: temporary },
    encoding: 'utf8',
    timeout: 10000
  })
  assert.equal(runtime.error, undefined)
  assert.equal(runtime.status, 0)
  assert.match(runtime.stdout + runtime.stderr, /Logged in using ChatGPT/)
  assert.equal(readFileSync(path.join(home, 'auth.json'), 'utf8'), auth)
  assert.equal(readFileSync(path.join(home, 'config.toml'), 'utf8'), runtimeConfig)
  record.runtimeOAuth = {
    exitCode: runtime.status,
    output: runtime.stdout + runtime.stderr,
    authUnchanged: true
  }
  record.passed = true
} finally {
  rmSync(temporary, { recursive: true, force: true })
  writeFileSync(
    path.join(evidence, 'native-cli-result.json'),
    JSON.stringify(record, null, 2) + '\n'
  )
}
console.log(JSON.stringify(record))
