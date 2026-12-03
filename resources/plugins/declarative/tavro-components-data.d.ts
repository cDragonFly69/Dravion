// Tavro components panel catalog 2 (since Tavro 1.4.247): data and content components. Part of the
// `tavro` module with tavro.d.ts, tavro-components.d.ts and tavro-components-layout.d.ts.

declare module 'tavro' {
  import type { IconName, Leaf, MaxHeight, TavroComponent, Tone } from 'tavro'

  export type TableColumn = {
    /** Names the cell in each row's `cells`. */
    key: string
    label: string
    align?: 'start' | 'center' | 'end'
    width?: 'auto' | 'xs' | 'sm' | 'md' | 'lg'
    /** An `auto` column's floor (`xs` 4rem, `sm` 6rem, `md` 9rem), so it keeps room when narrow. */
    minWidth?: 'auto' | 'xs' | 'sm' | 'md'
    /** Drop the column while the table is narrower than `sm` (360px) or `md` (480px). */
    hideBelow?: 'sm' | 'md'
    sortable?: boolean
  }
  /** How a relative time reads: `long` "5 minutes ago", `short` "5m ago", `duration` "5m". */
  export type RelativeTimeFormat = 'long' | 'short' | 'duration'
  /** A cell Tavro keeps current, e.g. `{ type: 'relative', at: agent.stateStartedAt }`. */
  export type RelativeTimeCell = { type: 'relative'; at: number; format?: RelativeTimeFormat }
  export type TableCell = string | number | boolean | null | RelativeTimeCell
  export type TableRow = { key: string; cells: Record<string, TableCell>; disabled?: boolean }
  export type TableSort = { column: string; direction: 'asc' | 'desc' }
  /**
   * Rows scroll inside the table and only those in view are drawn. Sorting is yours: Tavro
   * reports `onSortChange` and draws the rows in the order you give. With `hasMore`, scrolling
   * near the last row calls `onLoadMore` once per length of `rows`.
   */
  export type TableProps = Leaf & {
    label: string
    columns: readonly TableColumn[]
    rows: readonly TableRow[]
    sort?: TableSort
    selectionMode?: 'none' | 'single' | 'multiple'
    selected?: readonly string[]
    defaultSelected?: readonly string[]
    hasMore?: boolean
    loading?: boolean
    emptyText?: string
    maxHeight?: MaxHeight
    onSortChange?: (sort: TableSort) => void
    onSelectionChange?: (selection: { keys: string[] }) => void
    /** Enter or a double click on a row. */
    onRowAction?: (row: { key: string }) => void
    onLoadMore?: () => void
  }
  export type TreeItem = {
    key: string
    label: string
    description?: string
    icon?: IconName
    disabled?: boolean
    /** Children exist but are not loaded: expanding shows a loading row and calls `onToggle`. */
    hasChildren?: boolean
    children?: readonly TreeItem[]
  }
  /** Arrow keys move, expand and collapse; Enter calls `onAction`. Keys are unique across levels. */
  export type TreeProps = Leaf & {
    label: string
    items: readonly TreeItem[]
    selected?: string
    defaultSelected?: string
    /**
     * Open items, when the plugin keeps them (update it from `onToggle`). Tavro's own record is lost
     * when the Tree unmounts, for example on a tab switch.
     */
    expanded?: readonly string[]
    defaultExpanded?: readonly string[]
    maxHeight?: MaxHeight
    onSelect?: (item: { key: string }) => void
    onToggle?: (item: { key: string; expanded: boolean }) => void
    onAction?: (item: { key: string }) => void
  }
  /** GitHub-flavoured Markdown, sanitized. Links open like `Link`; images must be plugin files. */
  export type MarkdownProps = Leaf & { content: string }
  /** Read-only code, highlighted when Tavro knows `language` (built in or from a syntax plugin). */
  export type CodeViewProps = Leaf & {
    code: string
    language?: string
    label?: string
    lineNumbers?: boolean
    wrap?: boolean
    maxHeight?: MaxHeight
  }
  /** An image file in the plugin (`assets/logo.png`); never a URL. `alt: ''` for decoration. */
  export type ImageProps = Leaf & {
    src: string
    alt: string
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'full'
    fit?: 'contain' | 'cover'
    rounded?: boolean
  }
  export type KeyValueItem = {
    label: string
    value: string | number | boolean | null
    tone?: Tone
    code?: boolean
  }
  export type KeyValueProps = Leaf & { label?: string; items: readonly KeyValueItem[] }
  /**
   * Since 1.4.247 (`ui.catalog` 3): a time Tavro keeps current ("5m ago") with no polling. Inline:
   * it may sit inside `Text`.
   */
  export type RelativeTimeProps = Leaf & {
    /** Milliseconds since the epoch, e.g. `Date.now()` or an agent's `stateStartedAt`. */
    at: number
    format?: RelativeTimeFormat
    tone?: Tone
    muted?: boolean
  }

  export const RelativeTime: TavroComponent<RelativeTimeProps>
  export const Table: TavroComponent<TableProps>
  export const Tree: TavroComponent<TreeProps>
  export const Markdown: TavroComponent<MarkdownProps>
  export const CodeView: TavroComponent<CodeViewProps>
  export const Image: TavroComponent<ImageProps>
  export const KeyValue: TavroComponent<KeyValueProps>
}
