import AppKit
import CoreGraphics
import Foundation

let applicationPath = "/Applications/Tavro.app"
let applications = NSRunningApplication.runningApplications(withBundleIdentifier: "com.stablyai.orca")
    .filter { $0.bundleURL?.path == applicationPath }
let rows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
let observations: [[String: Any]] = applications.map { application in
    let windows = rows.filter { ($0[kCGWindowOwnerPID as String] as? Int32) == application.processIdentifier }
        .filter { ($0[kCGWindowLayer as String] as? Int) == 0 }
        .map { row in
            ["bounds": row[kCGWindowBounds as String] ?? [:],
             "onScreen": row[kCGWindowIsOnscreen as String] ?? false] as [String: Any]
        }
    return ["pid": application.processIdentifier, "bundle": applicationPath,
            "hidden": application.isHidden, "active": application.isActive,
            "onScreenWindows": windows]
}
let bytes = try JSONSerialization.data(withJSONObject: observations, options: [.prettyPrinted, .sortedKeys])
print(String(decoding: bytes, as: UTF8.self))
