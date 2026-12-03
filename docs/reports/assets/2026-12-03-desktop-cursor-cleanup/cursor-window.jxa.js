ObjC.import('AppKit')
ObjC.import('CoreGraphics')

function run(args) {
  var bundleId = 'com.openai.sky.CUAService'
  var action = args[0] || 'inspect'
  if (action !== 'inspect' && action !== 'quit') throw new Error('Expected inspect or quit')
  var quit = false
  if (action === 'quit') {
    if (args.length !== 2 || !/^\d+$/.test(args[1])) throw new Error('Expected the verified helper PID')
    var app = $.NSRunningApplication.runningApplicationWithProcessIdentifier(Number(args[1]))
    if (!app || ObjC.unwrap(app.bundleIdentifier) !== bundleId) throw new Error('Cursor owner changed')
    quit = Boolean(app.terminate)
    if (!quit) throw new Error('macOS refused to quit the cursor helper')
    delay(1)
  }
  var raw = $.CGWindowListCopyWindowInfo(17, 0)
  var windows = ObjC.deepUnwrap(ObjC.castRefToObject(raw))
  if (!Array.isArray(windows)) throw new Error('Window inventory unavailable')
  var relevant = windows.filter(function (w) {
    return w.kCGWindowOwnerName === 'ChatGPT Computer Use' || w.kCGWindowOwnerName === 'Tavro'
  }).map(function (w) {
    return {name:w.kCGWindowName, owner:w.kCGWindowOwnerName, pid:w.kCGWindowOwnerPID,
      layer:w.kCGWindowLayer, bounds:w.kCGWindowBounds, windowId:w.kCGWindowNumber}
  })
  var helpers = ObjC.deepUnwrap($.NSRunningApplication.runningApplicationsWithBundleIdentifier(bundleId))
  return JSON.stringify({action:action, bundleId:bundleId, quitAccepted:quit,
    helperPids:helpers.map(function (app) { return Number(app.processIdentifier) }),
    cursorVisible:relevant.some(function (w) { return w.name === 'Software Cursor' }),
    windows:relevant}, null, 2)
}
