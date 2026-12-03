import { useSyncExternalStore } from 'react'
import { handleDotWaveAnimationStart } from '@/components/ui/shared-animation-clock'
import { observeOffscreenAnimation } from '@/lib/window-activity/offscreen-animation-pause'
import {
  getWindowParkVisible,
  subscribeWindowParkVisibility
} from '@/lib/window-activity/window-park-visibility'

export function NativeChatActivityDots(): React.JSX.Element {
  const visible = useSyncExternalStore(
    subscribeWindowParkVisibility,
    getWindowParkVisible,
    getWindowParkVisible
  )

  return (
    <span
      ref={observeOffscreenAnimation}
      onAnimationStart={handleDotWaveAnimationStart}
      aria-hidden="true"
      data-native-chat-activity-dots=""
      data-window-hidden={visible ? undefined : ''}
      className="native-chat-activity-dots inline-flex size-4 shrink-0 items-center justify-between"
    >
      <span className="block size-1 rounded-full bg-current" />
      <span className="block size-1 rounded-full bg-current" />
      <span className="block size-1 rounded-full bg-current" />
    </span>
  )
}
