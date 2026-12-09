package ca.ugcc.vancouver

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import ca.ugcc.vancouver.audio.ParishAudioController
import ca.ugcc.vancouver.data.*
import ca.ugcc.vancouver.theme.ParishColors
import ca.ugcc.vancouver.theme.ParishRadius
import ca.ugcc.vancouver.theme.ParishSpacing
import ca.ugcc.vancouver.theme.UGCCParishTheme

private enum class NavTab(val uk: String, val en: String, val icon: ImageVector) {
    TODAY("Сьогодні", "Today", Icons.Default.WbSunny),
    PRAY("Молитва", "Pray", Icons.Default.Headphones),
    LIVE("Наживо", "Live", Icons.Default.Podcasts),
    CALENDAR("Календар", "Calendar", Icons.Default.CalendarMonth),
    NEWS("Новини", "News", Icons.Default.Newspaper)
}

class MainActivity : ComponentActivity() {
    private lateinit var audioController: ParishAudioController

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        audioController = ParishAudioController(this)
        setContent {
            UGCCParishTheme {
                ParishAppRoot(audioController = audioController)
            }
        }
    }

    override fun onDestroy() {
        audioController.release()
        super.onDestroy()
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ParishAppRoot(audioController: ParishAudioController) {
    val api = remember { ParishApiClient() }
    val scope = rememberCoroutineScope()
    var lang by remember { mutableStateOf(ParishLang.UK) }
    var selectedTab by remember { mutableStateOf(NavTab.TODAY) }

    var currentUser by remember { mutableStateOf<UserPublic?>(null) }
    var loginInput by remember { mutableStateOf("") }
    var passwordInput by remember { mutableStateOf("") }
    var authError by remember { mutableStateOf<String?>(null) }

    var prayers by remember { mutableStateOf<List<AudioPrayer>>(emptyList()) }
    var reading by remember { mutableStateOf<DailyReading?>(null) }
    var events by remember { mutableStateOf<List<ParishEvent>>(emptyList()) }
    var news by remember { mutableStateOf<List<NewsPost>>(emptyList()) }
    var live by remember { mutableStateOf<LivestreamState?>(null) }

    val activeAudio by audioController.current.collectAsState()
    val isPlaying by audioController.isPlaying.collectAsState()
    val isTablet = LocalConfiguration.current.screenWidthDp >= 600
    val context = LocalContext.current

    if (currentUser == null) {
        Box(
            modifier = Modifier.fillMaxSize().background(ParishColors.SurfaceBackground).padding(24.dp),
            contentAlignment = Alignment.Center
        ) {
            Card(shape = RoundedCornerShape(ParishRadius.Lg), modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth()) {
                Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(
                        text = if (lang == ParishLang.UK) "Вхід · Собор Євхаристії (HEUCC)" else "Sign In · Holy Eucharist (HEUCC)",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = ParishColors.BrandPrimary
                    )
                    OutlinedTextField(
                        value = loginInput,
                        onValueChange = { loginInput = it },
                        label = { Text(if (lang == ParishLang.UK) "Логін або Email" else "Username or Email") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = passwordInput,
                        onValueChange = { passwordInput = it },
                        label = { Text(if (lang == ParishLang.UK) "Пароль" else "Password") },
                        visualTransformation = PasswordVisualTransformation(),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    authError?.let { Text(it, color = ParishColors.SemanticLive) }
                    Button(
                        onClick = {
                            scope.launch {
                                authError = null
                                runCatching { api.login(loginInput, passwordInput) }
                                    .onSuccess { currentUser = it.user }
                                    .onFailure {
                                        authError = if (lang == ParishLang.UK) "Невірний логін або пароль" else "Invalid login or password"
                                    }
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (lang == ParishLang.UK) "Увійти" else "Sign In")
                    }
                }
            }
        }
        return
    }

    LaunchedEffect(currentUser) {
        runCatching { prayers = api.fetchAudio() }
        runCatching { reading = api.fetchTodayReading() }
        runCatching { events = api.fetchEvents() }
        runCatching { news = api.fetchNews() }
        runCatching { live = api.fetchLivestream() }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ParishColors.BrandPrimary,
                    titleContentColor = ParishColors.TextOnPrimary
                ),
                title = {
                    Text(
                        text = if (lang == ParishLang.UK) "Собор Євхаристії · HEUCC" else "Holy Eucharist · HEUCC",
                        fontWeight = FontWeight.Bold
                    )
                },
                actions = {
                    TextButton(onClick = { lang = if (lang == ParishLang.UK) ParishLang.EN else ParishLang.UK }) {
                        Text(
                            text = if (lang == ParishLang.UK) "УКР" else "ENG",
                            color = ParishColors.BrandAccent,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            )
        },
        bottomBar = {
            Column {
                if (activeAudio != null) {
                    Surface(color = ParishColors.BrandPrimary, contentColor = ParishColors.TextOnPrimary) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = activeAudio!!.title.pick(lang),
                                modifier = Modifier.weight(1f),
                                maxLines = 1
                            )
                            IconButton(onClick = { audioController.togglePlayPause() }) {
                                Icon(
                                    imageVector = if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                    contentDescription = "Play/Pause",
                                    tint = ParishColors.BrandAccent
                                )
                            }
                        }
                    }
                }
                if (!isTablet) {
                    NavigationBar {
                        NavTab.entries.forEach { tab ->
                            NavigationBarItem(
                                selected = selectedTab == tab,
                                onClick = { selectedTab = tab },
                                icon = { Icon(tab.icon, contentDescription = tab.en) },
                                label = { Text(if (lang == ParishLang.UK) tab.uk else tab.en) }
                            )
                        }
                    }
                }
            }
        }
    ) { padding ->
        Row(modifier = Modifier.fillMaxSize().padding(padding).background(ParishColors.SurfaceBackground)) {
            if (isTablet) {
                NavigationRail(containerColor = ParishColors.BrandPrimaryDark) {
                    NavTab.entries.forEach { tab ->
                        NavigationRailItem(
                            selected = selectedTab == tab,
                            onClick = { selectedTab = tab },
                            icon = { Icon(tab.icon, contentDescription = tab.en, tint = ParishColors.BrandAccent) },
                            label = { Text(if (lang == ParishLang.UK) tab.uk else tab.en, color = ParishColors.TextOnPrimary) }
                        )
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(ParishSpacing.Md),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                when (selectedTab) {
                    NavTab.TODAY -> {
                        if (live?.isLive == true) {
                            item {
                                Card(colors = CardDefaults.cardColors(containerColor = ParishColors.SemanticLive)) {
                                    Text(
                                        text = "LIVE • ${live!!.title.pick(lang)}",
                                        color = ParishColors.TextOnPrimary,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(16.dp)
                                    )
                                }
                            }
                        }
                        reading?.let { r ->
                            item {
                                Card(shape = RoundedCornerShape(ParishRadius.Md)) {
                                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Text(r.feast.pick(lang), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                        Text("Epistle / Апостол: ${r.epistleRef.pick(lang)}")
                                        Text("Gospel / Євангеліє: ${r.gospelRef.pick(lang)}")
                                        Text(r.reflection.pick(lang), color = ParishColors.TextSecondary)
                                    }
                                }
                            }
                        }
                    }

                    NavTab.PRAY -> {
                        items(prayers) { p ->
                            Card(shape = RoundedCornerShape(ParishRadius.Md)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(Modifier.weight(1f)) {
                                        Text(p.title.pick(lang), fontWeight = FontWeight.Bold)
                                        Text(p.speaker.pick(lang), color = ParishColors.TextSecondary)
                                    }
                                    IconButton(onClick = { audioController.play(p, lang) }) {
                                        Icon(Icons.Default.PlayCircle, contentDescription = "Play", tint = ParishColors.BrandPrimary)
                                    }
                                }
                            }
                        }
                    }

                    NavTab.LIVE -> {
                        live?.let { lv ->
                            item {
                                Card(shape = RoundedCornerShape(ParishRadius.Md)) {
                                    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Text(lv.title.pick(lang), fontWeight = FontWeight.Bold)
                                        Button(onClick = {
                                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(lv.youtubeUrl)))
                                        }) {
                                            Text(if (lang == ParishLang.UK) "Відкрити YouTube" else "Watch on YouTube")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    NavTab.CALENDAR -> {
                        items(events) { ev ->
                            Card(shape = RoundedCornerShape(ParishRadius.Md)) {
                                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(ev.title.pick(lang), fontWeight = FontWeight.Bold)
                                    Text("${ev.startTime} · ${ev.liturgicalLanguage}", color = ParishColors.BrandAccent)
                                    Text(ev.description.pick(lang), color = ParishColors.TextSecondary)
                                }
                            }
                        }
                    }

                    NavTab.NEWS -> {
                        items(news) { post ->
                            Card(shape = RoundedCornerShape(ParishRadius.Md)) {
                                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(post.title.pick(lang), fontWeight = FontWeight.Bold)
                                    Text(post.body.pick(lang), color = ParishColors.TextSecondary)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
