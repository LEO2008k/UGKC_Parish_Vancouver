(function () {
  const REPO = "LEO2008k/UGKC_Parish_Vancouver";
  let lang = localStorage.getItem("ugcc_pages_lang") || "uk";

  const SCHEDULE = [
    {
      timeLabelUk: "Неділя · 8:00",
      timeLabelEn: "Sunday · 8:00 AM",
      uk: "Недільна Утреня (англійською)",
      en: "Sunday Matins (English)",
      descUk: "Собор Пресвятої Євхаристії, 501 4th Ave, New Westminster.",
      descEn: "Holy Eucharist Cathedral, 501 4th Ave, New Westminster.",
      dayOffset: 0,
      hour: 8,
      minute: 0,
    },
    {
      timeLabelUk: "Неділя · 9:00",
      timeLabelEn: "Sunday · 9:00 AM",
      uk: "Божественна Літургія (англійською)",
      en: "Divine Liturgy (English)",
      descUk: "Недільна Божественна Літургія англійською мовою з онлайн-трансляцією на YouTube.",
      descEn: "Sunday Divine Liturgy in English with YouTube livestream.",
      dayOffset: 0,
      hour: 9,
      minute: 0,
    },
    {
      timeLabelUk: "Неділя · 10:30",
      timeLabelEn: "Sunday · 10:30 AM",
      uk: "Божественна Літургія (українською)",
      en: "Divine Liturgy (Ukrainian)",
      descUk: "Урочиста недільна Літургія українською мовою. Хор «Svitlo» та спілкування парафії.",
      descEn: "Solemn Sunday Divine Liturgy in Ukrainian with Choir 'Svitlo' and fellowship.",
      dayOffset: 0,
      hour: 10,
      minute: 30,
    },
    {
      timeLabelUk: "Вт–Сб · 8:45 | Сб · 18:00",
      timeLabelEn: "Tue–Sat · 8:45 AM | Sat · 6:00 PM",
      uk: "Щоденна Літургія та Велика Вечірня",
      en: "Daily Liturgy & Great Vespers",
      descUk: "Щоденна Літургія (укр./англ.) о 8:45 та суботня Велика Вечірня о 18:00.",
      descEn: "Daily Divine Liturgy (EN/UK) at 8:45 AM and Saturday Great Vespers at 6:00 PM.",
      dayOffset: 6,
      hour: 18,
      minute: 0,
    },
  ];

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-uk][data-en]").forEach((el) => {
      el.textContent = lang === "uk" ? el.getAttribute("data-uk") : el.getAttribute("data-en");
    });
    renderSchedule();
  }

  function nextWeekdayDate(weekday, hour, minute) {
    const now = new Date();
    const diff = (weekday - now.getDay() + 7) % 7 || 7;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, hour, minute, 0);
    return d;
  }

  function downloadICS(item) {
    const start = nextWeekdayDate(item.dayOffset, item.hour, item.minute);
    const end = new Date(start.getTime() + 75 * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const content = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Holy Eucharist Cathedral HEUCC//GitHub Pages//EN",
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${item.uk} / ${item.en}`,
      `DESCRIPTION:${item.descUk}`,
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

  function renderSchedule() {
    const container = document.getElementById("scheduleList");
    if (!container) return;
    container.innerHTML = "";
    SCHEDULE.forEach((item) => {
      const card = document.createElement("article");
      card.className = "schedule-item";
      card.innerHTML = `
        <div>
          <span class="app-tag">${lang === "uk" ? item.timeLabelUk : item.timeLabelEn}</span>
          <h3>${lang === "uk" ? item.uk : item.en}</h3>
          <p class="muted">${lang === "uk" ? item.descUk : item.descEn}</p>
        </div>
      `;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline-dark";
      btn.textContent = lang === "uk" ? "Додати в календар (.ics)" : "Add to Calendar (.ics)";
      btn.addEventListener("click", () => downloadICS(item));
      card.appendChild(btn);
      container.appendChild(card);
    });
  }

  async function loadBranchFeed(branch, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    try {
      const res = await fetch(`https://api.github.com/repos/${REPO}/commits?sha=${encodeURIComponent(branch)}&per_page=4`);
      if (!res.ok) throw new Error("Branch not found");
      const commits = await res.json();
      el.innerHTML = commits
        .map(
          (cm) => `
          <a class="feed-item" href="${cm.html_url}" target="_blank" rel="noreferrer">
            <strong>${cm.commit.message.split("\n")[0]}</strong>
            <small>${branch} · ${cm.sha.slice(0, 7)} · ${new Date(cm.commit.author.date).toLocaleString()}</small>
          </a>`
        )
        .join("");
    } catch {
      el.innerHTML = `<a class="feed-item" href="https://github.com/${REPO}/tree/${branch}" target="_blank" rel="noreferrer">
        <strong>${branch}</strong>
        <small>Open branch on GitHub →</small>
      </a>`;
    }
  }

  async function loadReleases() {
    const relEl = document.getElementById("releasesContainer");
    if (!relEl) return;
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=8`);
      const releases = r.ok ? await r.json() : [];
      if (Array.isArray(releases) && releases.length > 0) {
        relEl.innerHTML = releases
          .map((rel) => {
            const assets = (rel.assets || [])
              .map((a) => `<a href="${a.browser_download_url}" style="margin-right:10px;color:#2B5672;font-weight:700;">⬇ ${a.name}</a>`)
              .join("");
            return `
              <div class="feed-item">
                <a href="${rel.html_url}" target="_blank" rel="noreferrer" style="text-decoration:none;color:inherit;">
                  <strong>${rel.name || rel.tag_name}</strong>
                  <small>${rel.tag_name} · ${new Date(rel.published_at).toLocaleDateString()}</small>
                </a>
                ${assets ? `<div style="margin-top:8px;font-size:12px;">${assets}</div>` : ""}
              </div>`;
          })
          .join("");
      } else {
        relEl.innerHTML = `<a class="feed-item" href="https://github.com/${REPO}/actions" target="_blank" rel="noreferrer">
          <strong>HEUCC v2.0 — GitHub Actions CI Builds (ARM64 Containers, Android APK, Apple SwiftUI)</strong>
          <small>${lang === "uk" ? "Усі нові збірки та теги автоматично публікуються через GitHub Actions" : "All new builds and tagged releases publish automatically via GitHub Actions"}</small>
        </a>`;
      }
    } catch {
      relEl.textContent = "GitHub Releases unavailable";
    }
  }

  document.getElementById("langToggle")?.addEventListener("click", () => {
    lang = lang === "uk" ? "en" : "uk";
    localStorage.setItem("ugcc_pages_lang", lang);
    applyLang();
  });

  applyLang();
  loadBranchFeed("apple-app", "appleBranchFeed");
  loadBranchFeed("android-app", "androidBranchFeed");
  loadBranchFeed("main", "mainBranchFeed");
  loadReleases();
})();
