package ca.ugcc.vancouver.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

enum class ParishLang { UK, EN }

@Serializable
data class BilingualText(val uk: String, val en: String) {
    fun pick(lang: ParishLang): String = if (lang == ParishLang.UK) uk else en
}

@Serializable
data class BilingualOptionalUrl(val uk: String? = null, val en: String? = null) {
    fun pick(lang: ParishLang): String? = if (lang == ParishLang.UK) (uk ?: en) else (en ?: uk)
}

@Serializable
data class AudioPrayer(
    val id: String,
    val category: String,
    @SerialName("duration_sec") val durationSec: Int,
    val title: BilingualText,
    val speaker: BilingualText,
    @SerialName("audio_url") val audioUrl: BilingualOptionalUrl,
    val text: BilingualText,
    @SerialName("updated_at") val updatedAt: String
)

@Serializable
data class DailyReading(
    val id: String,
    @SerialName("reading_date") val readingDate: String,
    val feast: BilingualText,
    @SerialName("fast_level") val fastLevel: String,
    @SerialName("epistle_ref") val epistleRef: BilingualText,
    @SerialName("gospel_ref") val gospelRef: BilingualText,
    val reflection: BilingualText,
    @SerialName("audio_reflection_url") val audioReflectionUrl: String? = null
)

@Serializable
data class ParishEvent(
    val id: String,
    val title: BilingualText,
    val description: BilingualText,
    @SerialName("start_time") val startTime: String,
    @SerialName("end_time") val endTime: String? = null,
    val category: String,
    @SerialName("liturgical_language") val liturgicalLanguage: String,
    val location: String,
    @SerialName("is_feast") val isFeast: Boolean
)

@Serializable
data class NewsPost(
    val id: String,
    val title: BilingualText,
    val body: BilingualText,
    val category: String,
    val pinned: Boolean,
    @SerialName("pdf_url") val pdfUrl: String? = null,
    @SerialName("author_name") val authorName: String,
    @SerialName("created_at") val createdAt: String
)

@Serializable
data class LivestreamArchiveItem(
    val id: String,
    val title: BilingualText,
    @SerialName("youtube_url") val youtubeUrl: String,
    @SerialName("youtube_embed_id") val youtubeEmbedId: String? = null,
    @SerialName("recorded_at") val recordedAt: String
)

@Serializable
data class UserPublic(
    val id: String,
    val username: String,
    val email: String,
    @SerialName("full_name") val fullName: String,
    val role: String
)

@Serializable
data class AuthTokenResponse(
    @SerialName("access_token") val accessToken: String,
    @SerialName("token_type") val tokenType: String,
    val user: UserPublic
)

@Serializable
data class LivestreamState(
    @SerialName("is_live") val isLive: Boolean,
    @SerialName("youtube_url") val youtubeUrl: String,
    @SerialName("youtube_embed_id") val youtubeEmbedId: String? = null,
    @SerialName("channel_url") val channelUrl: String,
    val title: BilingualText,
    @SerialName("updated_at") val updatedAt: String,
    val archive: List<LivestreamArchiveItem> = emptyList()
)
