import AVFoundation
import Foundation
import MediaPlayer

@MainActor
public final class AudioPlayerService: ObservableObject {
    @Published public var currentPrayer: AudioPrayer?
    @Published public var isPlaying: Bool = false
    @Published public var sleepMinutesRemaining: Int?
    @Published public var offlinePrayerIDs: Set<String> = []

    private var player: AVPlayer?
    private var sleepTimerTask: Task<Void, Never>?
    private let apiClient: ParishAPIClient

    public init(apiClient: ParishAPIClient = ParishAPIClient()) {
        self.apiClient = apiClient
        configureAudioSession()
        configureRemoteCommands()
        scanOfflineFiles()
    }

    private func configureAudioSession() {
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
    }

    private func configureRemoteCommands() {
        let center = MPRemoteCommandCenter.shared()
        center.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.resume() }
            return .success
        }
        center.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in self?.pause() }
            return .success
        }
    }

    private var offlineDirectory: URL {
        let base = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        let dir = base.appendingPathComponent("UGCCOfflineAudio", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    private func localURL(for prayerID: String) -> URL {
        offlineDirectory.appendingPathComponent("\(prayerID).audio")
    }

    private func scanOfflineFiles() {
        let files = (try? FileManager.default.contentsOfDirectory(atPath: offlineDirectory.path)) ?? []
        offlinePrayerIDs = Set(files.map { ($0 as NSString).deletingPathExtension })
    }

    public func play(_ prayer: AudioPrayer, language: ParishLanguage) {
        currentPrayer = prayer
        let local = localURL(for: prayer.id)
        let playbackURL: URL?
        if FileManager.default.fileExists(atPath: local.path) {
            playbackURL = local
        } else if let raw = prayer.audioUrl.localized(language) {
            playbackURL = apiClient.resolveURL(raw)
        } else {
            playbackURL = nil
        }

        guard let url = playbackURL else { return }
        player = AVPlayer(url: url)
        player?.play()
        isPlaying = true
        updateNowPlayingInfo(prayer: prayer, language: language)
    }

    public func togglePlayPause() {
        if isPlaying { pause() } else { resume() }
    }

    public func pause() {
        player?.pause()
        isPlaying = false
    }

    public func resume() {
        player?.play()
        isPlaying = true
    }

    public func setSleepTimer(minutes: Int?) {
        sleepTimerTask?.cancel()
        sleepMinutesRemaining = minutes
        guard let minutes, minutes > 0 else { return }
        sleepTimerTask = Task {
            for remaining in stride(from: minutes, through: 1, by: -1) {
                self.sleepMinutesRemaining = remaining
                try? await Task.sleep(nanoseconds: 60_000_000_000)
                if Task.isCancelled { return }
            }
            self.pause()
            self.sleepMinutesRemaining = nil
        }
    }

    public func downloadOffline(_ prayer: AudioPrayer, language: ParishLanguage) async {
        guard let raw = prayer.audioUrl.localized(language),
              let remoteURL = apiClient.resolveURL(raw) else { return }
        do {
            let (data, _) = try await URLSession.shared.data(from: remoteURL)
            try data.write(to: localURL(for: prayer.id), options: .atomic)
            offlinePrayerIDs.insert(prayer.id)
        } catch {
            // Keep streaming fallback
        }
    }

    private func updateNowPlayingInfo(prayer: AudioPrayer, language: ParishLanguage) {
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: prayer.title.localized(language),
            MPMediaItemPropertyArtist: prayer.speaker.localized(language),
            MPMediaItemPropertyAlbumTitle: "Holy Protection UGCC Vancouver",
            MPMediaItemPropertyPlaybackDuration: Double(prayer.durationSec),
        ]
    }
}
