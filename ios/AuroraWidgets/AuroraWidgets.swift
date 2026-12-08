import WidgetKit
import SwiftUI
import ActivityKit

// MARK: - Shared storage

enum AuroraStore {
    static let appGroup = "group.com.aurora.client"
    static var defaults: UserDefaults { UserDefaults(suiteName: appGroup) ?? .standard }

    static var themeName: String { defaults.string(forKey: "themeName") ?? "Aurora Neon" }
    static var accentHex: String { defaults.string(forKey: "accentHex") ?? "#6EE7FF" }
    static var city: String { defaults.string(forKey: "city") ?? "London" }
    static var accent: Color { Color(hex: accentHex) }
}

// MARK: - Timeline

struct AuroraEntry: TimelineEntry {
    let date: Date
    let themeName: String
    let accent: Color
    let weather: WeatherSnapshot?
}

struct WeatherSnapshot {
    var temp: Int
    var text: String
    var high: Int
    var low: Int
    var city: String
}

struct AuroraProvider: TimelineProvider {
    func placeholder(in context: Context) -> AuroraEntry {
        AuroraEntry(date: .now, themeName: "Aurora Neon", accent: Color(hex: "#6EE7FF"),
                    weather: WeatherSnapshot(temp: 18, text: "Clear", high: 21, low: 12, city: "London"))
    }

    func getSnapshot(in context: Context, completion: @escaping (AuroraEntry) -> Void) {
        completion(AuroraEntry(date: .now, themeName: AuroraStore.themeName, accent: AuroraStore.accent,
                               weather: context.isPreview ? WeatherSnapshot(temp: 18, text: "Clear", high: 21, low: 12, city: "London") : nil))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<AuroraEntry>) -> Void) {
        let entry = AuroraEntry(date: .now, themeName: AuroraStore.themeName, accent: AuroraStore.accent, weather: nil)
        let next = Calendar.current.date(byAdding: .minute, value: 30, to: .now) ?? .now.addingTimeInterval(1800)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

// MARK: - Views

struct AuroraWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: AuroraEntry

    var body: some View {
        ZStack {
            ContainerRelativeShape()
                .fill(LinearGradient(colors: [entry.accent.opacity(0.45), Color.black.opacity(0.9)],
                                     startPoint: .topLeading, endPoint: .bottomTrailing))
            VStack(alignment: .leading, spacing: 6) {
                Text(entry.themeName.uppercased())
                    .font(.system(size: 10, weight: .semibold, design: .rounded))
                    .foregroundStyle(.white.opacity(0.7))
                Text(Date(), style: .time)
                    .font(.system(size: family == .systemSmall ? 32 : 40, weight: .bold, design: .rounded))
                    .foregroundStyle(.white)
                    .minimumScaleFactor(0.6)
                Text(entry.date, style: .date)
                    .font(.system(size: 11, weight: .medium, design: .rounded))
                    .foregroundStyle(entry.accent)
                if let weather = entry.weather {
                    Text("\(weather.temp)° \(weather.text)")
                        .font(.system(size: 12, weight: .semibold, design: .rounded))
                        .foregroundStyle(.white.opacity(0.85))
                }
                Spacer(minLength: 0)
            }
            .padding(14)
        }
        .widgetURL(URL(string: "aurora://studio"))
    }
}

// MARK: - Widgets

struct AuroraThemeWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AuroraThemeWidget", provider: AuroraProvider()) { entry in
            AuroraWidgetView(entry: entry)
                .auroraWidgetBackground()
        }
        .configurationDisplayName("Aurora Theme")
        .description("Your Studio theme, accent colour and live clock.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct AuroraLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: AuroraActivityAttributes.self) { context in
            HStack(spacing: 12) {
                RoundedRectangle(cornerRadius: 10)
                    .fill(Color(hex: context.state.accentHex))
                    .frame(width: 34, height: 34)
                    .overlay(Text("A").font(.system(size: 16, weight: .bold, design: .rounded)).foregroundStyle(.black))
                VStack(alignment: .leading, spacing: 3) {
                    Text(context.state.themeName).font(.system(size: 14, weight: .semibold, design: .rounded))
                    Text(context.state.status).font(.system(size: 11)).foregroundStyle(.secondary)
                }
                Spacer()
                ProgressView(value: context.state.progress)
                    .tint(Color(hex: context.state.accentHex))
                    .frame(width: 60)
            }
            .padding(14)
            .activityBackgroundTint(Color.black.opacity(0.85))
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    RoundedRectangle(cornerRadius: 8)
                        .fill(Color(hex: context.state.accentHex))
                        .frame(width: 26, height: 26)
                        .overlay(Text("A").font(.system(size: 12, weight: .bold)).foregroundStyle(.black))
                }
                DynamicIslandExpandedRegion(.center) {
                    VStack(alignment: .leading, spacing: 1) {
                        Text(context.state.themeName).font(.system(size: 13, weight: .semibold, design: .rounded))
                        Text(context.state.status).font(.system(size: 10)).foregroundStyle(.secondary)
                    }
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text("\(Int(context.state.progress * 100))%")
                        .font(.system(size: 13, weight: .bold, design: .rounded))
                        .foregroundStyle(Color(hex: context.state.accentHex))
                }
                DynamicIslandExpandedRegion(.bottom) {
                    ProgressView(value: context.state.progress)
                        .tint(Color(hex: context.state.accentHex))
                }
            } compactLeading: {
                Circle().fill(Color(hex: context.state.accentHex)).frame(width: 12, height: 12)
            } compactTrailing: {
                Text("\(Int(context.state.progress * 100))%")
                    .font(.system(size: 11, weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(hex: context.state.accentHex))
            } minimal: {
                Circle().fill(Color(hex: context.state.accentHex)).frame(width: 14, height: 14)
            }
            .keylineTint(Color(hex: context.state.accentHex))
        }
    }
}

extension View {
    /// iOS 17 renamed the widget background modifier. Keep the 16.2 target honest.
    @ViewBuilder
    func auroraWidgetBackground() -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(for: .widget) { Color.black }
        } else {
            self.background(Color.black)
        }
    }
}

@main
struct AuroraWidgetBundle: WidgetBundle {
    var body: some Widget {
        AuroraThemeWidget()
        if #available(iOS 16.1, *) {
            AuroraLiveActivityWidget()
        }
    }
}
