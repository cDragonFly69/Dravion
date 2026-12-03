import { isAbsolute } from 'node:path'
import type { RpcContext } from '../../core'
import { resolveHostStructuredAgentLaunchEnvironment } from '../../../agent-session/launch/structured-agent-launch-support'
import { acpHostBackendInput } from '../../../../acp/launch/acp-launch-command'
import { ANTIGRAVITY_LAUNCH_SPEC } from '../../../../antigravity/antigravity-acp-launch-spec'
import { getProfileUserDataPath } from '../../../../tavro-profiles/profile-storage-paths'
import type { AntigravityChatSignInHost } from '../../../../antigravity/antigravity-chat-sign-in'
import { AntigravitySignInSentence } from '../../../../antigravity/antigravity-chat-account'
import { getAntigravityAccountService } from '../../../../antigravity/native-account-host'
import { ensureManagedAgentCliInstalled } from '../host-management/managed-runtime-install'

/** Signs agy in where chats on agy's own home run it, with their environment. */
export const createAgySignInHost = (
  ctx: RpcContext,
  onSignedIn: () => void
): AntigravityChatSignInHost => ({
  agy: async (signal) => {
    const settings = ctx.runtime.requireStore().getSettings()
    const shellEnv = await resolveHostStructuredAgentLaunchEnvironment('antigravity', settings)
    signal.throwIfAborted()
    const resolveInput = () =>
      acpHostBackendInput(
        ANTIGRAVITY_LAUNCH_SPEC,
        shellEnv,
        getProfileUserDataPath(),
        ctx.runtime.requireStore().getSettings()
      )
    let input = await resolveInput()
    if (!input || !isAbsolute(input.command)) {
      if (settings.antigravityManagedAgyEnabled === false) {
        throw new AntigravitySignInSentence(
          "Tavro's Antigravity runtime is disabled. Enable it in Settings > Agents or install agy on this host, then try again."
        )
      }
      try {
        await ensureManagedAgentCliInstalled('antigravity', ctx, signal)
      } catch (cause) {
        signal.throwIfAborted()
        throw new AntigravitySignInSentence(
          cause instanceof Error ? cause.message : 'Antigravity could not be installed.',
          { cause }
        )
      }
      signal.throwIfAborted()
      input = await resolveInput()
    }
    signal.throwIfAborted()
    if (!input || !isAbsolute(input.command)) {
      throw new AntigravitySignInSentence(
        'The installed Antigravity runtime could not be found. Check Settings > Agents and try again.'
      )
    }
    const env = { ...input.env }
    for (const key of input.envToDelete) {
      delete env[key]
    }
    return { command: input.command, env }
  },
  signedIn: async (_intent, signal) => {
    try {
      const accounts = await getAntigravityAccountService({ runtime: 'host' })
      await accounts.addCurrentAccount({ select: true, signal })
      signal.throwIfAborted()
      onSignedIn()
    } catch (cause) {
      signal.throwIfAborted()
      throw new AntigravitySignInSentence(
        cause instanceof Error
          ? cause.message
          : 'The signed-in Antigravity account could not be saved.',
        { cause }
      )
    }
  }
})
