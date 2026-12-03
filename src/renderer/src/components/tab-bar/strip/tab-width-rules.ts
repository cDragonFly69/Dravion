// Tabs share constrained space down to 144px; terminals reserve room for changing titles.
export const TERMINAL_TAB_CONTAINER_WIDTH_CLASSES =
  'w-[300px] max-w-[300px] min-w-[144px] flex-auto'
// Cap intrinsic child widths too, so flex shrink starts from 300px even for very long labels.
export const CONTENT_TAB_CONTAINER_WIDTH_CLASSES =
  'w-max max-w-[300px] min-w-[144px] flex-initial [&>*]:max-w-[300px]'

export const TAB_LABEL_WIDTH_CLASSES = 'tab-label min-w-0 flex-1 truncate'

// Every tab kind leaves room for a readable title and the same close-button target.
export const TAB_CONTENT_SPACING_CLASSES = 'pl-2.5 pr-1.5 text-xs'
