(function () {
  const REPO = "LEO2008k/UGKC_Parish_Vancouver";
  let lang = localStorage.getItem("ugcc_pages_lang") || "uk";
  let calFilter = "all";
  let newsFilter = "all";
  let audioFilter = "all";
  let selectedAudioId = "";
  let sleepTimeout = null;

  let CALENDAR_EVENTS = [];
  let NEWS_ITEMS = [];
  let AUDIO_PRAYERS = [];
  let LIVESTREAM = {
    isLive: false,
    liveVideoId: "ZjsTbgcUrQs",
    liveTitleUk: "Божественна Літургія — Собор Пресвятої Євхаристії",
    liveTitleEn: "Divine Liturgy — Holy Eucharist Cathedral",
    archive: [],
  };

  function extractDriveFileId(input) {
    if (!input) return "";
    const s = String(input).trim();
    if (/^[A-Za-z0-9_-]{20,}$/.test(s)) return s;
    const m =
      s.match(/\/file\/d\/([A-Za-z0-9_-]+)/) ||
      s.match(/[?&]id=([A-Za-z0-9_-]+)/);
    return m ? m[1] : "";
  }

  const ROSARY_STEPS = [
    { num: "1", uk: "На Хрестику — «Вірую»", en: "On the Cross — Nicene Creed", descUk: "Знак Хреста («В ім’я Отця, і Сина, і Святого Духа») та Символ віри.", descEn: "Sign of the Cross and the Nicene Creed." },
    { num: "2", uk: "1-ша велика — «Отче наш»", en: "1st Large Bead — Our Father", descUk: "У наміренні Святішого Отця, УГКЦ, нашого собору та миру в Україні.", descEn: "For the intentions of the Holy Father, UGCC, and peace in Ukraine." },
    { num: "3", uk: "3 малі — 3× «Богородице Діво»", en: "3 Small Beads — 3× Hail Mary", descUk: "За примноження Віри, Надії та Любові + «Слава Отцю… І нині…».", descEn: "For Faith, Hope, and Charity + Glory Be." },
    { num: "4", uk: "5 десятків (Таїнства дня)", en: "5 Decades (Mysteries of the Day)", descUk: "Кожен десяток: 1× «Отче наш», 10× «Богородице Діво», «Слава Отцю» та «О наш любий Ісусе…».", descEn: "Each decade: 1 Our Father, 10 Hail Marys, Glory Be, and Fatima Prayer." },
    { num: "5", uk: "Завершення — «Достойно є»", en: "Closing — 'It is Truly Right'", descUk: "«Достойно є воістину…» або «Під Твою милість прибігаємо…».", descEn: "Conclude with 'It is truly right...' or 'Beneath your compassion...'." },
  ];

  const MYSTERIES = [
    {
      key: "joyful", uk: "Радісні таїнства", en: "Joyful Mysteries", daysUk: "Понеділок · Субота", daysEn: "Monday · Saturday",
      items: [
        { uk: "Благовіщення Пресвятої Богородиці", en: "The Annunciation", ref: "Лк. 1:26–38", fruitUk: "Покора", fruitEn: "Humility" },
        { uk: "Відвідини святої Єлизавети", en: "The Visitation", ref: "Лк. 1:39–56", fruitUk: "Любов до ближнього", fruitEn: "Love of Neighbor" },
        { uk: "Різдво Господа нашого Ісуса Христа", en: "The Nativity of Our Lord", ref: "Лк. 2:1–20", fruitUk: "Убогість духа", fruitEn: "Poverty of Spirit" },
        { uk: "Стрітення Господнє у храмі", en: "Presentation in the Temple", ref: "Лк. 2:22–38", fruitUk: "Послух Богові", fruitEn: "Obedience" },
        { uk: "Віднайдення Ісуса у храмі", en: "Finding Jesus in the Temple", ref: "Лк. 2:41–52", fruitUk: "Радість єдності з Христом", fruitEn: "Joy in Finding Jesus" },
      ],
    },
    {
      key: "luminous", uk: "Таїнства Світла", en: "Luminous Mysteries", daysUk: "Четвер", daysEn: "Thursday",
      items: [
        { uk: "Хрещення Ісуса в Йордані", en: "Baptism in the Jordan", ref: "Мт. 3:13–17", fruitUk: "Відкритість на Святого Духа", fruitEn: "Openness to the Spirit" },
        { uk: "Весілля в Кані Галилейській", en: "Wedding at Cana", ref: "Йо. 2:1–11", fruitUk: "Довіра через Марію", fruitEn: "To Jesus through Mary" },
        { uk: "Проголошення Божого Царства", en: "Proclamation of the Kingdom", ref: "Мр. 1:14–15", fruitUk: "Навернення серця", fruitEn: "Conversion" },
        { uk: "Преображення Господнє на Таворі", en: "The Transfiguration", ref: "Лк. 9:28–36", fruitUk: "Прагнення святості", fruitEn: "Desire for Holiness" },
        { uk: "Встановлення Пресвятої Євхаристії", en: "Institution of the Eucharist", ref: "Лк. 22:14–20", fruitUk: "Любов до Євхаристії", fruitEn: "Eucharistic Adoration" },
      ],
    },
    {
      key: "sorrowful", uk: "Страсні таїнства", en: "Sorrowful Mysteries", daysUk: "Вівторок · П’ятниця", daysEn: "Tuesday · Friday",
      items: [
        { uk: "Молитва Ісуса в Гетсиманському саду", en: "Agony in the Garden", ref: "Мт. 26:36–46", fruitUk: "Жаль за гріхи", fruitEn: "Contrition" },
        { uk: "Бичування Ісуса Христа", en: "Scourging at the Pillar", ref: "Йо. 19:1", fruitUk: "Чистота серця", fruitEn: "Purity" },
        { uk: "Увінчання терням", en: "Crowning with Thorns", ref: "Мт. 27:27–31", fruitUk: "Відвага у вірі", fruitEn: "Courage" },
        { uk: "Хресна дорога на Голготу", en: "Carrying of the Cross", ref: "Йо. 19:17", fruitUk: "Терпеливість", fruitEn: "Patience" },
        { uk: "Розп’яття і смерть Ісуса", en: "Crucifixion and Death", ref: "Йо. 19:25–30", fruitUk: "Прощення і любов", fruitEn: "Forgiveness" },
      ],
    },
    {
      key: "glorious", uk: "Славні таїнства", en: "Glorious Mysteries", daysUk: "Середа · Неділя", daysEn: "Wednesday · Sunday",
      items: [
        { uk: "Славне Воскресіння Христа", en: "The Resurrection", ref: "Мт. 28:1–10", fruitUk: "Жива віра", fruitEn: "Faith" },
        { uk: "Вознесіння Господнє", en: "The Ascension", ref: "Ді. 1:6–11", fruitUk: "Надія", fruitEn: "Hope" },
        { uk: "Зіслання Святого Духа", en: "Descent of the Holy Spirit", ref: "Ді. 2:1–13", fruitUk: "Дари Святого Духа", fruitEn: "Love of God" },
        { uk: "Успіння Пресвятої Богородиці", en: "Dormition / Assumption", ref: "Од. 12:1", fruitUk: "Благодать доброї смерті", fruitEn: "Grace of a Happy Death" },
        { uk: "Увінчання Богородиці Царицею неба", en: "Coronation of the Theotokos", ref: "Од. 12:1", fruitUk: "Довіра Марії", fruitEn: "Trust in Mary" },
      ],
    },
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
    if (!p) return;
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

  function eventDateRange(ev) {
    const start = ev.fixedIso ? new Date(ev.fixedIso) : nextWeekdayDate(ev.weekday || 0, ev.hour || 9, ev.minute || 0);
    const end = new Date(start.getTime() + 75 * 60000);
    return { start, end };
  }

  function buildGoogleCalendarUrl(ev) {
    const { start, end } = eventDateRange(ev);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: `${ev.uk} / ${ev.en}`,
      dates: `${fmt(start)}/${fmt(end)}`,
      details: `${ev.descUk}\n${ev.descEn}`,
      location: "Holy Eucharist Ukrainian Catholic Cathedral, 501 4th Avenue, New Westminster, BC V3L 1P3",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function buildOutlookCalendarUrl(ev) {
    const { start, end } = eventDateRange(ev);
    const params = new URLSearchParams({
      path: "/calendar/action/compose",
      rru: "addevent",
      subject: `${ev.uk} / ${ev.en}`,
      startdt: start.toISOString(),
      enddt: end.toISOString(),
      body: `${ev.descUk} — ${ev.descEn}`,
      location: "Holy Eucharist Ukrainian Catholic Cathedral, 501 4th Avenue, New Westminster, BC V3L 1P3",
    });
    return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
  }

  function downloadICS(ev) {
    const { start, end } = eventDateRange(ev);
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

    const tabs = [["all", "Усі", "All"], ["feast", "Великі свята", "Major Feasts"], ["liturgy", "Літургії", "Liturgies"], ["community", "Спільнота", "Community"]];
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
      const actions = document.createElement("div");
      actions.className = "cal-actions";

      const appleBtn = document.createElement("button");
      appleBtn.type = "button";
      appleBtn.className = "cal-btn";
      appleBtn.textContent = " Apple (.ics)";
      appleBtn.onclick = () => downloadICS(ev);

      const googleLink = document.createElement("a");
      googleLink.className = "cal-btn";
      googleLink.href = buildGoogleCalendarUrl(ev);
      googleLink.target = "_blank";
      googleLink.rel = "noreferrer";
      googleLink.textContent = "Google";

      const outlookLink = document.createElement("a");
      outlookLink.className = "cal-btn";
      outlookLink.href = buildOutlookCalendarUrl(ev);
      outlookLink.target = "_blank";
      outlookLink.rel = "noreferrer";
      outlookLink.textContent = "Outlook";

      actions.appendChild(appleBtn);
      actions.appendChild(googleLink);
      actions.appendChild(outlookLink);
      card.appendChild(actions);
      gEl.appendChild(card);
    });
  }

  function renderNews() {
    const fEl = document.getElementById("newsFilters");
    const gEl = document.getElementById("newsGrid");
    if (!fEl || !gEl) return;

    const tabs = [["all", "Усі", "All"], ["announcement", "Оголошення", "Announcements"], ["spiritual", "Духовне", "Spiritual"], ["community", "Спільнота", "Community"]];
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
      const pdfId = extractDriveFileId(n.pdfDriveUrl);
      const pdfLink = pdfId ? `https://drive.google.com/file/d/${pdfId}/view` : (n.pdfDriveUrl || "");
      const card = document.createElement("article");
      card.className = "card app-card";
      card.innerHTML = `
        <div>
          <span class="app-tag">${lang === "uk" ? n.dateUk : n.dateEn}</span>
          <h3>${lang === "uk" ? n.titleUk : n.titleEn}</h3>
          <p style="white-space:pre-line;">${lang === "uk" ? n.bodyUk : n.bodyEn}</p>
        </div>
        <div class="card-links">
          ${pdfLink ? `<a href="${pdfLink}" target="_blank" rel="noreferrer">${lang === "uk" ? "📄 PDF-бюлетень (Google Drive)" : "📄 PDF Bulletin (Google Drive)"}</a>` : ""}
          ${n.externalUrl ? `<a href="${n.externalUrl}" target="_blank" rel="noreferrer">${lang === "uk" ? "Детальніше →" : "Read More →"}</a>` : ""}
        </div>
      `;
      gEl.appendChild(card);
    });
  }

  function renderAudio() {
    const fEl = document.getElementById("audioFilters");
    const lEl = document.getElementById("audioList");
    if (!fEl || !lEl) return;

    const cats = [["all", "Усі", "All"], ["morning", "Ранкові", "Morning"], ["evening", "Вечірні", "Evening"], ["rosary", "Вервиця", "Rosary"], ["akathist", "Євхаристія", "Eucharist"], ["sermon", "Проповіді", "Homilies"], ["confession", "Сповідь", "Confession"]];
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
      const hasDrive = Boolean(extractDriveFileId(p.driveFileId || p.driveUrl));
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "audio-item" + (p.id === selectedAudioId ? " active" : "");
      btn.innerHTML = `
        <div>
          <strong style="display:block;color:var(--color-brand-primary);font-size:15px;">${lang === "uk" ? p.titleUk : p.titleEn}</strong>
          <small style="color:var(--color-text-secondary);">${lang === "uk" ? p.speakerUk : p.speakerEn} · ${p.duration}${hasDrive ? " · ☁ Google Drive" : ""}</small>
        </div>
        <span class="audio-play-dot">▶</span>
      `;
      btn.onclick = () => { selectedAudioId = p.id; renderAudio(); };
      lEl.appendChild(btn);
    });

    const cur = AUDIO_PRAYERS.find((p) => p.id === selectedAudioId) || AUDIO_PRAYERS[0];
    if (!cur) return;
    document.getElementById("playerCategory").textContent = cur.category.toUpperCase() + " · " + cur.duration;
    document.getElementById("playerTitle").textContent = lang === "uk" ? cur.titleUk : cur.titleEn;
    document.getElementById("playerSpeaker").textContent = lang === "uk" ? cur.speakerUk : cur.speakerEn;
    document.getElementById("playerText").textContent = lang === "uk" ? cur.textUk : cur.textEn;

    const driveId = extractDriveFileId(cur.driveFileId || cur.driveUrl);
    const wrap = document.getElementById("driveAudioWrap");
    const frame = document.getElementById("driveAudioFrame");
    const dl = document.getElementById("driveAudioDownload");
    if (driveId && wrap && frame && dl) {
      wrap.style.display = "block";
      frame.src = `https://drive.google.com/file/d/${driveId}/preview`;
      dl.href = `https://drive.google.com/uc?export=download&id=${driveId}`;
    } else if (wrap) {
      wrap.style.display = "none";
      if (frame) frame.src = "about:blank";
    }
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

  function renderLivestream() {
    const banner = document.getElementById("liveBanner");
    const bannerTitle = document.getElementById("liveBannerTitle");
    if (banner && bannerTitle) {
      banner.style.display = LIVESTREAM.isLive ? "block" : "none";
      bannerTitle.textContent = "● LIVE — " + (lang === "uk" ? LIVESTREAM.liveTitleUk : LIVESTREAM.liveTitleEn);
    }

    const frame = document.getElementById("ytFrame");
    if (frame && LIVESTREAM.liveVideoId) {
      frame.src = `https://www.youtube.com/embed/${LIVESTREAM.liveVideoId}?rel=0`;
    }

    const el = document.getElementById("ytArchiveList");
    if (!el) return;
    el.innerHTML = "";
    (LIVESTREAM.archive || []).forEach((v) => {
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
    renderLivestream();
  }

  async function loadAllData() {
    const bust = `?v=${Date.now()}`;
    const [cal, nw, au, lv] = await Promise.all([
      fetch("./data/calendar.json" + bust).then((r) => r.json()).catch(() => []),
      fetch("./data/news.json" + bust).then((r) => r.json()).catch(() => []),
      fetch("./data/audio.json" + bust).then((r) => r.json()).catch(() => []),
      fetch("./data/livestream.json" + bust).then((r) => r.json()).catch(() => LIVESTREAM),
    ]);
    CALENDAR_EVENTS = cal;
    NEWS_ITEMS = nw;
    AUDIO_PRAYERS = au;
    if (au.length && !selectedAudioId) selectedAudioId = au[0].id;
    LIVESTREAM = lv;
    applyLang();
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
    if (beadIdx < 11) { beadIdx++; }
    else if (decadeIdx < 4) { decadeIdx++; beadIdx = 0; }
    renderRosary();
  });

  document.getElementById("rosaryReset")?.addEventListener("click", () => {
    decadeIdx = 0;
    beadIdx = 0;
    renderRosary();
  });

  loadAllData();
  loadBranchFeed("apple-app", "appleBranchFeed");
  loadBranchFeed("android-app", "androidBranchFeed");
  loadBranchFeed("main", "mainBranchFeed");
})();
