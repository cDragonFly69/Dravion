import SwiftUI

/// Navigation hints share one delay and appearance instead of relying on the system help timer.
struct PreviousNavigationTooltip: ViewModifier {
    let title: String
    @Environment(\.isEnabled) private var enabled
    @State private var hovering = false
    @State private var visible = true
    private var motion = RelayInteractionMotion()
    static let delay: Duration = .milliseconds(350)

    func body(content: Content) -> some View {
        content
            .overlay(alignment: .trailing) {
                if visible {
                    PreviousNavigationTooltipLabel(title: title)
                        .alignmentGuide(.trailing) { _ in -12 }
                        .transition(.opacity)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
            .onHover { inside in
                hovering = inside && enabled && motion.windowActive
                if !hovering { visible = false }
            }
            .task(id: hovering) {
                guard hovering else { return }
                do { try await Task.sleep(for: Self.delay) }
                catch is CancellationError { return }
                catch { assertionFailure("Unexpected tooltip delay failure: \(error)"); return }
                guard !Task.isCancelled, hovering else { return }
                withAnimation(motion.feedback) { visible = true }
            }
            .simultaneousGesture(TapGesture().onEnded { dismiss() })
            .onChange(of: motion.windowActive) { _, active in if !active { dismiss() } }
            .onChange(of: enabled) { _, active in if !active { dismiss() } }
            .onReceive(NotificationCenter.default.publisher(for: NSMenu.didBeginTrackingNotification)) { _ in dismiss() }
            .onDisappear { dismiss() }
    }

    private func dismiss() {
        hovering = false
        visible = false
    }
}

struct PreviousNavigationTooltipLabel: View {
    let title: String

    var body: some View {
        Text(title)
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(.primary)
            .padding(.horizontal, 10).padding(.vertical, 7)
            .background(RelayStyle.surface, in: RoundedRectangle(cornerRadius: 7))
            .overlay(RoundedRectangle(cornerRadius: 7).strokeBorder(RelayStyle.border))
            .shadow(color: .black.opacity(0.14), radius: 6, y: 2)
            .fixedSize()
    }
}
import SwiftUI

/// Navigation hints share one delay and appearance instead of relying on the system help timer.
struct RelayNavigationTooltip: ViewModifier {
    let title: String
    @Environment(\.isEnabled) private var enabled
    @State private var hovering = false
    @State private var visible = true
    private var motion = RelayInteractionMotion()
    static let delay: Duration = .milliseconds(350)

    func body(content: Content) -> some View {
        content
            .modifier(RelayNavigationTooltipPlacement(title: title, visible: visible))
            .onHover { inside in
                hovering = inside && enabled && motion.windowActive
                if !hovering { visible = false }
            }
            .task(id: hovering) {
                guard hovering else { return }
                do { try await Task.sleep(for: Self.delay) }
                catch is CancellationError { return }
                catch { assertionFailure("Unexpected tooltip delay failure: \(error)"); return }
                guard !Task.isCancelled, hovering else { return }
                withAnimation(motion.feedback) { visible = true }
            }
            .simultaneousGesture(TapGesture().onEnded { dismiss() })
            .onChange(of: motion.windowActive) { _, active in if !active { dismiss() } }
            .onChange(of: enabled) { _, active in if !active { dismiss() } }
            .onReceive(NotificationCenter.default.publisher(for: NSMenu.didBeginTrackingNotification)) { _ in dismiss() }
            .onDisappear { dismiss() }
    }

    private func dismiss() {
        hovering = false
        visible = false
    }
}

/// A zero-width anchor keeps the label's leading edge outside the button, regardless of label width.
struct RelayNavigationTooltipPlacement: ViewModifier {
    let title: String
    let visible: Bool
    static let gap: CGFloat = 12

    func body(content: Content) -> some View {
        content.overlay(alignment: .trailing) {
            if visible {
                RelayNavigationTooltipLabel(title: title)
                    .frame(width: 0, alignment: .leading)
                    .offset(x: Self.gap)
                    .transition(.opacity)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
    }
}

struct RelayNavigationTooltipLabel: View {
    let title: String

    var body: some View {
        Text(title)
            .font(.system(size: 12, weight: .medium))
            .foregroundStyle(.primary)
            .padding(.horizontal, 10).padding(.vertical, 7)
            .background(RelayStyle.surface, in: RoundedRectangle(cornerRadius: 7))
            .overlay(RoundedRectangle(cornerRadius: 7).strokeBorder(RelayStyle.border))
            .shadow(color: .black.opacity(0.14), radius: 6, y: 2)
            .fixedSize()
    }
}
import SwiftUI

private struct RelayReducedEffectsPreviewKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Fixture-only opt-in; it can strengthen, but never disable, the user's accessibility settings.
    var relayReducedEffectsPreview: Bool {
        get { self[RelayReducedEffectsPreviewKey.self] }
        set { self[RelayReducedEffectsPreviewKey.self] = newValue }
    }
}

/// Every interaction effect observes the same accessibility and window lifecycle boundaries.
struct RelayInteractionMotion: DynamicProperty {
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    @Environment(\.accessibilityReduceTransparency) private var systemReduceTransparency
    @Environment(\.relayReducedEffectsPreview) private var reducedPreview
    @Environment(\.controlActiveState) private var controlState

    var reduceMotion: Bool { systemReduceMotion || reducedPreview }
    var reduceTransparency: Bool { systemReduceTransparency || reducedPreview }
    // Relay uses AppKit's NSHostingView, not a SwiftUI Scene; window control state is authoritative.
    var windowActive: Bool { controlState != .inactive }
    var animated: Bool { windowActive && !reduceMotion }
    var feedback: Animation? { animated ? .easeOut(duration: 0.18) : nil }
    var press: Animation? { animated ? .spring(response: 0.24, dampingFraction: 0.88) : nil }
}


import AppKit
import SwiftUI

enum RelayStyle {
    static let surface = Color(nsColor: .textBackgroundColor)
    static let border = Color.primary.opacity(0.09)
}

@main @MainActor struct Probe {
    static func main() throws {
        _ = NSApplication.shared
        NSApp.setActivationPolicy(.prohibited)
        let destination = URL(fileURLWithPath: CommandLine.arguments[1])
        for old in [true, false] {
            for dark in [false, true] {
                let appearance = NSAppearance(named: dark ? .darkAqua : .aqua)!
                NSApp.appearance = appearance
                let content = HStack(spacing: 0) {
                    VStack(spacing: 12) {
                        ForEach([("person.crop.circle", "员工"), ("shippingbox", "应用"), ("desktopcomputer", "本机工作空间")], id: \.0) { icon, title in
                            if old {
                                Image(systemName: icon).font(.system(size: 19)).frame(width: 36, height: 36)
                                    .modifier(PreviousNavigationTooltip(title: title))
                            } else {
                                Image(systemName: icon).font(.system(size: 19)).frame(width: 36, height: 36)
                                    .modifier(RelayNavigationTooltip(title: title))
                            }
                        }
                    }.frame(width: 52).frame(maxHeight: .infinity)
                        .background(Color.primary.opacity(0.035)).zIndex(1)
                    Divider().opacity(0.6)
                    Color(nsColor: .textBackgroundColor)
                }.background(Color(nsColor: .textBackgroundColor))
                    .environment(\.colorScheme, dark ? .dark : .light)
                    .environment(\.controlActiveState, .key)
                let host = NSHostingView(rootView: content)
                let size = NSSize(width: 260, height: 180)
                let window = NSWindow(contentRect: .init(origin: .zero, size: size), styleMask: [], backing: .buffered, defer: false)
                window.isReleasedWhenClosed = false
                window.appearance = appearance
                window.contentView = host
                host.layoutSubtreeIfNeeded()
                RunLoop.main.run(until: Date().addingTimeInterval(0.2))
                let bitmap = host.bitmapImageRepForCachingDisplay(in: host.bounds)!
                host.cacheDisplay(in: host.bounds, to: bitmap)
                let file = destination.appendingPathComponent("\(old ? "before" : "after")-\(dark ? "dark" : "light").png")
                try bitmap.representation(using: .png, properties: [:])!.write(to: file)
                window.close()
                print(file.path)
            }
        }
    }
}
