import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type {
  AgentJournalBoundedPayload,
  AgentJournalRenderItem
} from '../../../../shared/agent-session/journal/agent-session-journal-types'
import { itemBlocks } from '../../../../shared/agent-session/view/structured-agent-session-item-blocks'
import type { NativeChatBlock } from '../../../../shared/native-chat/native-chat-types'
import { formatToolInput } from '../../../../shared/native-chat/tools/native-chat-tool-summary'
import { errorMessage } from '../../../../shared/errors/error-message'
import type { ProjectContextEntry } from '../../../../shared/project-context/project-context-contract'
import { readProjectContextSource } from './project-context-client'
import type { ProjectContextTarget } from './project-context-target'

type SourceState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; item: AgentJournalRenderItem | null }

export function ProjectContextSource({
  context,
  entry
}: {
  context: ProjectContextTarget
  entry: ProjectContextEntry
}) {
  const t = useTranslate()
  const entryId = entry.id
  const itemId = entry.source.itemId
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<SourceState>({ phase: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    void readProjectContextSource(context, entryId, itemId, controller.signal).then(
      (item) => {
        if (!controller.signal.aborted) {
          setState({ phase: 'ready', item })
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setState({ phase: 'error', message: errorMessage(error) })
        }
      }
    )
    return () => controller.abort()
  }, [context, entryId, itemId, attempt])

  if (state.phase === 'loading') {
    return (
      <p role="status" className="py-3 text-sm text-muted-foreground">
        {t('projectContext.source.loading', 'Loading original source…')}
      </p>
    )
  }
  if (state.phase === 'error') {
    return (
      <div role="alert" className="space-y-2 rounded-md border border-destructive/40 p-3">
        <p className="text-sm text-destructive">
          {t('projectContext.source.error', 'The original source could not be loaded.')}
        </p>
        <p className="break-words text-sm text-muted-foreground">{state.message}</p>
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => {
            setState({ phase: 'loading' })
            setAttempt((value) => value + 1)
          }}
        >
          {t('projectContext.source.retry', 'Retry source')}
        </Button>
      </div>
    )
  }
  if (!state.item) {
    return (
      <p className="text-sm text-muted-foreground">
        {t(
          'projectContext.source.unavailable',
          'The source item is no longer available in the conversation journal.'
        )}
      </p>
    )
  }

  return (
    <div className="space-y-3 border-t border-border pt-3">
      {state.item.revision !== entry.source.itemRevision && (
        <p role="status" className="text-sm text-status-warning-text">
          {t(
            'projectContext.source.revised',
            'This source is revision {{current}}. The summary was captured from revision {{captured}}.',
            { current: state.item.revision, captured: entry.source.itemRevision }
          )}
        </p>
      )}
      {state.item.shortened && (
        <p role="status" className="text-sm text-status-warning-text">
          {t(
            'projectContext.source.shortened',
            'The source was shortened for transport. The content below is incomplete.'
          )}
        </p>
      )}
      <SourceBody item={state.item} />
    </div>
  )
}

function SourceText({ label, text }: { label: string; text: string }) {
  return (
    <div className="min-w-0 space-y-2">
      <p className="break-words text-xs font-medium text-muted-foreground">{label}</p>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-muted/30 p-3 font-mono text-sm leading-relaxed scrollbar-sleek">
        {text}
      </pre>
    </div>
  )
}

function BoundedSource({ label, payload }: { label: string; payload: AgentJournalBoundedPayload }) {
  const t = useTranslate()
  return (
    <div className="space-y-2">
      {payload.truncated && (
        <p className="text-sm text-status-warning-text">
          {t(
            'projectContext.source.truncated',
            'Only part of the original {{bytes}} bytes is available below.',
            { bytes: payload.byteLength }
          )}
        </p>
      )}
      <SourceText label={label} text={payload.head} />
    </div>
  )
}

function SourceBlock({ block }: { block: NativeChatBlock }) {
  const t = useTranslate()
  if (block.type === 'text') {
    return <SourceText label={t('projectContext.source.text', 'Text')} text={block.text} />
  }
  if (block.type === 'tool-call') {
    return (
      <SourceText
        label={t('projectContext.source.input', 'Tool input: {{name}}', { name: block.name })}
        text={formatToolInput(block.input)}
      />
    )
  }
  if (block.type === 'tool-result') {
    return (
      <div className="space-y-2">
        {block.fullOutputItemId && (
          <p className="text-sm text-status-warning-text">
            {t('projectContext.source.blockShortened', 'This tool output is incomplete.')}
          </p>
        )}
        <SourceText label={t('projectContext.source.output', 'Tool output')} text={block.output} />
      </div>
    )
  }
  return (
    <p className="text-sm text-muted-foreground">
      {t(
        'projectContext.source.nonText',
        'This source includes {{kind}} content that is not displayed in this text preview.',
        { kind: block.type }
      )}
    </p>
  )
}

function SourceBody({ item }: { item: AgentJournalRenderItem }) {
  const t = useTranslate()
  const body = item.body
  if (body.kind === 'diff') {
    return (
      <BoundedSource
        label={t('projectContext.source.diff', 'Diff: {{path}}', { path: body.path })}
        payload={body.patch}
      />
    )
  }
  if (body.kind === 'tool-call') {
    return (
      <>
        <SourceText
          label={t('projectContext.source.input', 'Tool input: {{name}}', { name: body.name })}
          text={formatToolInput(body.input)}
        />
        {body.output ? (
          <BoundedSource
            label={t('projectContext.source.output', 'Tool output')}
            payload={body.output}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {t('projectContext.source.noOutput', 'No tool output was recorded.')}
          </p>
        )}
      </>
    )
  }
  const content = itemBlocks(item)
  if (!content || content.blocks.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('projectContext.source.noText', 'This journal item has no text preview.')}
      </p>
    )
  }
  return (
    <div className="space-y-3">
      {body.kind === 'message' && body.translationOriginal && (
        <SourceText
          label={t('projectContext.source.originalText', 'Original message')}
          text={body.translationOriginal}
        />
      )}
      {content.blocks.map((block, index) => (
        <SourceBlock key={`${item.itemId}:${index}`} block={block} />
      ))}
    </div>
  )
}
