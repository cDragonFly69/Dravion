@testable import TavroComputerUseMacOSCore
import XCTest

final class TrustedTavroApplicationTests: XCTestCase {
    func testTavroProductionAndDevelopmentBundlesCanUseTheComputerUseSidecar() {
        XCTAssertTrue(TrustedTavroApplication.isTrusted(bundleId: "com.stablyai.tavro"))
        XCTAssertTrue(TrustedTavroApplication.isTrusted(bundleId: "com.stablyai.tavro.dev"))
        XCTAssertTrue(TrustedTavroApplication.isTrusted(bundleId: "com.stablyai.tavro.dev.worktree"))
    }

    func testLegacyTavroBundlesRemainTrusted() {
        XCTAssertTrue(TrustedTavroApplication.isTrusted(bundleId: "com.stablyai.orca"))
        XCTAssertTrue(TrustedTavroApplication.isTrusted(bundleId: "com.stablyai.orca.dev"))
    }

    func testUnrelatedApplicationsRemainUntrusted() {
        XCTAssertFalse(TrustedTavroApplication.isTrusted(bundleId: "com.example.other-app"))
    }
}
