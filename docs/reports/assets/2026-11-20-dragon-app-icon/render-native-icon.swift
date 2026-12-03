import AppKit

guard CommandLine.arguments.count == 3,
      let icon = CommandLine.arguments[1].hasSuffix(".app")
        ? NSWorkspace.shared.icon(forFile: CommandLine.arguments[1])
        : NSImage(contentsOfFile: CommandLine.arguments[1]),
      let bitmap = NSBitmapImageRep(
        bitmapDataPlanes: nil, pixelsWide: 960, pixelsHigh: 560,
        bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true,
        isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0
      ), let context = NSGraphicsContext(bitmapImageRep: bitmap) else {
    fatalError("Usage: swift render-native-icon.swift input.icns output.png")
}
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = context
for (row, background) in [NSColor(white: 0.96, alpha: 1), NSColor(white: 0.13, alpha: 1)].enumerated() {
    let bottom = CGFloat((1 - row) * 280)
    background.setFill()
    NSRect(x: 0, y: bottom, width: 960, height: 280).fill()
    var left: CGFloat = 28
    for size in [16, 32, 64, 128, 256] {
        let dimension = CGFloat(size)
        icon.draw(in: NSRect(x: left, y: bottom + 24 + (256 - dimension) / 2,
                            width: dimension, height: dimension),
                  from: .zero, operation: .sourceOver, fraction: 1)
        ("\(size)px" as NSString).draw(at: NSPoint(x: left, y: bottom + 5), withAttributes: [
            .font: NSFont.systemFont(ofSize: 11),
            .foregroundColor: row == 0 ? NSColor.darkGray : NSColor.lightGray
        ])
        left += dimension + 48
    }
}
NSGraphicsContext.restoreGraphicsState()
guard let png = bitmap.representation(using: .png, properties: [:]) else {
    fatalError("PNG encoding failed")
}
try png.write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
print("AppKit rendered five sizes on both backgrounds.")
