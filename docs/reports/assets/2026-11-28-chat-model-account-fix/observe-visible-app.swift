import AppKit
import CoreGraphics
import Foundation

let destination = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
let session = CGSessionCopyCurrentDictionary() as? [String: Any] ?? [:]
guard session["CGSSessionScreenIsLocked"] as? Bool != true else {
    print("Mac is locked; waiting for the user to unlock before activation")
    exit(2)
}
guard let app = NSWorkspace.shared.runningApplications.first(where: { $0.bundleURL?.standardizedFileURL == destination }) else {
    print("No running instance at the requested path")
    exit(1)
}
app.unhide()
app.activate(options: [.activateAllWindows, .activateIgnoringOtherApps])
let deadline = Date().addingTimeInterval(20)
var windows: [[String: Any]] = []
repeat {
    RunLoop.current.run(until: Date().addingTimeInterval(0.2))
    let all = CGWindowListCopyWindowInfo([.optionAll], kCGNullWindowID) as? [[String: Any]] ?? []
    windows = all.filter { ($0[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value == app.processIdentifier }
        .map { ["bounds": $0[kCGWindowBounds as String] ?? [:], "layer": $0[kCGWindowLayer as String] ?? -1, "onscreen": $0[kCGWindowIsOnscreen as String] ?? false] }
} while windows.isEmpty && !app.isTerminated && Date() < deadline
let visible = windows.contains { ($0["onscreen"] as? Bool) == true && ($0["layer"] as? Int) == 0 }
let record: [String: Any] = ["appPath": destination.path, "pid": app.processIdentifier, "version": Bundle(url: destination)?.infoDictionary?["CFBundleShortVersionString"] ?? "", "active": app.isActive, "hidden": app.isHidden, "running": !app.isTerminated, "windows": windows, "passed": visible, "screenshotCaptured": false]
let data = try JSONSerialization.data(withJSONObject: record, options: [.prettyPrinted, .sortedKeys])
try data.write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
print(String(data: data, encoding: .utf8)!)
exit(visible ? 0 : 1)
