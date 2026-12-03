import assert from 'node:assert/strict'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const argv = process.argv.slice(2)
if (!argv.includes('login')) {
  await import('./codex-probe-cli.mjs')
} else {
  const directory = fileURLToPath(new URL('.', import.meta.url))
  const home = process.env.CODEX_HOME
  assert.ok(home && home.startsWith(directory), 'Login escaped the isolated fixture')
  for (const value of [
    'model_provider="openai"',
    'forced_login_method="chatgpt"',
    'cli_auth_credentials_store="file"'
  ]) {
    assert.ok(argv.includes(value), `Missing OAuth override: ${value}`)
  }
  for (const name of ['OPENAI_API_KEY', 'OPENAI_BASE_URL', 'CODEX_API_KEY']) {
    assert.equal(process.env[name], undefined, `Inherited API environment: ${name}`)
  }
  const control = join(directory, 'login-control.json')
  const mode = JSON.parse(readFileSync(control, 'utf8'))
  const config = readFileSync(join(home, 'config.toml'), 'utf8')
  appendFileSync(
    join(directory, 'login-calls.jsonl'),
    JSON.stringify({
      home,
      pid: process.pid,
      argv,
      managedOAuthConfig:
        config.includes('model_provider = "openai"') &&
        config.includes('cli_auth_credentials_store = "file"'),
      account: mode.email,
      forcedWorkspacePreserved: config.includes('forced_chatgpt_workspace_id="fixture-workspace"')
    }) + '\n'
  )
  process.stderr.write(
    'navigate to this url to authenticate:\nhttps://auth.openai.com/oauth/authorize?state=synthetic-test\n'
  )
  if (mode.fail) {
    process.stderr.write('Synthetic account sign-in failed\n')
    process.exitCode = 1
  } else {
    const timer = setInterval(() => {
      if (!existsSync(join(directory, 'login-allow'))) return
      clearInterval(timer)
      const payload = Buffer.from(
        JSON.stringify({
          email: mode.email,
          'https://api.openai.com/auth': {
            chatgpt_account_id: mode.email,
            chatgpt_plan_type: 'plus'
          }
        })
      ).toString('base64url')
      writeFileSync(
        join(home, 'auth.json'),
        JSON.stringify({
          auth_mode: 'chatgpt',
          tokens: {
            id_token: `fixture.${payload}.fixture`,
            access_token: 'synthetic-only',
            account_id: mode.email
          }
        }),
        { mode: 0o600 }
      )
      process.stderr.write('Successfully logged in\n')
    }, 25)
    setTimeout(() => {
      clearInterval(timer)
      process.exit(2)
    }, 45000).unref()
  }
}
