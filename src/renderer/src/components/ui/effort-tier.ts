export type EffortTier = 'off' | 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export function resolveEffortTier(
  value: string | undefined,
  index: number,
  total: number
): EffortTier {
  const normalized = value?.trim().toLowerCase() ?? ''
  if (!normalized || normalized === 'none' || normalized === 'off') {
    return 'off'
  }
  if (normalized === 'ultracode' || normalized === 'ultra' || normalized === 'max') {
    return 'max'
  }
  if (normalized === 'xhigh' || normalized === 'extra_high' || normalized === 'extra-high') {
    return 'xhigh'
  }
  if (normalized === 'high') {
    return 'high'
  }
  if (normalized === 'medium' || normalized === 'med' || normalized === 'default') {
    return 'medium'
  }
  if (normalized === 'minimal' || normalized === 'min' || normalized === 'low') {
    return 'low'
  }
  if (total <= 1 || index < 0) {
    return 'medium'
  }
  if (index === total - 1) {
    return total >= 4 ? 'max' : 'high'
  }
  if (total >= 5 && index === total - 2) {
    return 'xhigh'
  }
  const ratio = index / (total - 1)
  if (ratio >= 0.65) {
    return 'high'
  }
  if (ratio >= 0.35) {
    return 'medium'
  }
  return 'low'
}
