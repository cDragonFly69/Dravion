const MAX_PROFILE_AVATAR_URL_LENGTH = 2048

export function normalizeProfileAvatarUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_PROFILE_AVATAR_URL_LENGTH) {
    return undefined
  }
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return undefined
  }
  return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
}
