import { RateLimitServiceFullCyclePreparation } from './service-full-cycle-preparation'
import { disabledUsageSnapshot } from './disabled-usage-snapshot'
import { fetchAntigravityRateLimits } from '../providers/antigravity/antigravity-usage-fetcher'
import {
  antigravityFailureReading,
  describeAntigravityThrownError
} from '../providers/antigravity/antigravity-usage-failure'
import type { ProviderRateLimits } from '../../../shared/agent-usage/rate-limits/rate-limit-types'

export abstract class RateLimitServiceAntigravityUsage extends RateLimitServiceFullCyclePreparation {
  protected isAntigravityUsageEnabled(): boolean {
    return (
      this.antigravityUsageLaunchResolver !== null &&
      (this.antigravityUsageEnabledResolver?.() ?? true)
    )
  }

  protected async runFetchAntigravityOnlyCycle(
    cycleSignal: AbortSignal,
    options?: { force?: boolean }
  ): Promise<void> {
    const resolveLaunch = this.antigravityUsageLaunchResolver
    if (!this.isAntigravityUsageEnabled() || !resolveLaunch) {
      this.updateState({
        ...this.state,
        antigravity: disabledUsageSnapshot('antigravity')
      })
      return
    }
    if (!options?.force && this.shouldSkipAutomatedFetch('antigravity', this.state.antigravity)) {
      return
    }
    const generation = this.antigravityFetchGeneration
    const signal = AbortSignal.any([cycleSignal, this.antigravityUsageAbortController.signal])
    const isCurrent = (): boolean =>
      !signal.aborted && generation === this.antigravityFetchGeneration
    const previous = this.state.antigravity
    let sameAccountPrevious: ProviderRateLimits | null = null
    this.updateState({ ...this.state, antigravity: this.withFetchingStatus(null, 'antigravity') })
    let reading: ProviderRateLimits
    try {
      const launch = await resolveLaunch(signal)
      if (!isCurrent()) {
        return
      }
      this.antigravityAuthConfigured = launch.authConfigured
      const provenance = launch.accountId ? `antigravity:${launch.accountId}` : undefined
      sameAccountPrevious =
        provenance && previous?.usageMetadata?.authProvenance === provenance ? previous : null
      this.updateState({
        ...this.state,
        antigravity: this.withFetchingStatus(sameAccountPrevious, 'antigravity')
      })
      reading = await fetchAntigravityRateLimits({ launch, signal })
      reading = {
        ...reading,
        usageMetadata: { ...reading.usageMetadata, authProvenance: provenance }
      }
    } catch (error) {
      if (!isCurrent()) {
        return
      }
      reading = antigravityFailureReading(describeAntigravityThrownError(error), 'prepare')
    }
    if (!isCurrent()) {
      return
    }
    this.trackActiveFailureStreak('antigravity', reading)
    this.updateState({
      ...this.state,
      antigravity: this.applyStalePolicy(reading, sameAccountPrevious)
    })
  }
}
