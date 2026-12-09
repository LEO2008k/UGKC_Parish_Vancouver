import SwiftUI

public enum ParishTab: String, CaseIterable, Identifiable {
    case today, pray, live, calendar, news
    public var id: String { rawValue }

    public func title(_ lang: ParishLanguage) -> String {
        switch self {
        case .today: return lang == .uk ? "Сьогодні" : "Today"
        case .pray: return lang == .uk ? "Молитва" : "Pray"
        case .live: return lang == .uk ? "Наживо" : "Live"
        case .calendar: return lang == .uk ? "Календар" : "Calendar"
        case .news: return lang == .uk ? "Новини" : "News"
        }
    }

    public var systemImage: String {
        switch self {
        case .today: return "sun.max.fill"
        case .pray: return "headphones"
        case .live: return "dot.radiowaves.left.and.right"
        case .calendar: return "calendar"
        case .news: return "newspaper.fill"
        }
    }
}

@MainActor
public final class ParishStore: ObservableObject {
    @Published public var language: ParishLanguage = .uk
    @Published public var prayers: [AudioPrayer] = []
    @Published public var todayReading: DailyReading?
    @Published public var events: [ParishEvent] = []
    @Published public var news: [NewsPost] = []
    @Published public var livestream: LivestreamState?
    @Published public var isLoading = false
    @Published public var currentUser: UserPublic?
    @Published public var authToken: String?
    @Published public var authError: String?

    public let api = ParishAPIClient()

    public init() {}

    public func signIn(login: String, password: String) async {
        authError = nil
        do {
            let res = try await api.login(login: login, password: password)
            authToken = res.accessToken
            currentUser = res.user
        } catch {
            authError = language == .uk ? "Невірний логін або пароль" : "Invalid login or password"
        }
    }

    public func signOut() {
        authToken = nil
        currentUser = nil
    }

    public func refreshAll() async {
        isLoading = true
        defer { isLoading = false }
        async let p = try? api.fetchAudioPrayers()
        async let r = try? api.fetchTodayReading()
        async let e = try? api.fetchEvents()
        async let n = try? api.fetchNews()
        async let l = try? api.fetchLivestream()

        prayers = (await p) ?? prayers
        todayReading = (await r) ?? todayReading
        events = (await e) ?? events
        news = (await n) ?? news
        livestream = (await l) ?? livestream
    }
}

public struct ContentView: View {
    @StateObject private var store = ParishStore()
    @StateObject private var player = AudioPlayerService()
    @State private var selectedTab: ParishTab? = .today
    @State private var loginText = ""
    @State private var passwordText = ""
    #if os(iOS)
    @Environment(\.horizontalSizeClass) private var sizeClass
    #endif

    public init() {}

    public var body: some View {
        Group {
            if store.currentUser == nil {
                loginScreen
            } else {
                ZStack(alignment: .bottom) {
                    Group {
                        #if os(macOS)
                        splitLayout
                        #else
                        if sizeClass == .regular {
                            splitLayout
                        } else {
                            tabLayout
                        }
                        #endif
                    }
                    if let active = player.currentPrayer {
                        miniPlayerBar(active)
                    }
                }
                .task { await store.refreshAll() }
            }
        }
        .tint(ParishColors.brandAccent)
    }

    private var loginScreen: some View {
        VStack(spacing: ParishSpacing.md) {
            Text("☦").font(.system(size: 48)).foregroundColor(ParishColors.brandAccent)
            Text(store.language == .uk ? "Собор Пресвятої Євхаристії · HEUCC" : "Holy Eucharist Cathedral · HEUCC")
                .font(.title2.bold())
                .foregroundColor(ParishColors.brandPrimary)
            TextField(store.language == .uk ? "Логін або Email" : "Username or Email", text: $loginText)
                .textFieldStyle(.roundedBorder)
                #if os(iOS)
                .textInputAutocapitalization(.never)
                #endif
            SecureField(store.language == .uk ? "Пароль" : "Password", text: $passwordText)
                .textFieldStyle(.roundedBorder)
            if let err = store.authError {
                Text(err).font(.caption).foregroundColor(ParishColors.semanticLive)
            }
            Button {
                Task { await store.signIn(login: loginText, password: passwordText) }
            } label: {
                Text(store.language == .uk ? "Увійти" : "Sign In")
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(ParishColors.brandPrimary)
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: ParishRadius.md))
            }
            .buttonStyle(.plain)

            Button(store.language == .uk ? "УКР / ENG" : "ENG / УКР") {
                store.language = store.language == .uk ? .en : .uk
            }
            .font(.caption.bold())
        }
        .padding(ParishSpacing.xl)
        .frame(maxWidth: 420)
        .background(ParishColors.surfaceCard)
        .clipShape(RoundedRectangle(cornerRadius: ParishRadius.lg))
        .padding()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(ParishColors.surfaceBackground)
    }

    private var splitLayout: some View {
        NavigationSplitView {
            List(ParishTab.allCases, selection: $selectedTab) { tab in
                Label(tab.title(store.language), systemImage: tab.systemImage)
                    .tag(tab)
            }
            .navigationTitle(store.language == .uk ? "Собор Євхаристії" : "Holy Eucharist")
            .toolbar { languageButton }
        } detail: {
            destinationView(for: selectedTab ?? .today)
        }
    }

    private var tabLayout: some View {
        TabView(selection: Binding(get: { selectedTab ?? .today }, set: { selectedTab = $0 })) {
            ForEach(ParishTab.allCases) { tab in
                NavigationStack {
                    destinationView(for: tab)
                        .toolbar { languageButton }
                }
                .tabItem { Label(tab.title(store.language), systemImage: tab.systemImage) }
                .tag(tab)
            }
        }
    }

    private var languageButton: some ToolbarContent {
        ToolbarItem(placement: .automatic) {
            Button(store.language == .uk ? "УКР" : "ENG") {
                store.language = store.language == .uk ? .en : .uk
            }
            .font(.caption.bold())
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(ParishColors.brandAccent)
            .foregroundColor(ParishColors.brandPrimary)
            .clipShape(Capsule())
        }
    }

    @ViewBuilder
    private func destinationView(for tab: ParishTab) -> some View {
        switch tab {
        case .today:
            ScrollView {
                VStack(alignment: .leading, spacing: ParishSpacing.md) {
                    if let live = store.livestream, live.isLive {
                        HStack {
                            Circle().fill(.white).frame(width: 10, height: 10)
                            Text(live.title.localized(store.language)).bold()
                            Spacer()
                            Text("LIVE").font(.caption.bold())
                        }
                        .padding()
                        .background(ParishColors.semanticLive)
                        .foregroundColor(.white)
                        .clipShape(RoundedRectangle(cornerRadius: ParishRadius.md))
                    }

                    VStack(alignment: .leading, spacing: 6) {
                        Text(store.language == .uk ? "Слава Ісусу Христу!" : "Glory to Jesus Christ!")
                            .font(.caption.bold())
                            .foregroundColor(ParishColors.brandAccentLight)
                        Text(store.language == .uk ? "Собор Пресвятої Євхаристії · Нью-Вестмінстер" : "Holy Eucharist Cathedral · New Westminster")
                            .font(.title2.bold())
                            .foregroundColor(.white)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding()
                    .background(ParishColors.brandPrimary)
                    .clipShape(RoundedRectangle(cornerRadius: ParishRadius.lg))

                    if let reading = store.todayReading {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(reading.feast.localized(store.language))
                                .font(.headline)
                                .foregroundColor(ParishColors.brandPrimary)
                            Text("\(store.language == .uk ? "Апостол" : "Epistle"): \(reading.epistleRef.localized(store.language))")
                                .font(.subheadline)
                            Text("\(store.language == .uk ? "Євангеліє" : "Gospel"): \(reading.gospelRef.localized(store.language))")
                                .font(.subheadline)
                            Text(reading.reflection.localized(store.language))
                                .font(.footnote)
                                .foregroundColor(ParishColors.textSecondary)
                        }
                        .padding()
                        .background(ParishColors.surfaceCard)
                        .clipShape(RoundedRectangle(cornerRadius: ParishRadius.md))
                    }
                }
                .padding()
            }
            .background(ParishColors.surfaceBackground)
            .navigationTitle(tab.title(store.language))

        case .pray:
            List(store.prayers) { prayer in
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(prayer.title.localized(store.language))
                            .font(.headline)
                            .foregroundColor(ParishColors.brandPrimary)
                        Text(prayer.speaker.localized(store.language))
                            .font(.caption)
                            .foregroundColor(ParishColors.textSecondary)
                    }
                    Spacer()
                    Button {
                        Task { await player.downloadOffline(prayer, language: store.language) }
                    } label: {
                        Image(systemName: player.offlinePrayerIDs.contains(prayer.id) ? "checkmark.circle.fill" : "arrow.down.circle")
                    }
                    .buttonStyle(.plain)

                    Button {
                        player.play(prayer, language: store.language)
                    } label: {
                        Image(systemName: "play.circle.fill")
                            .font(.title2)
                            .foregroundColor(ParishColors.brandPrimary)
                    }
                    .buttonStyle(.plain)
                }
            }
            .navigationTitle(tab.title(store.language))

        case .live:
            List {
                if let live = store.livestream {
                    Section(store.language == .uk ? "Трансляція" : "Livestream") {
                        Text(live.title.localized(store.language)).font(.headline)
                        if let url = URL(string: live.youtubeUrl) {
                            Link(store.language == .uk ? "Відкрити на YouTube" : "Watch on YouTube", destination: url)
                        }
                    }
                    Section(store.language == .uk ? "Архів" : "Archive") {
                        ForEach(live.archive) { item in
                            if let url = URL(string: item.youtubeUrl) {
                                Link(item.title.localized(store.language), destination: url)
                            }
                        }
                    }
                }
            }
            .navigationTitle(tab.title(store.language))

        case .calendar:
            List(store.events) { ev in
                VStack(alignment: .leading, spacing: 4) {
                    Text(ev.title.localized(store.language))
                        .font(.headline)
                        .foregroundColor(ev.isFeast ? ParishColors.brandAccent : ParishColors.brandPrimary)
                    Text("\(ev.startTime) · \(ev.liturgicalLanguage)")
                        .font(.caption)
                        .foregroundColor(ParishColors.textSecondary)
                    Text(ev.description.localized(store.language))
                        .font(.footnote)
                }
            }
            .navigationTitle(tab.title(store.language))

        case .news:
            List(store.news) { post in
                VStack(alignment: .leading, spacing: 6) {
                    Text(post.title.localized(store.language))
                        .font(.headline)
                        .foregroundColor(ParishColors.brandPrimary)
                    Text(post.body.localized(store.language))
                        .font(.subheadline)
                        .foregroundColor(ParishColors.textSecondary)
                }
            }
            .navigationTitle(tab.title(store.language))
        }
    }

    private func miniPlayerBar(_ prayer: AudioPrayer) -> some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(prayer.title.localized(store.language))
                    .font(.subheadline.bold())
                    .lineLimit(1)
                if let mins = player.sleepMinutesRemaining {
                    Text("🌙 \(mins)m").font(.caption2)
                }
            }
            Spacer()
            Menu("🌙") {
                Button("15 min") { player.setSleepTimer(minutes: 15) }
                Button("30 min") { player.setSleepTimer(minutes: 30) }
                Button("60 min") { player.setSleepTimer(minutes: 60) }
                Button("Off") { player.setSleepTimer(minutes: nil) }
            }
            Button {
                player.togglePlayPause()
            } label: {
                Image(systemName: player.isPlaying ? "pause.circle.fill" : "play.circle.fill")
                    .font(.title2)
                    .foregroundColor(ParishColors.brandAccent)
            }
        }
        .padding(.horizontal)
        .padding(.vertical, 10)
        .background(ParishColors.brandPrimary)
        .foregroundColor(.white)
        .clipShape(RoundedRectangle(cornerRadius: ParishRadius.md))
        .padding(.horizontal)
        .padding(.bottom, 58)
    }
}
