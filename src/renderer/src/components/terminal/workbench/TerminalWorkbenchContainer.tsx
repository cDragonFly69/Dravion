import type React from 'react'
import { useAnyBrowserGuestNeedsPaint } from '../../browser-pane/host-guest/retention/browser-guest-paint-retention'
import { useCodeConversationDock } from '../../code-mode/code-conversation-dock'
import { useCodeMode } from '../../code-mode/code-project-session'
import { PersistentWorkbenchPortal } from './PersistentWorkbenchPortal'
import { TerminalWorkbenchVisibility } from './terminal-workbench-visibility'

// Keep hidden browser guests compositing while a phone/agent drives them; display:none silently stops screencasts.
export function TerminalWorkbenchContainer({
  isVisible,
  children
}: {
  isVisible: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const dock = useCodeConversationDock()
  const codeVisible = useCodeMode((state) => state.visible)
  // The dock registers during layout; keep the editor alive until its DOM destination exists.
  const visible = isVisible && (!codeVisible || dock.visible)
  const retainBrowserGuestPaint = useAnyBrowserGuestNeedsPaint(!visible)
  return (
    <TerminalWorkbenchVisibility value={visible}>
      <PersistentWorkbenchPortal target={dock.target}>
        <div
          className={
            visible
              ? 'flex flex-1 min-w-0 min-h-0'
              : retainBrowserGuestPaint
                ? // Remove the invisible workbench from flex flow so the active page keeps full height.
                  'absolute inset-0 flex opacity-0 pointer-events-none'
                : 'hidden flex-1 min-w-0 min-h-0'
          }
          // Keep hidden paintable panes outside keyboard/accessibility navigation.
          inert={!visible}
          aria-hidden={!visible}
          data-terminal-workbench-container=""
        >
          {children}
        </div>
      </PersistentWorkbenchPortal>
    </TerminalWorkbenchVisibility>
  )
}
