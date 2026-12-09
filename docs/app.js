(function () {
  const REPO = "LEO2008k/UGKC_Parish_Vancouver";
  let lang = localStorage.getItem("ugcc_pages_lang") || "uk";
  let calFilter = "all";
  let newsFilter = "all";
  let audioFilter = "all";
  let selectedAudioId = "morning";
  let sleepTimeout = null;

  const CALENDAR_EVENTS = [
    {
      category: "liturgy",
      badgeUk: "Неділя · 8:00",
      badgeEn: "Sunday · 8:00 AM",
      uk: "Недільна Утреня (англійською)",
      en: "Sunday Matins (English)",
      descUk: "Молитва Недільної Утрені у Соборі Пресвятої Євхаристії, 501 4th Ave.",
      descEn: "Sunday Matins at Holy Eucharist Cathedral, 501 4th Ave.",
      weekday: 0, hour: 8, minute: 0,
    },
    {
      category: "liturgy",
      badgeUk: "Неділя · 9:00",
      badgeEn: "Sunday · 9:00 AM",
      uk: "Божественна Літургія (англійською)",
      en: "Sunday Divine Liturgy (English)",
      descUk: "Недільна Божественна Літургія англійською з прямою трансляцією @HolyEucharistCathedral.",
      descEn: "Sunday Divine Liturgy in English streamed live on @HolyEucharistCathedral.",
      weekday: 0, hour: 9, minute: 0,
    },
    {
      category: "liturgy",
      badgeUk: "Неділя · 10:30",
      badgeEn: "Sunday · 10:30 AM",
      uk: "Божественна Літургія (українською)",
      en: "Sunday Divine Liturgy (Ukrainian)",
      descUk: "Урочиста недільна Літургія українською мовою. Хор «Svitlo» та парафіяльна спільнота.",
      descEn: "Solemn Sunday Divine Liturgy in Ukrainian with Choir 'Svitlo' and fellowship.",
      weekday: 0, hour: 10, minute: 30,
    },
    {
      category: "liturgy",
      badgeUk: "Вт–Сб · 8:45",
      badgeEn: "Tue–Sat · 8:45 AM",
      uk: "Щоденна Божественна Літургія (укр./англ.)",
      en: "Daily Divine Liturgy (UK/EN)",
      descUk: "Щоденна ранішня Літургія з вівторка по суботу о 8:45.",
      descEn: "Daily morning Divine Liturgy Tuesday through Saturday at 8:45 AM.",
      weekday: 2, hour: 8, minute: 45,
    },
    {
      category: "liturgy",
      badgeUk: "Субота · 18:00",
      badgeEn: "Saturday · 6:00 PM",
      uk: "Велика Вечірня",
      en: "Great Vespers",
      descUk: "Суботня вечірня молитва напередодні недільного дня.",
      descEn: "Saturday evening Great Vespers preparing for the Lord's Day.",
      weekday: 6, hour: 18, minute: 0,
    },
    {
      category: "feast",
      badgeUk: "24 грудня · 17:00",
      badgeEn: "Dec 24 · 5:00 PM",
      uk: "Святвечір: Велике Повечір’я з Литією",
      en: "Christmas Eve: Great Compline with Lytia",
      descUk: "Урочисте богослужіння Навечір’я Різдва Христового з колядками.",
      descEn: "Solemn Christmas Eve Vigil service with traditional Ukrainian carols.",
      fixedIso: "2026-12-24T17:00:00-08:00",
    },
    {
      category: "feast",
      badgeUk: "25 грудня · 10:00",
      badgeEn: "Dec 25 · 10:00 AM",
      uk: "Різдво Христове — Святкова Літургія",
      en: "Nativity of Our Lord — Festive Liturgy",
      descUk: "Христос Рождається! Святкова Різдвяна Божественна Літургія.",
      descEn: "Christ is Born! Festive Christmas Day Divine Liturgy.",
      fixedIso: "2026-12-25T10:00:00-08:00",
    },
    {
      category: "feast",
      badgeUk: "6 січня · 10:00",
      badgeEn: "Jan 6 · 10:00 AM",
      uk: "Богоявлення (Йордан) і Велике Водосвяття",
      en: "Theophany & Great Blessing of Water",
      descUk: "Святкова Літургія та Чин Великого Освятіння Води.",
      descEn: "Festive Divine Liturgy followed by the Great Blessing of Water.",
      fixedIso: "2027-01-06T10:00:00-08:00",
    },
    {
      category: "community",
      badgeUk: "Щосуботи / Щонеділі",
      badgeEn: "Weekly Community",
      uk: "Школа «Рідне Слово», Хор «Svitlo» та Іконописна школа",
      en: "School 'RidneSlovo', Choir 'Svitlo' & Iconography School",
      descUk: "Зустрічі парафіяльних спільнот, молодіжної, жіночої та чоловічої груп собору.",
      descEn: "Meetings of parish ministries, youth, women's and men's groups at HEUCC.",
      weekday: 6, hour: 10, minute: 0,
    },
  ];

  const NEWS_ITEMS = [
    {
      category: "announcement",
      pinned: true,
      dateUk: "Оновлено · Грудень 2026",
      dateEn: "Updated · December 2026",
      titleUk: "Літургійний розклад Собору Пресвятої Євхаристії",
      titleEn: "Holy Eucharist Cathedral Liturgical Schedule",
      bodyUk: "Дорогі віряни, Українська Греко-Католицька Церква вітає вас у Британській Колумбії! Неділя: 8:00 Утреня (англ.), 9:00 Літургія (англ.), 10:30 Літургія (укр.). Вт–Сб 8:45 Літургія; Сб 18:00 Велика Вечірня.",
      bodyEn: "Dear Parishioners, the Ukrainian Catholic Church welcomes you to British Columbia! Sundays: 8:00 AM Matins (EN), 9:00 AM Liturgy (EN), 10:30 AM Liturgy (UK). Tue–Sat 8:45 AM; Sat 6:00 PM Vespers.",
      link: "https://www.heucc.co/uk/bulletins",
      linkUk: "Читати бюлетень →",
      linkEn: "Read Bulletin →",
    },
    {
      category: "spiritual",
      pinned: false,
      dateUk: "9 грудня 2026",
      dateEn: "Dec 9, 2026",
      titleUk: "Серія духовних роздумів «Святість через Дар Слова»",
      titleEn: "Spiritual Reflections: 'Holiness through the Gift of the Word'",
      bodyUk: "Щодня на YouTube-каналі @HolyEucharistCathedral публікуються короткі духовні роздуми, Молебень Еммануїлу та прямі трансляції Божественних Літургій.",
      bodyEn: "Daily reflections, Emmanuel Moleben, and Divine Liturgy livestreams are published on our official YouTube channel @HolyEucharistCathedral.",
      link: "https://www.youtube.com/@HolyEucharistCathedral/streams",
      linkUk: "Дивитися на YouTube →",
      linkEn: "Watch on YouTube →",
    },
    {
      category: "community",
      pinned: false,
      dateUk: "Життя парафії",
      dateEn: "Parish Life",
      titleUk: "Допомога новоприбулим, Школа «Рідне Слово» та Волонтерство",
      titleEn: "Newcomer Support, School 'RidneSlovo' & Volunteering",
      bodyUk: "Запрошуємо родини та новоприбулих українців до спільноти собору: Школа «Рідне Слово», хор «Svitlo», Вівтарна Дружина, Іконописна та художня школа, Жіноча та Чоловіча групи.",
      bodyEn: "We welcome families and newly arrived Ukrainians to join School 'RidneSlovo', Choir 'Svitlo', Altar Servers, Iconography & Art School, and Women's & Men's groups.",
      link: "https://www.heucc.co/uk/parish-life",
      linkUk: "Детальніше на heucc.co →",
      linkEn: "Learn more on heucc.co →",
    },
  ];

  const AUDIO_PRAYERS = [
    {
      id: "morning",
      category: "morning",
      duration: "7:00",
      titleUk: "Ранкові молитви УГКЦ",
      titleEn: "UGCC Morning Prayers",
      speakerUk: "Собор Пресвятої Євхаристії • HEUCC",
      speakerEn: "Holy Eucharist Cathedral • HEUCC",
      textUk: "В ім’я Отця, і Сина, і Святого Духа. Амінь.\n\nЦарю небесний, Утішителю, Душе істини, що всюди єси і все наповняєш, Скарбе дібр і життя Подателю, прийди і вселися в нас, і очисти нас від усякої скверни, і спаси, Благий, душі наші.\n\nСвятий Боже, Святий кріпкий, Святий безсмертний, помилуй нас (3 рази).\n\nОтче наш, Ти, що єси на небесах, нехай святиться ім’я Твоє, нехай прийде Царство Твоє, нехай буде воля Твоя, як на небі, так і на землі. Хліб наш насущний дай нам днесь; і прости нам довги наші, як і ми прощаємо довжникам нашим; і не введи нас у спокусу, але ізбав нас від лукавого. Амінь.",
      textEn: "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.\n\nHeavenly King, Advocate, Spirit of Truth, Who are everywhere present and fill all things, Treasury of Blessings and Bestower of Life, come and dwell within us; cleanse us of all that defiles us, and, O Good One, save our souls.\n\nHoly God, Holy and Mighty, Holy and Immortal, have mercy on us (3 times).\n\nOur Father, Who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.",
    },
    {
      id: "eucharist",
      category: "akathist",
      duration: "5:30",
      titleUk: "Молитва перед Пресвятою Євхаристією",
      titleEn: "Prayer Before the Holy Eucharist",
      speakerUk: "Храмова молитва HEUCC",
      speakerEn: "HEUCC Cathedral Prayer",
      textUk: "Вірую, Господи, і ісповідую, що Ти єси воістину Христос, Син Бога живого, що прийшов у світ грішників спасти, з яких перший я.\n\nВечері Твоєї тайної днесь, Сину Божий, причасником мене прийми, бо ворогам Твоїм тайни не повім і поцілунку не дам Тобі, як Юда, але як розбійник ісповідаюся Тобі: Пом’яни мене, Господи, коли прийдеш у Царстві Твоїм.",
      textEn: "I believe, O Lord, and confess that You are truly Christ, the Son of the living God, Who came into the world to save sinners, of whom I am first.\n\nAccept me today, O Son of God, as a partaker of Your mystical Supper. I will not tell the mystery to Your enemies, nor will I give You a kiss as did Judas, but like the thief I confess to You: Remember me, O Lord, when You come into Your Kingdom.",
    },
    {
      id: "rosary",
      category: "rosary",
      duration: "19:00",
      titleUk: "Молитва на Вервиці (Повний цикл)",
      titleEn: "The Holy Rosary (Full Prayer)",
      speakerUk: "Спільнота молитви HEUCC",
      speakerEn: "HEUCC Prayer Community",
      textUk: "Богородице Діво, радуйся, благодатная Маріє, Господь з Тобою. Благословенна Ти між жінками і благословенний плід лона Твого, бо Ти породила Христа Спаса, Ізбавителя душ наших.\n\nО наш любий Ісусе, прости нам наші гріхи, захорони нас від пекельного вогню, провадь усі душі до неба, а особливо ті, що найбільше потребують Твого милосердя.\n\n(Нижче у розділі «Як молитися на Вервиці» доступний інтерактивний лічильник усіх 5 десятків.)",
      textEn: "Rejoice, O Virgin Theotokos, Mary full of grace, the Lord is with you. Blessed are you among women, and blessed is the fruit of your womb, for you have borne Christ the Savior, the Redeemer of our souls.\n\nO my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those most in need of Thy mercy.\n\n(Use the interactive Rosary guide below to pray all 5 decades bead by bead.)",
    },
    {
      id: "evening",
      category: "evening",
      duration: "6:00",
      titleUk: "Вечірні молитви та спокій перед сном",
      titleEn: "Evening Prayers & Peaceful Rest",
      speakerUk: "Духовенство Собору",
      speakerEn: "Cathedral Clergy",
      textUk: "Боже вічний і Царю всякого творіння, що сподобив мене дожити до цієї години, прости мені гріхи, які я вчинив сьогодні ділом, словом і думкою, і очисти, Господи, смиренну душу мою від усякої скверни плоті і духа.\n\nУ руки Твої, Господи Ісусе Христе, Боже мій, віддаю дух мій: Ти ж мене благослови, Ти мене помилуй і життя вічне даруй мені. Амінь.",
      textEn: "O Eternal God and King of all creation, Who have granted me to arrive at this hour, forgive me the sins that I have committed today in deed, word, and thought, and cleanse, O Lord, my humble soul from all defilement of flesh and spirit.\n\nInto Your hands, O Lord Jesus Christ my God, I commend my spirit: bless me, have mercy on me, and grant me life eternal. Amen.",
    },
    {
      id: "confession",
      category: "confession",
      duration: "9:00",
      titleUk: "Іспит сумління перед Святою Сповіддю",
      titleEn: "Examination of Conscience before Confession",
      speakerUk: "Духовний провід УГКЦ",
      speakerEn: "UGCC Spiritual Guidance",
      textUk: "Повільно розваж у тиші перед Богом:\n1. Чи ставив я Бога на перше місце у своєму житті та щоденній молитві?\n2. Чи шанував я неділю й свята участю в Божественній Літургії?\n3. Чи проявляв я терпеливість, любов і прощення до рідних та ближніх?\n4. Чи прошу я щиро про навернення серця і постанову поправи?",
      textEn: "Reflect prayerfully in silence before God:\n1. Have I placed God first in my daily life and prayer?\n2. Have I honored Sundays and feast days by participating in the Divine Liturgy?\n3. Have I shown patience, love, and forgiveness toward my family and neighbors?\n4. Do I ask sincerely for conversion of heart and a firm purpose of amendment?",
    },
  ];

  const ROSARY_STEPS = [
    {
      num: "1",
      uk: "На Хрестику — «Вірую»",
      en: "On the Cross — Nicene Creed",
      descUk: "Знак Хреста («В ім’я Отця, і Сина, і Святого Духа») та Символ віри.",
      descEn: "Sign of the Cross and the Nicene Creed.",
    },
    {
      num: "2",
      uk: "1-ша велика — «Отче наш»",
      en: "1st Large Bead — Our Father",
      descUk: "У наміренні Святішого Отця, УГКЦ, нашого собору та миру в Україні.",
      descEn: "For the intentions of the Holy Father, UGCC, and peace in Ukraine.",
    },
    {
      num: "3",
      uk: "3 малі — 3× «Богородице Діво»",
      en: "3 Small Beads — 3× Hail Mary",
      descUk: "За примноження Віри, Надії та Любові + «Слава Отцю… І нині…».",
      descEn: "For Faith, Hope, and Charity + Glory Be.",
    },
    {
      num: "4",
      uk: "5 десятків (Таїнства дня)",
      en: "5 Decades (Mysteries of the Day)",
      descUk: "Кожен десяток: 1× «Отче наш», 10× «Богородице Діво», «Слава Отцю» та «О наш любий Ісусе…».",
      descEn: "Each decade: 1 Our Father, 10 Hail Marys, Glory Be, and Fatima Prayer.",
    },
    {
      num: "5",
      uk: "Завершення — «Достойно є»",
      en: "Closing — 'It is Truly Right'",
      descUk: "«Достойно є воістину…» або «Під Твою милість прибігаємо…».",
      descEn: "Conclude with 'It is truly right...' or 'Beneath your compassion...'.",
    },
  ];

  const MYSTERIES = [
    {
      key: "joyful",
      uk: "Радісні таїнства",
      en: "Joyful Mysteries",
      daysUk: "Понеділок · Субота",
      daysEn: "Monday · Saturday",
      items: [
        { uk: "Благовіщення Пресвятої Богородиці", en: "The Annunciation", ref: "Лк. 1:26–38", fruitUk: "Покора", fruitEn: "Humility" },
        { uk: "Відвідини святої Єлизавети", en: "The Visitation", ref: "Лк. 1:39–56", fruitUk: "Любов до ближнього", fruitEn: "Love of Neighbor" },
        { uk: "Різдво Господа нашого Ісуса Христа", en: "The Nativity of Our Lord", ref: "Лк. 2:1–20", fruitUk: "Убогість духа", fruitEn: "Poverty of Spirit" },
        { uk: "Стрітення Господнє у храмі", en: "Presentation in the Temple", ref: "Лк. 2:22–38", fruitUk: "Послух Богові", fruitEn: "Obedience" },
        { uk: "Віднайдення Ісуса у храмі", en: "Finding Jesus in the Temple", ref: "Лк. 2:41–52", fruitUk: "Радість єдності з Христом", fruitEn: "Joy in Finding Jesus" },
      ],
    },
    {
      key: "luminous",
      uk: "Таїнства Світла",
      en: "Luminous Mysteries",
      daysUk: "Четвер",
      daysEn: "Thursday",
      items: [
        { uk: "Хрещення Ісуса в Йордані", en: "Baptism in the Jordan", ref: "Мт. 3:13–17", fruitUk: "Відкритість на Святого Духа", fruitEn: "Openness to the Spirit" },
        { uk: "Весілля в Кані Галилейській", en: "Wedding at Cana", ref: "Йо. 2:1–11", fruitUk: "Довіра через Марію", fruitEn: "To Jesus through Mary" },
        { uk: "Проголошення Божого Царства", en: "Proclamation of the Kingdom", ref: "Мр. 1:14–15", fruitUk: "Навернення серця", fruitEn: "Conversion" },
        { uk: "Преображення Господнє на Таворі", en: "The Transfiguration", ref: "Лк. 9:28–36", fruitUk: "Прагнення святості", fruitEn: "Desire for Holiness" },
        { uk: "Встановлення Пресвятої Євхаристії", en: "Institution of the Eucharist", ref: "Лк. 22:14–20", fruitUk: "Любов до Євхаристії", fruitEn: "Eucharistic Adoration" },
      ],
    },
    {
      key: "sorrowful",
      uk: "Страсні таїнства",
      en: "Sorrowful Mysteries",
      daysUk: "Вівторок · П’ятниця",
      daysEn: "Tuesday · Friday",
      items: [
        { uk: "Молитва Ісуса в Гетсиманському саду", en: "Agony in the Garden", ref: "Мт. 26:36–46", fruitUk: "Жаль за гріхи", fruitEn: "Contrition" },
        { uk: "Бичування Ісуса Христа", en: "Scourging at the Pillar", ref: "Йо. 19:1", fruitUk: "Чистота серця", fruitEn: "Purity" },
        { uk: "Увінчання терням", en: "Crowning with Thorns", ref: "Мт. 27:27–31", fruitUk: "Відвага у вірі", fruitEn: "Courage" },
        { uk: "Хресна дорога на Голготу", en: "Carrying of the Cross", ref: "Йо. 19:17", fruitUk: "Терпеливість", fruitEn: "Patience" },
        { uk: "Розп’яття і смерть Ісуса", en: "Crucifixion and Death", ref: "Йо. 19:25–30", fruitUk: "Прощення і любов", fruitEn: "Forgiveness" },
      ],
    },
    {
      key: "glorious",
      uk: "Славні таїнства",
      en: "Glorious Mysteries",
      daysUk: "Середа · Неділя",
      daysEn: "Wednesday · Sunday",
      items: [
        { uk: "Славне Воскресіння Христа", en: "The Resurrection", ref: "Мт. 28:1–10", fruitUk: "Жива віра", fruitEn: "Faith" },
        { uk: "Вознесіння Господнє", en: "The Ascension", ref: "Ді. 1:6–11", fruitUk: "Надія", fruitEn: "Hope" },
        { uk: "Зіслання Святого Духа", en: "Descent of the Holy Spirit", ref: "Ді. 2:1–13", fruitUk: "Дари Святого Духа", fruitEn: "Love of God" },
        { uk: "Успіння Пресвятої Богородиці", en: "Dormition / Assumption", ref: "Од. 12:1", fruitUk: "Благодать доброї смерті", fruitEn: "Grace of a Happy Death" },
        { uk: "Увінчання Богородиці Царицею неба", en: "Coronation of the Theotokos", ref: "Од. 12:1", fruitUk: "Довіра Марії", fruitEn: "Trust in Mary" },
      ],
    },
  ];

  const YT_ARCHIVE = [
    { id: "ZjsTbgcUrQs", titleUk: "Божественна Літургія / Divine Liturgy — 9 грудня", titleEn: "Divine Liturgy / Божественна Літургія — Dec 9" },
    { id: "-QxUk1F-Hg8", titleUk: "День 25 — Святість через Дар Слова", titleEn: "Day 25 — Holiness through the Gift of the Word" },
    { id: "IUDv_anazNI", titleUk: "Молебень Еммануїлу / Emmanuel Moleben — 8 грудня", titleEn: "Emmanuel Moleben — Dec 8" },
    { id: "t9cFdZSyXVo", titleUk: "Божественна Літургія / Divine Liturgy — 8 грудня", titleEn: "Divine Liturgy / Божественна Літургія — Dec 8" },
  ];

  function todayMysteryKey() {
    const d = new Date().getDay();
    if (d === 1 || d === 6) return "joyful";
    if (d === 4) return "luminous";
    if (d === 2 || d === 5) return "sorrowful";
    return "glorious";
  }

  let rosaryKey = todayMysteryKey();
  let decadeIdx = 0;
  let beadIdx = 0;

  function playBellChime() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      [392, 587.33, 784].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.7);
      });
    } catch {}
  }

  function speakCurrentPrayer() {
    const p = AUDIO_PRAYERS.find((x) => x.id === selectedAudioId) || AUDIO_PRAYERS[0];
    playBellChime();
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(lang === "uk" ? p.textUk : p.textEn);
    utter.lang = lang === "uk" ? "uk-UA" : "en-CA";
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  function nextWeekdayDate(weekday, hour, minute) {
    const now = new Date();
    const diff = (weekday - now.getDay() + 7) % 7 || 7;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, hour, minute, 0);
  }

  function downloadICS(ev) {
    const start = ev.fixedIso ? new Date(ev.fixedIso) : nextWeekdayDate(ev.weekday, ev.hour, ev.minute);
    const end = new Date(start.getTime() + 75 * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const content = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Holy Eucharist Cathedral HEUCC//Calendar//EN",
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${ev.uk} / ${ev.en}`,
      `DESCRIPTION:${ev.descUk}`,
      "LOCATION:Holy Eucharist Ukrainian Catholic Cathedral, 501 4th Avenue, New Westminster, BC V3L 1P3",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "heucc-service.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderCalendar() {
    const fEl = document.getElementById("calendarFilters");
    const gEl = document.getElementById("calendarGrid");
    if (!fEl || !gEl) return;

    const tabs = [
      ["all", "Усі", "All"],
      ["feast", "Великі свята", "Major Feasts"],
      ["liturgy", "Літургії", "Liturgies"],
      ["community", "Спільнота", "Community"],
    ];
    fEl.innerHTML = "";
    tabs.forEach(([k, uk, en]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill-btn" + (calFilter === k ? " active" : "");
      b.textContent = lang === "uk" ? uk : en;
      b.onclick = () => { calFilter = k; renderCalendar(); };
      fEl.appendChild(b);
    });

    gEl.innerHTML = "";
    CALENDAR_EVENTS.filter((e) => calFilter === "all" || e.category === calFilter).forEach((ev) => {
      const card = document.createElement("article");
      card.className = "schedule-item";
      card.innerHTML = `
        <div>
          <span class="app-tag">${lang === "uk" ? ev.badgeUk : ev.badgeEn}</span>
          <h3>${lang === "uk" ? ev.uk : ev.en}</h3>
          <p class="muted">${lang === "uk" ? ev.descUk : ev.descEn}</p>
        </div>
      `;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline-dark";
      btn.textContent = lang === "uk" ? "Додати в календар (.ics)" : "Add to Calendar (.ics)";
      btn.onclick = () => downloadICS(ev);
      card.appendChild(btn);
      gEl.appendChild(card);
    });
  }

  function renderNews() {
    const fEl = document.getElementById("newsFilters");
    const gEl = document.getElementById("newsGrid");
    if (!fEl || !gEl) return;

    const tabs = [
      ["all", "Усі", "All"],
      ["announcement", "Оголошення", "Announcements"],
      ["spiritual", "Духовне", "Spiritual"],
      ["community", "Спільнота", "Community"],
    ];
    fEl.innerHTML = "";
    tabs.forEach(([k, uk, en]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill-btn" + (newsFilter === k ? " active" : "");
      b.textContent = lang === "uk" ? uk : en;
      b.onclick = () => { newsFilter = k; renderNews(); };
      fEl.appendChild(b);
    });

    gEl.innerHTML = "";
    NEWS_ITEMS.filter((n) => newsFilter === "all" || n.category === newsFilter).forEach((n) => {
      const card = document.createElement("article");
      card.className = "card app-card";
      card.innerHTML = `
        <div>
          <span class="app-tag">${lang === "uk" ? n.dateUk : n.dateEn}</span>
          <h3>${lang === "uk" ? n.titleUk : n.titleEn}</h3>
          <p>${lang === "uk" ? n.bodyUk : n.bodyEn}</p>
        </div>
        <div class="card-links">
          <a href="${n.link}" target="_blank" rel="noreferrer">${lang === "uk" ? n.linkUk : n.linkEn}</a>
        </div>
      `;
      gEl.appendChild(card);
    });
  }

  function renderAudio() {
    const fEl = document.getElementById("audioFilters");
    const lEl = document.getElementById("audioList");
    if (!fEl || !lEl) return;

    const cats = [
      ["all", "Усі", "All"],
      ["morning", "Ранкові", "Morning"],
      ["evening", "Вечірні", "Evening"],
      ["rosary", "Вервиця", "Rosary"],
      ["akathist", "Євхаристія", "Eucharist"],
      ["confession", "Сповідь", "Confession"],
    ];
    fEl.innerHTML = "";
    cats.forEach(([k, uk, en]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pill-btn" + (audioFilter === k ? " active" : "");
      b.textContent = lang === "uk" ? uk : en;
      b.onclick = () => { audioFilter = k; renderAudio(); };
      fEl.appendChild(b);
    });

    const filtered = AUDIO_PRAYERS.filter((p) => audioFilter === "all" || p.category === audioFilter);
    if (!filtered.some((p) => p.id === selectedAudioId) && filtered.length) {
      selectedAudioId = filtered[0].id;
    }

    lEl.innerHTML = "";
    filtered.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "audio-item" + (p.id === selectedAudioId ? " active" : "");
      btn.innerHTML = `
        <div>
          <strong style="display:block;color:var(--color-brand-primary);font-size:15px;">${lang === "uk" ? p.titleUk : p.titleEn}</strong>
          <small style="color:var(--color-text-secondary);">${lang === "uk" ? p.speakerUk : p.speakerEn} · ${p.duration}</small>
        </div>
        <span class="audio-play-dot">▶</span>
      `;
      btn.onclick = () => {
        selectedAudioId = p.id;
        renderAudio();
      };
      lEl.appendChild(btn);
    });

    const cur = AUDIO_PRAYERS.find((p) => p.id === selectedAudioId) || AUDIO_PRAYERS[0];
    document.getElementById("playerCategory").textContent = cur.category.toUpperCase() + " · " + cur.duration;
    document.getElementById("playerTitle").textContent = lang === "uk" ? cur.titleUk : cur.titleEn;
    document.getElementById("playerSpeaker").textContent = lang === "uk" ? cur.speakerUk : cur.speakerEn;
    document.getElementById("playerText").textContent = lang === "uk" ? cur.textUk : cur.textEn;
  }

  function renderRosary() {
    const stepsEl = document.getElementById("rosarySteps");
    if (stepsEl) {
      stepsEl.innerHTML = ROSARY_STEPS.map(
        (s) => `
        <div class="step-card">
          <span class="step-num">${s.num}</span>
          <h3>${lang === "uk" ? s.uk : s.en}</h3>
          <p class="muted" style="margin:0;font-size:13px;">${lang === "uk" ? s.descUk : s.descEn}</p>
        </div>`
      ).join("");
    }

    const tabsEl = document.getElementById("mysteryTabs");
    const curSet = MYSTERIES.find((m) => m.key === rosaryKey) || MYSTERIES[0];
    if (tabsEl) {
      tabsEl.innerHTML = "";
      MYSTERIES.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mystery-tab" + (m.key === rosaryKey ? " active" : "");
        b.innerHTML = `<strong>${lang === "uk" ? m.uk : m.en}</strong><small>${lang === "uk" ? m.daysUk : m.daysEn}</small>`;
        b.onclick = () => { rosaryKey = m.key; decadeIdx = 0; beadIdx = 0; renderRosary(); };
        tabsEl.appendChild(b);
      });
    }

    const decEl = document.getElementById("decadePills");
    if (decEl) {
      decEl.innerHTML = "";
      curSet.items.forEach((it, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pill-btn" + (idx === decadeIdx ? " active" : "");
        b.textContent = `${idx + 1}. ${lang === "uk" ? it.uk : it.en}`;
        b.onclick = () => { decadeIdx = idx; beadIdx = 0; renderRosary(); };
        decEl.appendChild(b);
      });
    }

    const curMys = curSet.items[decadeIdx];
    document.getElementById("rosaryDecadeMeta").textContent =
      (lang === "uk" ? `Десяток ${decadeIdx + 1} з 5` : `Decade ${decadeIdx + 1} of 5`) + " · " + curMys.ref;
    document.getElementById("rosaryMysteryTitle").textContent = lang === "uk" ? curMys.uk : curMys.en;
    document.getElementById("rosaryFruit").textContent =
      (lang === "uk" ? "Плід: " : "Fruit: ") + (lang === "uk" ? curMys.fruitUk : curMys.fruitEn);

    const beadsEl = document.getElementById("rosaryBeads");
    beadsEl.innerHTML = "";
    for (let i = 0; i < 12; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bead" + (i === 0 || i === 11 ? " large" : "") + (i < beadIdx ? " done" : "") + (i === beadIdx ? " active" : "");
      b.textContent = i === 0 ? "О" : i === 11 ? "С" : String(i);
      b.onclick = () => { beadIdx = i; renderRosary(); };
      beadsEl.appendChild(b);
    }

    let label = "";
    let text = "";
    if (beadIdx === 0) {
      label = lang === "uk" ? "Велика намистина — Отче наш" : "Large Bead — Our Father";
      text = lang === "uk"
        ? "Отче наш, Ти, що єси на небесах, нехай святиться ім’я Твоє, нехай прийде Царство Твоє, нехай буде воля Твоя, як на небі, так і на землі. Хліб наш насущний дай нам днесь; і прости нам довги наші, як і ми прощаємо довжникам нашим; і не введи нас у спокусу, але ізбав нас від лукавого. Амінь."
        : "Our Father, Who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done on earth as it is in heaven. Give us this day our daily bread; and forgive us our trespasses as we forgive those who trespass against us; and lead us not into temptation, but deliver us from evil. Amen.";
    } else if (beadIdx <= 10) {
      label = lang === "uk" ? `Намистина ${beadIdx} з 10 — Богородице Діво` : `Bead ${beadIdx} of 10 — Rejoice, O Virgin Theotokos`;
      text = lang === "uk"
        ? "Богородице Діво, радуйся, благодатная Маріє, Господь з Тобою. Благословенна Ти між жінками і благословенний плід лона Твого, бо Ти породила Христа Спаса, Ізбавителя душ наших."
        : "Rejoice, O Virgin Theotokos, Mary full of grace, the Lord is with you. Blessed are you among women, and blessed is the fruit of your womb, for you have borne Christ the Savior, the Redeemer of our souls.";
    } else {
      label = lang === "uk" ? "Завершення десятка — Слава Отцю і Фатімська молитва" : "End of Decade — Glory Be & Fatima Prayer";
      text = lang === "uk"
        ? "Слава Отцю, і Сину, і Святому Духові, і нині, і повсякчас, і на віки вічні. Амінь.\n\nО наш любий Ісусе, прости нам наші гріхи, захорони нас від пекельного вогню, провадь усі душі до неба, а особливо ті, що найбільше потребують Твого милосердя."
        : "Glory be to the Father, and to the Son, and to the Holy Spirit, now and ever, and forever. Amen.\n\nO my Jesus, forgive us our sins, save us from the fires of hell, lead all souls to heaven, especially those most in need of Thy mercy.";
    }
    document.getElementById("rosaryBeadLabel").textContent = label;
    document.getElementById("rosaryBeadText").textContent = text;
    document.getElementById("rosaryProgress").textContent =
      (lang === "uk" ? "Прогрес: " : "Progress: ") + `${decadeIdx * 12 + beadIdx + 1} / 60`;
  }

  function renderYouTubeArchive() {
    const el = document.getElementById("ytArchiveList");
    const frame = document.getElementById("ytFrame");
    if (!el) return;
    el.innerHTML = "";
    YT_ARCHIVE.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "audio-item";
      btn.innerHTML = `
        <div>
          <strong style="display:block;color:var(--color-brand-primary);font-size:13px;">${lang === "uk" ? v.titleUk : v.titleEn}</strong>
          <small style="color:var(--color-text-muted);">@HolyEucharistCathedral · YouTube</small>
        </div>
        <span class="audio-play-dot">▶</span>
      `;
      btn.onclick = () => {
        if (frame) frame.src = `https://www.youtube.com/embed/${v.id}?rel=0&autoplay=1`;
      };
      el.appendChild(btn);
    });
  }

  async function loadBranchFeed(branch, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/commits?sha=${encodeURIComponent(branch)}&per_page=3`);
      if (!res.ok) throw new Error("Branch not found");
      const commits = await res.json();
      el.innerHTML = commits
        .map(
          (cm) => `
          <a class="feed-item" href="${cm.html_url}" target="_blank" rel="noreferrer">
            <strong>${cm.commit.message.split("\n")[0]}</strong>
            <small>${branch} · ${cm.sha.slice(0, 7)} · ${new Date(cm.commit.author.date).toLocaleDateString()}</small>
          </a>`
        )
        .join("");
    } catch {
      el.innerHTML = `<a class="feed-item" href="https://github.com/${REPO}/tree/${branch}" target="_blank" rel="noreferrer"><strong>${branch}</strong></a>`;
    }
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-uk][data-en]").forEach((el) => {
      el.textContent = lang === "uk" ? el.getAttribute("data-uk") : el.getAttribute("data-en");
    });
    renderCalendar();
    renderNews();
    renderAudio();
    renderRosary();
    renderYouTubeArchive();
  }

  document.getElementById("langToggle")?.addEventListener("click", () => {
    lang = lang === "uk" ? "en" : "uk";
    localStorage.setItem("ugcc_pages_lang", lang);
    applyLang();
  });

  document.getElementById("btnPlaySpeech")?.addEventListener("click", speakCurrentPrayer);
  document.getElementById("btnStopSpeech")?.addEventListener("click", stopSpeech);
  document.getElementById("btnChime")?.addEventListener("click", playBellChime);

  document.querySelectorAll("[data-sleep]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mins = Number(btn.getAttribute("data-sleep"));
      if (sleepTimeout) clearTimeout(sleepTimeout);
      const st = document.getElementById("sleepStatus");
      if (st) st.textContent = `✓ ${mins} min`;
      sleepTimeout = setTimeout(() => {
        stopSpeech();
        if (st) st.textContent = "";
      }, mins * 60000);
    });
  });

  document.getElementById("rosaryNextBead")?.addEventListener("click", () => {
    if (beadIdx < 11) {
      beadIdx++;
    } else if (decadeIdx < 4) {
      decadeIdx++;
      beadIdx = 0;
    }
    renderRosary();
  });

  document.getElementById("rosaryReset")?.addEventListener("click", () => {
    decadeIdx = 0;
    beadIdx = 0;
    renderRosary();
  });

  applyLang();
  loadBranchFeed("apple-app", "appleBranchFeed");
  loadBranchFeed("android-app", "androidBranchFeed");
  loadBranchFeed("main", "mainBranchFeed");
})();
