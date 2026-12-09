(function () {
  const OWNER = "LEO2008k";
  const REPO = "UGKC_Parish_Vancouver";
  const BRANCH = "main";

  let ghToken = sessionStorage.getItem("heucc_gh_token") || "";
  let googleAccessToken = "";

  const state = {
    audio: { data: [], sha: null },
    news: { data: [], sha: null },
    calendar: { data: [], sha: null },
    livestream: { data: {}, sha: null },
  };

  function showStatus(msg, isErr) {
    const el = document.getElementById("statusBanner");
    el.textContent = msg;
    el.className = "status-banner " + (isErr ? "err" : "ok");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function extractDriveFileId(input) {
    if (!input) return "";
    const s = String(input).trim();
    if (/^[A-Za-z0-9_-]{20,}$/.test(s)) return s;
    const m = s.match(/\/file\/d\/([A-Za-z0-9_-]+)/) || s.match(/[?&]id=([A-Za-z0-9_-]+)/);
    return m ? m[1] : "";
  }

  function extractYouTubeId(input) {
    if (!input) return "";
    const s = String(input).trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    const m = s.match(/(?:v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : s;
  }

  function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function decodeUtf8Base64(b64) {
    const bin = atob(b64.replace(/\n/g, ""));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function ghRequest(path, options = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${ghToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      let detail = `GitHub HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j.message) detail = j.message;
      } catch {}
      throw new Error(detail);
    }
    return res.json();
  }

  async function loadJsonFile(key, repoPath) {
    const res = await ghRequest(`/repos/${OWNER}/${REPO}/contents/${repoPath}?ref=${BRANCH}`);
    state[key].sha = res.sha;
    state[key].data = JSON.parse(decodeUtf8Base64(res.content));
  }

  async function saveJsonFile(key, repoPath, newData, commitMessage) {
    const content = encodeUtf8Base64(JSON.stringify(newData, null, 2) + "\n");
    const res = await ghRequest(`/repos/${OWNER}/${REPO}/contents/${repoPath}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: commitMessage,
        content,
        sha: state[key].sha,
        branch: BRANCH,
      }),
    });
    state[key].sha = res.content.sha;
    state[key].data = newData;
    showStatus(`Збережено в GitHub! GitHub Pages оновиться автоматично за ~25 секунд. (${commitMessage})`, false);
  }

  // Optional direct browser upload to Google Drive via Google Drive API v3
  function connectGoogleDrive() {
    const clientId = localStorage.getItem("heucc_google_client_id") || "";
    if (!clientId) {
      showStatus("Спершу вкажіть Google OAuth Client ID у вкладці «☁ Налаштування Google Диску», або просто вставляйте посилання з Google Диску.", true);
      return;
    }
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      showStatus("Google Identity Services ще завантажується. Спробуйте через 2 секунди.", true);
      return;
    }
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (resp) => {
        if (resp.error) {
          showStatus("Помилка Google Drive авторизації: " + resp.error, true);
          return;
        }
        googleAccessToken = resp.access_token;
        document.getElementById("gdriveAuthStatus").textContent = "✓ Google Диск підключено для прямого завантаження файлів";
        showStatus("Google Диск успішно підключено! Тепер можна завантажувати MP3/M4A/PDF напряму.", false);
      },
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  }

  async function uploadFileToGoogleDrive(file) {
    if (!file) throw new Error("Оберіть файл для завантаження");
    if (!googleAccessToken) {
      throw new Error("Спочатку натисніть «☁ Підключити Google Диск» зверху (або вставте готове посилання з Google Диску).");
    }

    const folderId = localStorage.getItem("heucc_google_folder_id") || "";
    const metadata = { name: file.name, mimeType: file.type || "application/octet-stream" };
    if (folderId) metadata.parents = [folderId];

    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    form.append("file", file);

    const uploadRes = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink", {
      method: "POST",
      headers: { Authorization: `Bearer ${googleAccessToken}` },
      body: form,
    });
    if (!uploadRes.ok) throw new Error("Google Drive upload failed: " + (await uploadRes.text()));
    const uploaded = await uploadRes.json();

    // Make file readable by anyone with the link so parishioners can play audio / open PDF
    await fetch(`https://www.googleapis.com/drive/v3/files/${uploaded.id}/permissions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${googleAccessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role: "reader", type: "anyone" }),
    });

    return {
      id: uploaded.id,
      url: `https://drive.google.com/file/d/${uploaded.id}/view?usp=sharing`,
    };
  }

  function renderAll() {
    // Audio list
    const aEl = document.getElementById("adminAudioList");
    aEl.innerHTML = "";
    state.audio.data.forEach((item) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div>
          <strong style="color:var(--color-brand-primary);">${item.titleUk}</strong>
          <div style="font-size:12px;color:var(--color-text-secondary);">${item.category} · ${item.duration}${item.driveFileId ? " · ☁ Drive ID: " + item.driveFileId.slice(0, 10) + "…" : ""}</div>
        </div>
      `;
      const del = document.createElement("button");
      del.className = "btn-danger";
      del.textContent = "Видалити";
      del.onclick = async () => {
        try {
          const next = state.audio.data.filter((x) => x.id !== item.id);
          await saveJsonFile("audio", "docs/data/audio.json", next, `cms(audio): remove ${item.id}`);
          renderAll();
        } catch (e) { showStatus(e.message, true); }
      };
      row.appendChild(del);
      aEl.appendChild(row);
    });

    // News list
    const nEl = document.getElementById("adminNewsList");
    nEl.innerHTML = "";
    state.news.data.forEach((item) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `
        <div>
          <strong style="color:var(--color-brand-primary);">${item.titleUk}</strong>
          <div style="font-size:12px;color:var(--color-text-secondary);">${item.dateUk}${item.pdfDriveUrl ? " · 📄 PDF на Drive" : ""}</div>
        </div>
      `;
      const del = document.createElement("button");
      del.className = "btn-danger";
      del.textContent = "Видалити";
      del.onclick = async () => {
        try {
          const next = state.news.data.filter((x) => x.id !== item.id);
          await saveJsonFile("news", "docs/data/news.json", next, `cms(news): remove ${item.id}`);
          renderAll();
        } catch (e) { showStatus(e.message, true); }
      };
      row.appendChild(del);
      nEl.appendChild(row);
    });

    // Livestream form & archive
    const lv = state.livestream.data;
    document.getElementById("liveIsLive").checked = Boolean(lv.isLive);
    document.getElementById("liveVideoUrl").value = lv.liveVideoId || "";
    document.getElementById("liveTitleUk").value = lv.liveTitleUk || "";
    document.getElementById("liveTitleEn").value = lv.liveTitleEn || "";
    document.getElementById("driveFolderUrlInput").value = lv.googleDriveFolderUrl || "https://drive.google.com";
    document.getElementById("openDriveBtn").href = lv.googleDriveFolderUrl || "https://drive.google.com";
    document.getElementById("googleClientIdInput").value = localStorage.getItem("heucc_google_client_id") || "";
    document.getElementById("googleFolderIdInput").value = localStorage.getItem("heucc_google_folder_id") || "";

    const arEl = document.getElementById("adminArchiveList");
    arEl.innerHTML = "";
    (lv.archive || []).forEach((v) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `<div><strong>${v.titleUk}</strong><div style="font-size:11px;color:var(--color-text-muted);">${v.id}</div></div>`;
      const del = document.createElement("button");
      del.className = "btn-danger";
      del.textContent = "×";
      del.onclick = async () => {
        try {
          const next = { ...lv, archive: lv.archive.filter((x) => x.id !== v.id) };
          await saveJsonFile("livestream", "docs/data/livestream.json", next, `cms(live): remove archive ${v.id}`);
          renderAll();
        } catch (e) { showStatus(e.message, true); }
      };
      row.appendChild(del);
      arEl.appendChild(row);
    });

    // Calendar list
    const cEl = document.getElementById("adminCalendarList");
    cEl.innerHTML = "";
    state.calendar.data.forEach((ev) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML = `<div><strong>${ev.uk}</strong><div style="font-size:12px;color:var(--color-text-secondary);">${ev.badgeUk}</div></div>`;
      const del = document.createElement("button");
      del.className = "btn-danger";
      del.textContent = "Видалити";
      del.onclick = async () => {
        try {
          const next = state.calendar.data.filter((x) => x.id !== ev.id);
          await saveJsonFile("calendar", "docs/data/calendar.json", next, `cms(calendar): remove ${ev.id}`);
          renderAll();
        } catch (e) { showStatus(e.message, true); }
      };
      row.appendChild(del);
      cEl.appendChild(row);
    });
  }

  async function initSession() {
    try {
      const repoInfo = await ghRequest(`/repos/${OWNER}/${REPO}`);
      if (!repoInfo.permissions || !repoInfo.permissions.push) {
        throw new Error("Токен не має прав запису (Contents: Read & write) у цей репозиторій.");
      }
      const me = await ghRequest("/user").catch(() => ({ login: OWNER }));
      document.getElementById("adminUserTitle").textContent = `Кабінет духовенства · @${me.login}`;

      await Promise.all([
        loadJsonFile("audio", "docs/data/audio.json"),
        loadJsonFile("news", "docs/data/news.json"),
        loadJsonFile("calendar", "docs/data/calendar.json"),
        loadJsonFile("livestream", "docs/data/livestream.json"),
      ]);

      document.getElementById("loginView").style.display = "none";
      document.getElementById("consoleView").style.display = "block";
      document.getElementById("btnLogout").style.display = "inline-flex";
      renderAll();
    } catch (err) {
      sessionStorage.removeItem("heucc_gh_token");
      ghToken = "";
      document.getElementById("loginView").style.display = "block";
      document.getElementById("consoleView").style.display = "none";
      document.getElementById("btnLogout").style.display = "none";
      showStatus("Помилка входу: " + err.message, true);
    }
  }

  // Event listeners
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    ghToken = document.getElementById("ghToken").value.trim();
    sessionStorage.setItem("heucc_gh_token", ghToken);
    document.getElementById("ghToken").value = "";
    await initSession();
  });

  document.getElementById("btnLogout").addEventListener("click", () => {
    sessionStorage.removeItem("heucc_gh_token");
    ghToken = "";
    googleAccessToken = "";
    location.reload();
  });

  document.getElementById("btnRefresh").addEventListener("click", initSession);
  document.getElementById("btnGoogleSignIn").addEventListener("click", connectGoogleDrive);

  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.getAttribute("data-tab")).classList.add("active");
    });
  });

  document.getElementById("btnUploadAudioDrive").addEventListener("click", async () => {
    try {
      const file = document.getElementById("audioDirectFile").files?.[0];
      showStatus("Завантаження аудіо на Google Диск...", false);
      const res = await uploadFileToGoogleDrive(file);
      document.getElementById("audioDriveUrl").value = res.url;
      showStatus("Аудіофайл завантажено на Google Диск! Натисніть «Опублікувати на GitHub Pages».", false);
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("btnUploadPdfDrive").addEventListener("click", async () => {
    try {
      const file = document.getElementById("newsDirectPdf").files?.[0];
      showStatus("Завантаження PDF на Google Диск...", false);
      const res = await uploadFileToGoogleDrive(file);
      document.getElementById("newsPdfDriveUrl").value = res.url;
      showStatus("PDF завантажено на Google Диск! Натисніть «Опублікувати новину».", false);
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("audioForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const driveUrl = String(fd.get("driveUrl") || "").trim();
    const item = {
      id: "audio-" + Date.now(),
      category: String(fd.get("category") || "sermon"),
      duration: String(fd.get("duration") || "05:00"),
      titleUk: String(fd.get("titleUk") || "").trim(),
      titleEn: String(fd.get("titleEn") || "").trim(),
      speakerUk: String(fd.get("speakerUk") || "").trim(),
      speakerEn: String(fd.get("speakerEn") || "").trim(),
      driveFileId: extractDriveFileId(driveUrl),
      driveUrl,
      textUk: String(fd.get("textUk") || ""),
      textEn: String(fd.get("textEn") || ""),
    };
    try {
      const next = [item, ...state.audio.data];
      await saveJsonFile("audio", "docs/data/audio.json", next, `cms(audio): add ${item.titleEn}`);
      e.currentTarget.reset();
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("newsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const item = {
      id: "news-" + Date.now(),
      category: String(fd.get("category") || "announcement"),
      pinned: false,
      dateUk: String(fd.get("dateUk") || "").trim(),
      dateEn: String(fd.get("dateUk") || "").trim(),
      titleUk: String(fd.get("titleUk") || "").trim(),
      titleEn: String(fd.get("titleEn") || "").trim(),
      bodyUk: String(fd.get("bodyUk") || "").trim(),
      bodyEn: String(fd.get("bodyEn") || "").trim(),
      pdfDriveUrl: String(fd.get("pdfDriveUrl") || "").trim(),
      externalUrl: String(fd.get("externalUrl") || "").trim(),
    };
    try {
      const next = [item, ...state.news.data];
      await saveJsonFile("news", "docs/data/news.json", next, `cms(news): publish ${item.titleEn}`);
      e.currentTarget.reset();
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("liveForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next = {
      ...state.livestream.data,
      isLive: document.getElementById("liveIsLive").checked,
      liveVideoId: extractYouTubeId(String(fd.get("liveVideoUrl") || "")),
      liveTitleUk: String(fd.get("liveTitleUk") || "").trim(),
      liveTitleEn: String(fd.get("liveTitleEn") || "").trim(),
    };
    try {
      await saveJsonFile("livestream", "docs/data/livestream.json", next, `cms(live): isLive=${next.isLive}`);
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("archiveForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const id = extractYouTubeId(String(fd.get("videoUrl") || ""));
    const item = {
      id,
      titleUk: String(fd.get("titleUk") || "").trim(),
      titleEn: String(fd.get("titleEn") || "").trim(),
    };
    try {
      const next = {
        ...state.livestream.data,
        archive: [item, ...(state.livestream.data.archive || [])],
      };
      await saveJsonFile("livestream", "docs/data/livestream.json", next, `cms(live): add archive ${id}`);
      e.currentTarget.reset();
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("calendarForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const iso = new Date(String(fd.get("fixedIso") || "")).toISOString();
    const item = {
      id: "ev-" + Date.now(),
      category: String(fd.get("category") || "feast"),
      badgeUk: String(fd.get("badgeUk") || "").trim(),
      badgeEn: String(fd.get("badgeEn") || "").trim(),
      uk: String(fd.get("uk") || "").trim(),
      en: String(fd.get("en") || "").trim(),
      descUk: String(fd.get("descUk") || "").trim(),
      descEn: String(fd.get("descEn") || "").trim(),
      fixedIso: iso,
    };
    try {
      const next = [item, ...state.calendar.data];
      await saveJsonFile("calendar", "docs/data/calendar.json", next, `cms(calendar): add ${item.en}`);
      e.currentTarget.reset();
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  document.getElementById("driveSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const folderUrl = document.getElementById("driveFolderUrlInput").value.trim() || "https://drive.google.com";
    const clientId = document.getElementById("googleClientIdInput").value.trim();
    const folderId = document.getElementById("googleFolderIdInput").value.trim();
    localStorage.setItem("heucc_google_client_id", clientId);
    localStorage.setItem("heucc_google_folder_id", folderId);
    try {
      const next = { ...state.livestream.data, googleDriveFolderUrl: folderUrl };
      await saveJsonFile("livestream", "docs/data/livestream.json", next, "cms(drive): update cathedral Google Drive folder URL");
      renderAll();
    } catch (err) { showStatus(err.message, true); }
  });

  if (ghToken) {
    initSession();
  }
})();
