import { buildSwiftCliHelper } from './swift-cli-helper-macos.mjs'

buildSwiftCliHelper({
  nativeDir: 'doubao-macos',
  executable: 'dravion-doubao-bridge',
  minimumMacOS: '13.0',
  argv: process.argv.slice(2)
})
