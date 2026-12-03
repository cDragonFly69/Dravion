import { Copy, ExternalLink, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import { codeHostErrorText } from '@/lib/source-control/remote/code-host-error-copy'
import type { WorkItemsCacheError } from '@/store/github/cache/cache-model'
import { ghAuthLoginCommand } from '../../../../../../shared/github/projects/project-gh-auth-commands'

export function TaskPageGitHubSourceError({
  error,
  hostLabel,
  disabled,
  retrying,
  onRetry
}: {
  error: WorkItemsCacheError
  hostLabel: string
  disabled: boolean
  retrying: boolean
  onRetry: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const needsCli = error.code === 'github.cliUnavailable'
  const needsLogin = error.code === 'github.authRequired'
  const loginCommand = ghAuthLoginCommand(error.source.host ?? 'github.com')
  const copyLogin = async (): Promise<void> => {
    try {
      await window.api.ui.writeClipboardText(loginCommand)
      toast.success(
        t(
          'codeHost.setup.loginCopied',
          'Login command copied. Run it on the source host, then retry.'
        )
      )
    } catch {
      toast.error(t('codeHost.setup.copyFailed', 'Could not copy the login command.'))
    }
  }

  return (
    <div
      role="alert"
      aria-atomic="true"
      className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      <div className="min-w-0 grow basis-64 space-y-2">
        <p>
          {t('auto.components.TaskPage.0c0de0fc0e', "Couldn't load issues from")}{' '}
          <span className="font-mono">
            {error.source.owner}/{error.source.repo}
          </span>{' '}
          —{' '}
          {codeHostErrorText({
            error: error.message,
            errorCode: error.code,
            errorDetail: error.detail
          })}
        </p>
        {needsCli || needsLogin ? (
          <p className="text-xs text-muted-foreground">
            {t('codeHost.setup.sourceHost', 'Source host: {{host}}', { host: hostLabel })}
          </p>
        ) : null}
        {needsLogin ? (
          <code className="block break-all text-xs text-foreground">{loginCommand}</code>
        ) : null}
        {error.detail ? (
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer">
              {t('codeHost.setup.details', 'Error details')}
            </summary>
            <pre className="mt-2 whitespace-pre-wrap break-words">{error.detail}</pre>
          </details>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {needsCli ? (
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => openAppHttpLink('https://cli.github.com', { event })}
          >
            <ExternalLink className="size-4" />
            {t('codeHost.setup.install', 'Install GitHub CLI')}
          </Button>
        ) : null}
        {needsLogin ? (
          <Button variant="outline" size="sm" onClick={copyLogin}>
            <Copy className="size-4" />
            {t('codeHost.setup.copyLogin', 'Copy login command')}
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={onRetry} disabled={disabled}>
          {retrying ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {retrying
            ? t('auto.components.TaskPage.5b6b2af943', 'Retrying…')
            : t('auto.components.TaskPage.0bfbf62f75', 'Retry')}
        </Button>
      </div>
    </div>
  )
}
