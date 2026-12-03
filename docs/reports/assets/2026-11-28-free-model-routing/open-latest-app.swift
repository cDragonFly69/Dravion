import AppKit
import CoreGraphics
import Foundation

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

guard CommandLine.arguments.count == 4 else {
    fail("Usage: open-latest-app.swift <app-path> <expected-old-pid> <result-path>")
}
let destination = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
guard let oldPid = Int32(CommandLine.arguments[2]),
      let bundle = Bundle(url: destination),
      bundle.infoDictionary?["CFBundleShortVersionString"] as? String == "1.4.214-local.20261128.free-model-routing" else {
    fail("Latest app identity or old pid does not match this delivery")
}
if let previous = NSRunningApplication(processIdentifier: oldPid) {
    guard previous.bundleIdentifier == bundle.bundleIdentifier else {
        fail("Refusing to quit an unrelated application")
    }
    guard previous.terminate() else { fail("The old app refused a normal quit; no force was used") }
    let deadline = Date().addingTimeInterval(20)
    while !previous.isTerminated && Date() < deadline {
        RunLoop.current.run(until: Date().addingTimeInterval(0.1))
    }
    guard previous.isTerminated else { fail("The old app has not finished quitting; no new writer was started") }
}
let config = NSWorkspace.OpenConfiguration()
config.activates = true
config.environment = ["ORCA_BACKGROUND_LAUNCH": "0"]
var opened: NSRunningApplication?
var launchError: Error?
var completed = false
NSWorkspace.shared.openApplication(at: destination, configuration: config) { app, error in
    opened = app
    launchError = error
    completed = true
}
let deadline = Date().addingTimeInterval(25)
while !completed && Date() < deadline {
    RunLoop.current.run(until: Date().addingTimeInterval(0.1))
}
guard let current = opened else { fail("Opening app failed: \(String(describing: launchError))") }
guard current.bundleURL?.standardizedFileURL == destination else { fail("macOS opened a different app path") }
func visibleWindows() -> [[String: Any]] {
    let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    return windows.filter {
        ($0[kCGWindowOwnerPID as String] as? Int32) == current.processIdentifier &&
        ($0[kCGWindowLayer as String] as? Int) == 0
    }.compactMap {
        guard let bounds = $0[kCGWindowBounds as String] as? [String: Any],
              let width = bounds["Width"] as? Double,
              let height = bounds["Height"] as? Double,
              width > 300, height > 200 else { return nil }
        return ["width": width, "height": height]
    }
}
var windows = visibleWindows()
while windows.isEmpty && !current.isTerminated && Date() < deadline {
    RunLoop.current.run(until: Date().addingTimeInterval(0.1))
    windows = visibleWindows()
}
let session = CGSessionCopyCurrentDictionary() as? [String: Any] ?? [:]
let record: [String: Any] = [
    "screenLocked": session["CGSSessionScreenIsLocked"] as? Bool ?? false,
    "appPath": destination.path,
    "version": bundle.infoDictionary?["CFBundleShortVersionString"] as? String ?? "",
    "pid": current.processIdentifier,
    "replacedPid": oldPid,
    "running": !current.isTerminated,
    "hidden": current.isHidden,
    "active": current.isActive,
    "visibleWindows": windows,
    "passed": !current.isTerminated && !current.isHidden && !windows.isEmpty,
    "screenshotCaptured": false
]
let data = try JSONSerialization.data(withJSONObject: record, options: [.prettyPrinted, .sortedKeys])
try data.write(to: URL(fileURLWithPath: CommandLine.arguments[3]))
print(String(data: data, encoding: .utf8)!)
guard record["passed"] as? Bool == true else { fail("App launched, but no visible window was observed") }
