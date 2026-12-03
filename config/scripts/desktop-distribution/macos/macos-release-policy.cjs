const MACOS_RELEASE_FLAGS = [
  'TAVRO_MAC_RELEASE',
  'TAVRO_MAC_HOURLY',
  'TAVRO_MAC_DAILY',
  'TAVRO_MAC_ADHOC'
]

function isMacReleaseBuild(env = process.env) {
  return MACOS_RELEASE_FLAGS.some((name) => env[name] === '1')
}

module.exports = { isMacReleaseBuild }
