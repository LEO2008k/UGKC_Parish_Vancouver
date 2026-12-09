package ca.ugcc.vancouver.data

import ca.ugcc.vancouver.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

class ParishApiClient(private val baseUrl: String = BuildConfig.API_BASE_URL) {
    private val http = OkHttpClient()
    private val json = Json { ignoreUnknownKeys = true }

    fun resolveUrl(pathOrUrl: String): String =
        if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) pathOrUrl
        else "${baseUrl.trimEnd('/')}$pathOrUrl"

    private suspend inline fun <reified T> get(path: String): T = withContext(Dispatchers.IO) {
        val req = Request.Builder().url(resolveUrl(path)).build()
        http.newCall(req).execute().use { resp ->
            check(resp.isSuccessful) { "HTTP ${resp.code}" }
            val body = resp.body?.string().orEmpty()
            json.decodeFromString<T>(body)
        }
    }

    suspend fun login(login: String, password: String): AuthTokenResponse = withContext(Dispatchers.IO) {
        val payload = JSONObject().put("login", login).put("password", password).toString()
        val req = Request.Builder()
            .url(resolveUrl("/api/v1/auth/login"))
            .post(payload.toRequestBody("application/json; charset=utf-8".toMediaType()))
            .build()
        http.newCall(req).execute().use { resp ->
            check(resp.isSuccessful) { "Invalid login or password (HTTP ${resp.code})" }
            json.decodeFromString<AuthTokenResponse>(resp.body?.string().orEmpty())
        }
    }

    suspend fun fetchAudio(): List<AudioPrayer> = get("/api/v1/audio")
    suspend fun fetchTodayReading(): DailyReading = get("/api/v1/daily-readings/today")
    suspend fun fetchEvents(): List<ParishEvent> = get("/api/v1/events")
    suspend fun fetchNews(): List<NewsPost> = get("/api/v1/news")
    suspend fun fetchLivestream(): LivestreamState = get("/api/v1/livestream")
}
