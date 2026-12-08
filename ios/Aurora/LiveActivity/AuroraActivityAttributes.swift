import ActivityKit
import Foundation
import SwiftUI

/// Live Activity shown in the Dynamic Island and on the Lock Screen.
/// Requires iOS 16.1+, an iPhone with the Dynamic Island (or any device for
/// the Lock Screen presentation), and `NSSupportsLiveActivities` in Info.plist.
struct AuroraActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var themeName: String
        var accentHex: String
        var status: String
        var progress: Double
        var updatedAt: Date
    }

    var title: String
}

enum AuroraActivityController {
    static var isSupported: Bool {
        if #available(iOS 16.1, *) {
            return ActivityAuthorizationInfo().areActivitiesEnabled
        }
        return false
    }

    @available(iOS 16.1, *)
    static func start(theme: String, accent: String, status: String = "Theme ready") {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        let attributes = AuroraActivityAttributes(title: "Aurora Studio")
        let state = AuroraActivityAttributes.ContentState(
            themeName: theme,
            accentHex: accent,
            status: status,
            progress: 0.35,
            updatedAt: .now
        )
        let content = ActivityContent(state: state, staleDate: Date().addingTimeInterval(60 * 30))
        _ = try? Activity.request(attributes: attributes, content: content, pushType: nil)
    }

    @available(iOS 16.1, *)
    static func update(progress: Double, status: String) {
        Task {
            for activity in Activity<AuroraActivityAttributes>.activities {
                var state = activity.content.state
                state.progress = progress
                state.status = status
                state.updatedAt = .now
                await activity.update(ActivityContent(state: state, staleDate: Date().addingTimeInterval(60 * 30)))
            }
        }
    }

    @available(iOS 16.1, *)
    static func stop() {
        Task {
            for activity in Activity<AuroraActivityAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
        }
    }
}

extension Color {
    init(hex: String) {
        let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: cleaned).scanHexInt64(&value)
        let r, g, b, a: Double
        switch cleaned.count {
        case 8:
            r = Double((value >> 24) & 0xFF) / 255
            g = Double((value >> 16) & 0xFF) / 255
            b = Double((value >> 8) & 0xFF) / 255
            a = Double(value & 0xFF) / 255
        default:
            r = Double((value >> 16) & 0xFF) / 255
            g = Double((value >> 8) & 0xFF) / 255
            b = Double(value & 0xFF) / 255
            a = 1
        }
        self.init(.sRGB, red: r, green: g, blue: b, opacity: a)
    }
}
