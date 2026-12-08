import SwiftUI

@main
struct AuroraApp: App {
    @StateObject private var store = LinkStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .preferredColorScheme(.dark)
        }
    }
}

/// Persists the Aurora frontend URL and a reload counter.
final class LinkStore: ObservableObject {
    @Published var urlString: String {
        didSet { UserDefaults.standard.set(urlString, forKey: "aurora.url") }
    }
    @Published var reloadToken: Int = 0

    init() {
        urlString = UserDefaults.standard.string(forKey: "aurora.url") ?? "http://127.0.0.1:4173/"
    }

    var url: URL? {
        var candidate = urlString.trimmingCharacters(in: .whitespacesAndNewlines)
        if !candidate.contains("://") { candidate = "http://" + candidate }
        return URL(string: candidate)
    }

    func reload() { reloadToken &+= 1 }
}
