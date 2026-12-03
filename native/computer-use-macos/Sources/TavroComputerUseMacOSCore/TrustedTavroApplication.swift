/// Bundle ids of the apps whose computer-use sidecar may drive this helper.
public enum TrustedTavroApplication {
    public static func isTrusted(bundleId: String) -> Bool {
        // Keep current and legacy development bundles trusted while profile identity changes.
        bundleId == "com.stablyai.tavro" ||
            bundleId == "com.stablyai.tavro.dev" ||
            bundleId.hasPrefix("com.stablyai.tavro.dev.") ||
            bundleId == "com.stablyai.orca" ||
            bundleId == "com.stablyai.orca.dev" ||
            bundleId.hasPrefix("com.stablyai.orca.dev.") ||
            bundleId == "com.github.Electron"
    }
}
