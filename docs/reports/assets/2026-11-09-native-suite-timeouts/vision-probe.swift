import AppKit
import Foundation
import Vision

let destination = URL(fileURLWithPath: "/private/tmp/dravion-native-suite-20261109/vision-fixture.jpg")
let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 64, pixelsHigh: 64,
    bitsPerSample: 8, samplesPerPixel: 3, hasAlpha: false, isPlanar: false,
    colorSpaceName: .deviceRGB, bytesPerRow: 192, bitsPerPixel: 24)!
memset(bitmap.bitmapData!, 255, 64 * 192)
let jpeg = bitmap.representation(using: .jpeg, properties: [:])!
try jpeg.write(to: destination)
print("fixture JPEG written: \(jpeg.count) bytes")
let request = VNRecognizeTextRequest()
request.recognitionLevel = .accurate
request.recognitionLanguages = ["zh-Hans", "en-US"]
do {
    try VNImageRequestHandler(url: destination).perform([request])
    print("Vision OCR completed: \(request.results?.count ?? 0) observations")
} catch {
    let value = error as NSError
    print("Vision OCR failed: \(String(reflecting: error)); domain=\(value.domain); code=\(value.code)")
    exit(1)
}
