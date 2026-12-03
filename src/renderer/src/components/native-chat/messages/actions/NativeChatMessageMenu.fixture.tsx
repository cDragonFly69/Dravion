import { useState } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { getDefaultSettings } from '../../../../../../shared/tavro-profiles/constants'
import { NativeChatMessageMenu } from './NativeChatMessageMenu'

function MessageMenuFixture(): React.JSX.Element {
  const [reply, setReply] = useState('')
  return (
    <div className="flex h-72 flex-col justify-end bg-background p-4">
      <p data-reply-result>{reply}</p>
      <NativeChatMessageMenu
        messageId="codex:synthetic:turn:7"
        onReply={() => setReply('Quoted reply added to draft')}
      />
    </div>
  )
}

export const menu = defineFixture({
  width: 360,
  store: { settings: { ...getDefaultSettings('/fixture'), uiLanguage: 'zh' } },
  render: () => <MessageMenuFixture />,
  interact: (frame) => {
    frame
      .querySelector<HTMLButtonElement>('[data-native-chat-message-menu]')
      ?.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' })
      )
  }
})
