/** JSX element factory for the guest `tavro` module. Elements are plain data until rendered. */

export const TAVRO_ELEMENT = Symbol.for('tavro.declarative.element')
export const Fragment = Symbol.for('tavro.declarative.fragment')

export type TavroProps = Record<string, unknown>
/** Loosely typed on purpose: author-facing prop types live in the published `tavro` typings. */
export type TavroComponent = (props: TavroProps) => unknown
export type TavroElementType = string | typeof Fragment | TavroComponent

export type TavroElement = {
  readonly $$typeof: typeof TAVRO_ELEMENT
  readonly type: TavroElementType
  readonly props: TavroProps
  readonly key: string | undefined
}

export function isTavroElement(value: unknown): value is TavroElement {
  return (
    typeof value === 'object' &&
    value !== null &&
    '$$typeof' in value &&
    value.$$typeof === TAVRO_ELEMENT
  )
}

function createElement(type: TavroElementType, props: TavroProps, key: unknown): TavroElement {
  return Object.freeze({
    $$typeof: TAVRO_ELEMENT,
    type,
    props,
    key: key === undefined || key === null ? undefined : String(key)
  })
}

/** Automatic runtime (`jsx`/`jsxs`/`jsxDEV`): children arrive inside `props`. */
export function jsx(type: TavroElementType, props: TavroProps | null, key?: unknown): TavroElement {
  const { key: propKey, ...rest } = props ?? {}
  return createElement(type, rest, key ?? propKey)
}

/** Classic runtime (`h`, `jsxFactory`): children arrive as trailing arguments. */
export function h(
  type: TavroElementType,
  props: TavroProps | null,
  ...children: unknown[]
): TavroElement {
  const { key, ...rest } = props ?? {}
  if (children.length > 0) {
    rest.children = children.length === 1 ? children[0] : children
  }
  return createElement(type, rest, key)
}
