import Foundation

public enum ParishLanguage: String, CaseIterable, Codable {
    case uk
    case en
}

public struct BilingualText: Codable, Hashable {
    public let uk: String
    public let en: String

    public func localized(_ lang: ParishLanguage) -> String {
        lang == .uk ? uk : en
    }
}

public struct BilingualOptionalURL: Codable, Hashable {
    public let uk: String?
    public let en: String?

    public func localized(_ lang: ParishLanguage) -> String? {
        lang == .uk ? (uk ?? en) : (en ?? uk)
    }
}

public struct AudioPrayer: Codable, Identifiable, Hashable {
    public let id: String
    public let category: String
    public let durationSec: Int
    public let title: BilingualText
    public let speaker: BilingualText
    public let audioUrl: BilingualOptionalURL
    public let text: BilingualText
    public let updatedAt: String

    enum CodingKeys: String, CodingKey {
        case id, category, title, speaker, text
        case durationSec = "duration_sec"
        case audioUrl = "audio_url"
        case updatedAt = "updated_at"
    }
}

public struct DailyReading: Codable, Identifiable, Hashable {
    public let id: String
    public let readingDate: String
    public let feast: BilingualText
    public let fastLevel: String
    public let epistleRef: BilingualText
    public let gospelRef: BilingualText
    public let reflection: BilingualText
    public let audioReflectionUrl: String?

    enum CodingKeys: String, CodingKey {
        case id, feast, reflection
        case readingDate = "reading_date"
        case fastLevel = "fast_level"
        case epistleRef = "epistle_ref"
        case gospelRef = "gospel_ref"
        case audioReflectionUrl = "audio_reflection_url"
    }
}

public struct ParishEvent: Codable, Identifiable, Hashable {
    public let id: String
    public let title: BilingualText
    public let description: BilingualText
    public let startTime: String
    public let endTime: String?
    public let category: String
    public let liturgicalLanguage: String
    public let location: String
    public let isFeast: Bool

    enum CodingKeys: String, CodingKey {
        case id, title, description, category, location
        case startTime = "start_time"
        case endTime = "end_time"
        case liturgicalLanguage = "liturgical_language"
        case isFeast = "is_feast"
    }
}

public struct NewsPost: Codable, Identifiable, Hashable {
    public let id: String
    public let title: BilingualText
    public let body: BilingualText
    public let category: String
    public let pinned: Bool
    public let pdfUrl: String?
    public let authorName: String
    public let createdAt: String

    enum CodingKeys: String, CodingKey {
        case id, title, body, category, pinned
        case pdfUrl = "pdf_url"
        case authorName = "author_name"
        case createdAt = "created_at"
    }
}

public struct LivestreamArchiveItem: Codable, Identifiable, Hashable {
    public let id: String
    public let title: BilingualText
    public let youtubeUrl: String
    public let youtubeEmbedId: String?
    public let recordedAt: String

    enum CodingKeys: String, CodingKey {
        case id, title
        case youtubeUrl = "youtube_url"
        case youtubeEmbedId = "youtube_embed_id"
        case recordedAt = "recorded_at"
    }
}

public struct UserPublic: Codable, Identifiable, Hashable {
    public let id: String
    public let username: String
    public let email: String
    public let fullName: String
    public let role: String

    enum CodingKeys: String, CodingKey {
        case id, username, email, role
        case fullName = "full_name"
    }
}

public struct AuthTokenResponse: Codable, Hashable {
    public let accessToken: String
    public let tokenType: String
    public let user: UserPublic

    enum CodingKeys: String, CodingKey {
        case user
        case accessToken = "access_token"
        case tokenType = "token_type"
    }
}

public struct LivestreamState: Codable, Hashable {
    public let isLive: Bool
    public let youtubeUrl: String
    public let youtubeEmbedId: String?
    public let channelUrl: String
    public let title: BilingualText
    public let updatedAt: String
    public let archive: [LivestreamArchiveItem]

    enum CodingKeys: String, CodingKey {
        case title, archive
        case isLive = "is_live"
        case youtubeUrl = "youtube_url"
        case youtubeEmbedId = "youtube_embed_id"
        case channelUrl = "channel_url"
        case updatedAt = "updated_at"
    }
}
