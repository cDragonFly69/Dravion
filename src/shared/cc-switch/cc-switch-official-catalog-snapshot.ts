import snapshot from './cc-switch-official-catalog-snapshot.generated.json'
import type { CcSwitchOfficialCatalog } from './cc-switch-types'

type SnapshotCatalog = {
  nextCheckAt: number
  models: {
    id: string
    label: string
    reasoningLevels: string[]
    reasoningUnavailable?: boolean
    catalogSource: { url: string; fetchedAt: number }
  }[]
}

export const bundledOfficialModelCatalogs: Readonly<Record<string, CcSwitchOfficialCatalog>> =
  Object.fromEntries(
    Object.entries<SnapshotCatalog>(snapshot).map(([brand, catalog]) => [
      brand,
      {
        error: null,
        nextCheckAt: catalog.nextCheckAt,
        models: catalog.models.map(({ reasoningUnavailable, catalogSource, ...model }) => ({
          ...model,
          ...(reasoningUnavailable ? { reasoningUnavailable: true as const } : {}),
          catalogSource: { ...catalogSource, kind: 'official-public' as const }
        }))
      }
    ])
  )
