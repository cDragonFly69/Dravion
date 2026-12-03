import { ArrowUp, CornerDownRight, Loader2 } from 'lucide-react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../shared/tavro-profiles/constants'
import { NativeChatComposerPrimaryButton } from './NativeChatComposerPrimaryButton'

export const states = defineFixture({
  width: 680,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
  render: () => (
    <div className="flex flex-col gap-6 bg-background p-6 text-foreground">
      <div className="grid grid-cols-5 gap-4">
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border/70 bg-card/50 p-4">
          <NativeChatComposerPrimaryButton actionState="send" disabled aria-label="发送（空草稿）">
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </NativeChatComposerPrimaryButton>
          <span className="text-xs text-muted-foreground">发送 · 空</span>
        </div>
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border/70 bg-card/50 p-4">
          <NativeChatComposerPrimaryButton actionState="send" aria-label="发送（就绪）">
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </NativeChatComposerPrimaryButton>
          <span className="text-xs text-muted-foreground">发送 · 就绪</span>
        </div>
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border/70 bg-card/50 p-4">
          <NativeChatComposerPrimaryButton actionState="stop" aria-label="停止智能体">
            <span aria-hidden="true" className="size-[11px] rounded-[2.5px] bg-current" />
          </NativeChatComposerPrimaryButton>
          <span className="text-xs text-muted-foreground">暂停 / 停止</span>
        </div>
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border/70 bg-card/50 p-4">
          <NativeChatComposerPrimaryButton actionState="stopping" disabled aria-label="正在停止…">
            <Loader2
              className="size-4 animate-spin motion-reduce:animate-none"
              strokeWidth={2.25}
            />
          </NativeChatComposerPrimaryButton>
          <span className="text-xs text-muted-foreground">正在停止</span>
        </div>
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border/70 bg-card/50 p-4">
          <NativeChatComposerPrimaryButton actionState="steer" aria-label="插队引导">
            <CornerDownRight className="size-4" strokeWidth={2.15} />
          </NativeChatComposerPrimaryButton>
          <span className="text-xs text-muted-foreground">引导</span>
        </div>
      </div>
    </div>
  )
})
