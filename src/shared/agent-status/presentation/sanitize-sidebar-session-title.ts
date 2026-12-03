const INTERNAL_PROTOCOL_TITLE = /^(?:codex|claude|gemini|antigravity|tavro|orca):\/\/\S+/i
const RAW_API_ERROR_TITLE = /^(?:api\s+error|http\s+error|http)\s*:?\s*[45]\d{2}\b/i

/** Reject internal protocol URIs and raw HTTP error strings so sidebar rows keep readable task titles. */
export function sanitizeSidebarSessionTitle(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? ''
  if (!trimmed) {
    return ''
  }
  if (INTERNAL_PROTOCOL_TITLE.test(trimmed) || RAW_API_ERROR_TITLE.test(trimmed)) {
    return ''
  }
  return trimmed
}
