import { useEffect } from 'react'
import { useAppStore } from '../../store/index'

/** Keep the cached display while checking local auth; the account page also requests fresh profile metadata. */
export function useTavroProfileAuthStatusRefresh({
  refreshProfile = false
}: { refreshProfile?: boolean } = {}): void {
  const fetchAuthStatus = useAppStore((state) => state.fetchTavroProfileAuthStatus)
  const refreshAuth = useAppStore((state) => state.refreshCurrentTavroProfileAuth)
  useEffect(() => {
    let cancelled = false
    void fetchAuthStatus().then((auth) => {
      if (!cancelled && refreshProfile && auth?.state === 'connected') {
        void refreshAuth()
      }
    })
    return () => {
      cancelled = true
    }
  }, [fetchAuthStatus, refreshAuth, refreshProfile])
}
