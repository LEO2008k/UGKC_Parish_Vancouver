package ca.ugcc.vancouver.audio

import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.exoplayer.ExoPlayer
import ca.ugcc.vancouver.data.AudioPrayer
import ca.ugcc.vancouver.data.ParishApiClient
import ca.ugcc.vancouver.data.ParishLang
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class ParishAudioController(
    context: Context,
    private val api: ParishApiClient = ParishApiClient()
) {
    private val exoPlayer: ExoPlayer = ExoPlayer.Builder(context).build()

    private val _current = MutableStateFlow<AudioPrayer?>(null)
    val current: StateFlow<AudioPrayer?> = _current

    private val _isPlaying = MutableStateFlow(false)
    val isPlaying: StateFlow<Boolean> = _isPlaying

    fun play(prayer: AudioPrayer, lang: ParishLang) {
        _current.value = prayer
        val url = prayer.audioUrl.pick(lang)?.let { api.resolveUrl(it) } ?: return
        exoPlayer.setMediaItem(MediaItem.fromUri(url))
        exoPlayer.prepare()
        exoPlayer.play()
        _isPlaying.value = true
    }

    fun togglePlayPause() {
        if (exoPlayer.isPlaying) {
            exoPlayer.pause()
            _isPlaying.value = false
        } else {
            exoPlayer.play()
            _isPlaying.value = true
        }
    }

    fun release() {
        exoPlayer.release()
    }
}
