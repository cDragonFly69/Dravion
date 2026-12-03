import AppKit
import CoreGraphics
import Foundation

let bundle = URL(fileURLWithPath: "/Applications/Tavro.app", isDirectory: true)
let executable = bundle.appendingPathComponent("Contents/MacOS/Tavro").path
let instances = NSWorkspace.shared.runningApplications.filter {
    $0.bundleURL?.standardizedFileURL.path == bundle.path &&
    $0.executableURL?.standardizedFileURL.path == executable
}
let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
let quit = CommandLine.arguments.dropFirst().first == "quit"
let rows: [[String: Any]] = instances.map { app in
    let pid = app.processIdentifier
    let visible = windows.filter { window in
        guard window[kCGWindowOwnerPID as String] as? Int32 == pid,
              window[kCGWindowLayer as String] as? Int == 0,
              let bounds = window[kCGWindowBounds as String] as? [String: Double] else { return false }
        return (bounds["Width"] ?? 0) > 100 && (bounds["Height"] ?? 0) > 100
    }
    var row: [String: Any] = ["pid": pid, "executable": executable, "visibleWindows": visible.count]
    if quit { row["normalQuitRequested"] = app.terminate() }
    return row
}
let output = try JSONSerialization.data(withJSONObject: rows)
FileHandle.standardOutput.write(output)
