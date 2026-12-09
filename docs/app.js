(function () {
  const REPO = "LEO2008k/UGKC_Parish_Vancouver";
  let lang = localStorage.getItem("ugcc_pages_lang") || "uk";

  const SCHEDULE = [
    {
      date: "2026-12-24T17:00:00-08:00",
      uk: "Святвечір: Велике Повечір’я з Литією",
      en: "Christmas Eve: Great Compline with Lytia",
      descUk: "Урочисте богослужіння Навечір’я Різдва з колядками.",
      descEn: "Solemn Christmas Eve Vigil service with Ukrainian carols.",
    },
    {
      date: "2026-12-25T10:00:00-08:00",
      uk: "Різдво Христове — Святкова Літургія",
      en: "Nativity of Our Lord — Festive Liturgy",
      descUk: "Святкова Різдвяна Літургія та спільна коляда.",
      descEn: "Festive Christmas Day Divine Liturgy and parish caroling.",
    },
    {
      date: "2027-01-01T10:00:00-08:00",
      uk: "Св. Василія Великого та Новий Рік",
      en: "St. Basil the Great & New Year Liturgy",
      descUk: "Божественна Літургія св. Василія Великого та молебень.",
      descEn: "Divine Liturgy of St. Basil the Great and Thanksgiving Moleben.",
    },
    {
      date: "2027-01-06T10:00:00-08:00",
      uk: "Богоявлення (Йордан) і Велике Водосвяття",
      en: "Theophany & Great Blessing of Water",
      descUk: "Святкова Літургія та Чин Великого Освятіння Води.",
      descEn: "Festive Divine Liturgy followed by the Great Blessing of Water.",
    },
  ];

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-uk][data-en]").forEach((el) => {
      el.textContent = lang === "uk" ? el.getAttribute("data-uk") : el.getAttribute("data-en");
    });
    renderSchedule();
  }

  function downloadICS(item) {
    const start = new Date(item.date);
    const end = new Date(start.getTime() + 90 * 60000);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const content = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Holy Protection UGCC Vancouver//GitHub Pages//EN",
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${item.uk} / ${item.en}`,
      `DESCRIPTION:${item.descUk}`,
      "LOCATION:Holy Protection UGCC, 550 W 14th Ave, Vancouver, BC",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ugcc-vancouver-service.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderSchedule() {
    const container = document.getElementById("scheduleList");
    if (!container) return;
    container.innerHTML = "";
    SCHEDULE.forEach((item) => {
      const dt = new Date(item.date);
      const card = document.createElement("article");
      card.className = "schedule-item";
      card.innerHTML = `
        <div>
          <span class="app-tag">${dt.toLocaleString(lang === "uk" ? "uk-UA" : "en-CA", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}</span>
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
              .map((a) => `<a href="${a.browser_download_url}" style="margin-right:10px;color:#132C52;font-weight:700;">⬇ ${a.name}</a>`)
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
        relEl.innerHTML = `<a class="feed-item" href="https://github.com/${REPO}/releases" target="_blank" rel="noreferrer">
          <strong>v1.0.0 — Initial Ecosystem (main + apple-app + android-app)</strong>
          <small>${lang === "uk" ? "Опублікуйте GitHub Release або скачайте артефакти зі збірок GitHub Actions (APK / SwiftUI)" : "Publish a GitHub Release or download build artifacts from GitHub Actions"}</small>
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
