import { createRoot, type Root } from 'react-dom/client'

type RendererRootHotData = {
  tavroRendererRoot?: Root
}

export function getOrCreateRendererRoot(
  container: HTMLElement,
  hotData?: RendererRootHotData
): Root {
  const existingRoot = hotData?.tavroRendererRoot
  if (existingRoot) {
    return existingRoot
  }
  const root = createRoot(container)
  if (hotData) {
    hotData.tavroRendererRoot = root
  }
  return root
}
