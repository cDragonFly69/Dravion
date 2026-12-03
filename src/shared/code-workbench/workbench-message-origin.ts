export function getWorkbenchMessageOrigins(location: { origin: string; protocol: string }): {
  receiveOrigin: string
  targetOrigin: string
} {
  // Electron file documents report file://, but postMessage serializes their opaque origin as null.
  const receiveOrigin = location.protocol === 'file:' ? 'null' : location.origin
  return {
    receiveOrigin,
    targetOrigin: receiveOrigin === 'null' ? '*' : receiveOrigin
  }
}
