import type { UsageApi, UsageData, UsageReadOperation } from './usage-provider-slice-contract'
import type { UsageSnapshot, UsageProviderTypes } from './usage-provider-types'

export function createUsageProviderProjection<
  T extends UsageProviderTypes<string, string, UsageSnapshot>
>(options: {
  read: () => UsageData<T>
  update: (view: number, patch: Partial<UsageData<T>>) => void
  ended: (operation: UsageReadOperation) => boolean
  forcePending: () => boolean
  hasCachedData: (state: T['snapshot']['scanState']) => boolean
}) {
  const { read, update, ended, forcePending, hasCachedData } = options
  return async (
    api: UsageApi<T>,
    current: UsageReadOperation,
    beforeRefresh: boolean
  ): Promise<T['snapshot']['scanState'] | undefined> => {
    while (!ended(current)) {
      const { scope, range, untilTime } = read()
      const snapshot = await api.getSnapshot(
        { scope, range, limit: 10, untilTime },
        current.intent === 0 ? 'recovery' : undefined
      )
      if (ended(current)) {
        return
      }
      if (scope !== read().scope || range !== read().range || untilTime !== read().untilTime) {
        continue
      }
      const loading = forcePending() || (beforeRefresh && current.intent === 2)
      if (
        beforeRefresh &&
        current.intent > 0 &&
        snapshot.scanState.lastScanCompletedAt === null &&
        !hasCachedData(snapshot.scanState)
      ) {
        update(current.view, {
          scanState: { ...snapshot.scanState, isScanning: true, lastScanError: null }
        })
      } else {
        update(current.view, {
          ...snapshot,
          hourly: snapshot.hourly,
          hourlyUnavailable: snapshot.hourlyUnavailable ?? false,
          window: snapshot.window,
          scanState: loading ? { ...snapshot.scanState, isScanning: true } : snapshot.scanState
        })
      }
      return snapshot.scanState
    }
    return undefined
  }
}
