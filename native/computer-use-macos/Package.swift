// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "TavroComputerUseMacOS",
    platforms: [
        // Keep equal to MACOS_DEPLOYMENT_TARGET, the helper's LSMinimumSystemVersion (#20418).
        .macOS("13.4")
    ],
    products: [
        .library(
            name: "TavroComputerUseMacOSCore",
            targets: ["TavroComputerUseMacOSCore"]
        ),
        .executable(
            name: "tavro-computer-use-macos",
            targets: ["TavroComputerUseMacOS"]
        )
    ],
    targets: [
        .target(
            name: "TavroComputerUseMacOSCore",
            path: "Sources/TavroComputerUseMacOSCore"
        ),
        .executableTarget(
            name: "TavroComputerUseMacOS",
            dependencies: ["TavroComputerUseMacOSCore"],
            path: "Sources/TavroComputerUseMacOS"
        ),
        .testTarget(
            name: "TavroComputerUseMacOSTests",
            dependencies: ["TavroComputerUseMacOSCore"],
            path: "Tests/TavroComputerUseMacOSTests"
        )
    ]
)
