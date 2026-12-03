import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/** Keep one React tree while Code docks the existing tabs beside the editor. */
export function PersistentWorkbenchPortal({
  target,
  children
}: {
  target: HTMLElement | null
  children: React.ReactNode
}): React.JSX.Element {
  const home = useRef<HTMLDivElement>(null)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const element = document.createElement('div')
    element.style.display = 'contents'
    element.dataset.persistentWorkbench = ''
    home.current?.append(element)
    setContainer(element)
    return () => element.remove()
  }, [])
  useLayoutEffect(() => {
    const destination = target ?? home.current
    if (!container || !destination || container.parentElement === destination) {
      return
    }
    // State-preserving moves also keep embedded guests and focused inputs alive.
    if (container.isConnected && typeof destination.moveBefore === 'function') {
      destination.moveBefore(container, null)
    } else {
      destination.append(container)
    }
  }, [container, target])
  return (
    <>
      <div ref={home} className="contents" />
      {container ? createPortal(children, container) : null}
    </>
  )
}
