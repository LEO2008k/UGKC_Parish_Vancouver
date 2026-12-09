import Foundation

public final class ParishAPIClient {
    public static let defaultBaseURL = URL(string: "http://192.168.4.10")!
    public let baseURL: URL
    private let session: URLSession

    public init(baseURL: URL = ParishAPIClient.defaultBaseURL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    public func resolveURL(_ pathOrURL: String) -> URL? {
        if pathOrURL.hasPrefix("http://") || pathOrURL.hasPrefix("https://") {
            return URL(string: pathOrURL)
        }
        return URL(string: pathOrURL, relativeTo: baseURL)?.absoluteURL
    }

    private func get<T: Decodable>(_ path: String) async throws -> T {
        guard let url = resolveURL(path) else { throw URLError(.badURL) }
        let (data, response) = try await session.data(from: url)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(T.self, from: data)
    }

    public func fetchAudioPrayers() async throws -> [AudioPrayer] {
        try await get("/api/v1/audio")
    }

    public func fetchTodayReading() async throws -> DailyReading {
        try await get("/api/v1/daily-readings/today")
    }

    public func fetchEvents() async throws -> [ParishEvent] {
        try await get("/api/v1/events")
    }

    public func fetchNews() async throws -> [NewsPost] {
        try await get("/api/v1/news")
    }

    public func fetchLivestream() async throws -> LivestreamState {
        try await get("/api/v1/livestream")
    }

    public func login(login: String, password: String) async throws -> AuthTokenResponse {
        guard let url = resolveURL("/api/v1/auth/login") else { throw URLError(.badURL) }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["login": login, "password": password])
        let (data, response) = try await session.data(for: req)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.userAuthenticationRequired)
        }
        return try JSONDecoder().decode(AuthTokenResponse.self, from: data)
    }
}
