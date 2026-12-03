export const CODE_CONVERSATION_SLOT_CHANNEL = 'dravion:code-conversation-slot'
export const CODE_CONVERSATION_CONTAINER_ID = 'workbench.view.extension.dravion-chat'

export type CodeConversationSlot = {
  x: number
  y: number
  width: number
  height: number
  visible: boolean
  resizing: boolean
}

/** A Code frame may describe its own view rectangle, never draw outside its viewport. */
export function parseCodeConversationSlot(
  value: unknown,
  viewport: { width: number; height: number }
): CodeConversationSlot | null {
  if (!value || typeof value !== 'object') {
    return null
  }
  if (
    !('x' in value) ||
    typeof value.x !== 'number' ||
    !('y' in value) ||
    typeof value.y !== 'number' ||
    !('width' in value) ||
    typeof value.width !== 'number' ||
    !('height' in value) ||
    typeof value.height !== 'number' ||
    !('visible' in value) ||
    typeof value.visible !== 'boolean' ||
    !('resizing' in value) ||
    typeof value.resizing !== 'boolean'
  ) {
    return null
  }
  const { x, y, width, height, visible, resizing } = value
  if (
    ![x, y, width, height].every(Number.isFinite) ||
    x < 0 ||
    y < 0 ||
    width <= 0 ||
    height <= 0 ||
    x + width > viewport.width + 1 ||
    y + height > viewport.height + 1
  ) {
    return null
  }
  return { x, y, width, height, visible, resizing }
}
