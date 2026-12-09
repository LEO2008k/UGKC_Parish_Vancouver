"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  CalendarPlus,
  Headphones,
  LogOut,
  Newspaper,
  Radio,
  ShieldCheck,
  Trash2,
  UploadCloud,
  Users,
} from "lucide-react";
import {
  apiFetch,
  apiUrl,
  type AudioPrayer,
  type AuthUser,
  type LivestreamState,
  type NewsPost,
  type NotificationLog,
  type ParishEvent,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type Tab = "audio" | "news" | "live" | "calendar" | "notifications" | "users";

export default function AdminPage() {
  const { pick, t } = useI18n();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginInput, setLoginInput] = useState("admin");
  const [password, setPassword] = useState("PokrovaAdmin2026!");
  const [authError, setAuthError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [tab, setTab] = useState<Tab>("audio");

  const [audioList, setAudioList] = useState<AudioPrayer[]>([]);
  const [newsList, setNewsList] = useState<NewsPost[]>([]);
  const [eventsList, setEventsList] = useState<ParishEvent[]>([]);
  const [liveState, setLiveState] = useState<LivestreamState | null>(null);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [usersList, setUsersList] = useState<AuthUser[]>([]);

  // Audio upload form state
  const [audioFileUk, setAudioFileUk] = useState<File | null>(null);
  const [audioFileEn, setAudioFileEn] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const authHeaders = (tok: string): HeadersInit => ({ Authorization: `Bearer ${tok}` });

  const refreshAll = async (tok: string) => {
    const [a, n, e, l, nt, us] = await Promise.all([
      apiFetch<AudioPrayer[]>("/api/v1/audio"),
      apiFetch<NewsPost[]>("/api/v1/news"),
      apiFetch<ParishEvent[]>("/api/v1/events"),
      apiFetch<LivestreamState>("/api/v1/livestream"),
      apiFetch<NotificationLog[]>("/api/v1/notifications", { headers: authHeaders(tok) }).catch(
        () => [],
      ),
      apiFetch<AuthUser[]>("/api/v1/auth/users", { headers: authHeaders(tok) }).catch(() => []),
    ]);
    setAudioList(a);
    setNewsList(n);
    setEventsList(e);
    setLiveState(l);
    setNotifications(nt);
    setUsersList(us);
  };

  useEffect(() => {
    const saved = window.localStorage.getItem("ugcc_admin_token");
    if (!saved) return;
    apiFetch<AuthUser>("/api/v1/auth/me", { headers: authHeaders(saved) })
      .then((u) => {
        setToken(saved);
        setUser(u);
        return refreshAll(saved);
      })
      .catch(() => window.localStorage.removeItem("ugcc_admin_token"));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      const res = await apiFetch<{ access_token: string; user: AuthUser }>("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: loginInput, password }),
      });
      if (res.user.role !== "admin" && res.user.role !== "priest") {
        setAuthError(t("Доступ до адмін-панелі лише для ролей Admin / Priest", "Admin or Priest role required"));
        return;
      }
      window.localStorage.setItem("ugcc_admin_token", res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      await refreshAll(res.access_token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    }
  };

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      await apiFetch("/api/v1/auth/users", {
        method: "POST",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          username: String(fd.get("username") || ""),
          email: String(fd.get("email") || ""),
          full_name: String(fd.get("full_name") || ""),
          password: String(fd.get("password") || ""),
          role: String(fd.get("role") || "priest"),
        }),
      });
      form.reset();
      setStatusMsg(t("Користувача створено!", "User account created!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem("ugcc_admin_token");
    setToken(null);
    setUser(null);
  };

  const handleAudioSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setStatusMsg("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (audioFileUk) fd.set("audio_file_uk", audioFileUk);
    if (audioFileEn) fd.set("audio_file_en", audioFileEn);
    try {
      const res = await fetch(apiUrl("/api/v1/audio"), {
        method: "POST",
        headers: authHeaders(token),
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      form.reset();
      setAudioFileUk(null);
      setAudioFileEn(null);
      setStatusMsg(t("Аудіо-молитву успішно опубліковано!", "Audio prayer published successfully!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleNewsSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setStatusMsg("");
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch(apiUrl("/api/v1/news"), {
        method: "POST",
        headers: authHeaders(token),
        body: fd,
      });
      if (!res.ok) throw new Error(await res.text());
      form.reset();
      setStatusMsg(t("Оголошення опубліковано!", "Announcement published!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleLiveUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    const fd = new FormData(e.currentTarget);
    try {
      await apiFetch("/api/v1/livestream", {
        method: "PUT",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          is_live: fd.get("is_live") === "on",
          youtube_url: String(fd.get("youtube_url") || ""),
          channel_url: String(fd.get("channel_url") || ""),
          title_uk: String(fd.get("title_uk") || ""),
          title_en: String(fd.get("title_en") || ""),
          send_notification: fd.get("send_notification") === "on",
        }),
      });
      setStatusMsg(t("Статус трансляції оновлено!", "Livestream settings updated!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleEventSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const startRaw = String(fd.get("start_time") || "");
    try {
      await apiFetch("/api/v1/events", {
        method: "POST",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          title_uk: String(fd.get("title_uk") || ""),
          title_en: String(fd.get("title_en") || ""),
          description_uk: String(fd.get("description_uk") || ""),
          description_en: String(fd.get("description_en") || ""),
          start_time: new Date(startRaw).toISOString(),
          category: String(fd.get("category") || "liturgy"),
          liturgical_language: String(fd.get("liturgical_language") || "UKR / ENG"),
          is_feast: fd.get("is_feast") === "on",
        }),
      });
      form.reset();
      setStatusMsg(t("Подію додано до календаря!", "Event added to schedule!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleBroadcast = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      await apiFetch("/api/v1/notifications", {
        method: "POST",
        headers: { ...authHeaders(token), "Content-Type": "application/json" },
        body: JSON.stringify({
          title_uk: String(fd.get("title_uk") || ""),
          title_en: String(fd.get("title_en") || ""),
          body_uk: String(fd.get("body_uk") || ""),
          body_en: String(fd.get("body_en") || ""),
          target_topic: String(fd.get("target_topic") || "all"),
        }),
      });
      form.reset();
      setStatusMsg(t("Push-сповіщення надіслано!", "Push announcement dispatched!"));
      await refreshAll(token);
    } catch (err) {
      setStatusMsg(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  if (!token || !user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-borderWarm bg-white p-8 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-gold">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-serif-title text-xl font-bold text-navy">
              {t("Адмін-панель священнослужителя", "Clergy Admin Console")}
            </h1>
            <p className="text-xs text-slate-500">
              {t("Role-Based Auth (Admin / Priest)", "Role-Based Auth (Admin / Priest)")}
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              {t("Логін або Email", "Username or Email")}
            </label>
            <input
              type="text"
              required
              value={loginInput}
              onChange={(e) => setLoginInput(e.target.value)}
              placeholder="admin / priest / priest@ugccvancouver.ca"
              className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">
              {t("Пароль", "Password")}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-borderWarm bg-parchment px-3.5 py-2.5 text-sm"
            />
          </div>
          {authError && <p className="text-xs font-semibold text-liveRed">{authError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-navy py-3 text-sm font-semibold text-white hover:bg-navyLight"
          >
            {t("Увійти в кабінет", "Sign In")}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-navy p-5 text-white">
        <div>
          <p className="text-xs uppercase tracking-widest text-goldLight">
            {user.role.toUpperCase()} · {user.email}
          </p>
          <h1 className="font-serif-title text-2xl font-bold">{user.full_name}</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" />
          {t("Вийти", "Sign Out")}
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-gold bg-goldMuted px-4 py-3 text-sm font-semibold text-navy">
          {statusMsg}
        </div>
      )}

      {/* Admin Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["audio", Headphones, "Аудіо-молитви", "Audio Uploads"],
            ["news", Newspaper, "Новини / PDF", "News / PDF"],
            ["live", Radio, "YouTube Наживо", "YouTube Live"],
            ["calendar", CalendarPlus, "Календар", "Schedule"],
            ["notifications", Bell, "Push-розсилка", "Push Alerts"],
            ...(user.role === "admin" ? ([["users", Users, "Користувачі", "Users"]] as const) : []),
          ] as const
        ).map(([key, Icon, uk, en]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === key
                ? "bg-navy text-white shadow"
                : "border border-borderWarm bg-white text-slate-700 hover:bg-goldMuted"
            }`}
          >
            <Icon className="h-4 w-4 text-gold" />
            {t(uk, en)}
          </button>
        ))}
      </div>

      {/* TAB 1: AUDIO UPLOAD */}
      {tab === "audio" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAudioSubmit}
            className="space-y-4 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6"
          >
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Завантажити аудіо-молитву або проповідь", "Upload Audio Prayer or Homily")}
            </h2>

            {/* Drag and Drop zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) setAudioFileUk(file);
              }}
              className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
                dragActive ? "border-gold bg-goldMuted" : "border-borderWarm bg-parchment/70"
              }`}
            >
              <UploadCloud className="mx-auto h-8 w-8 text-gold" />
              <p className="mt-2 text-xs font-semibold text-navy">
                {audioFileUk
                  ? `UK: ${audioFileUk.name}`
                  : t(
                      "Перетягніть .mp3 / .m4a / .wav сюди або оберіть файл нижче",
                      "Drag & drop .mp3 / .m4a / .wav here or choose files below",
                    )}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="cursor-pointer rounded-lg border border-borderWarm bg-white px-3 py-2 text-xs font-medium text-navy">
                  {t("Файл УКР", "UK Audio File")}
                  <input
                    type="file"
                    accept=".mp3,.m4a,.wav,.ogg,.aac"
                    className="hidden"
                    onChange={(e) => setAudioFileUk(e.target.files?.[0] || null)}
                  />
                </label>
                <label className="cursor-pointer rounded-lg border border-borderWarm bg-white px-3 py-2 text-xs font-medium text-navy">
                  {audioFileEn ? `EN: ${audioFileEn.name}` : t("Файл ENG (опц.)", "EN Audio (opt.)")}
                  <input
                    type="file"
                    accept=".mp3,.m4a,.wav,.ogg,.aac"
                    className="hidden"
                    onChange={(e) => setAudioFileEn(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                name="category"
                defaultValue="sermon"
                className="rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
              >
                <option value="morning">morning / Ранкові</option>
                <option value="evening">evening / Вечірні</option>
                <option value="rosary">rosary / Вервиця</option>
                <option value="akathist">akathist / Акафіст</option>
                <option value="confession">confession / Сповідь</option>
                <option value="sermon">sermon / Проповідь</option>
              </select>
              <input
                name="duration_sec"
                type="number"
                defaultValue={300}
                placeholder="Duration (sec)"
                className="rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
              />
            </div>

            <input
              name="title_uk"
              required
              placeholder={t("Назва українською", "Ukrainian Title")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="title_en"
              required
              placeholder="English Title"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="text_uk"
              rows={3}
              placeholder={t("Текст молитви (УКР)", "Prayer Text (UK)")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="text_en"
              rows={3}
              placeholder="Prayer Text (EN)"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input type="checkbox" name="send_notification" value="true" />
              {t("Надіслати push-сповіщення парафіянам", "Notify parishioners via push")}
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-navy py-2.5 text-sm font-semibold text-white hover:bg-navyLight"
            >
              {t("Опублікувати аудіо", "Publish Audio")}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Опубліковані аудіо-записи", "Published Audio Items")} ({audioList.length})
            </h2>
            {audioList.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-borderWarm bg-parchment/60 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-navy">{pick(a.title)}</p>
                  <p className="text-xs text-slate-500">
                    {a.category} · {a.audio_url.uk || "text-only"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/v1/audio/${a.id}`, {
                      method: "DELETE",
                      headers: authHeaders(token),
                    });
                    await refreshAll(token);
                  }}
                  className="rounded-lg p-2 text-liveRed hover:bg-red-50"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: NEWS & PDF */}
      {tab === "news" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleNewsSubmit}
            className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6"
          >
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Опублікувати новину / PDF-вісник", "Publish News / PDF Bulletin")}
            </h2>
            <input
              name="title_uk"
              required
              placeholder={t("Заголовок УКР", "Ukrainian Headline")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="title_en"
              required
              placeholder="English Headline"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="body_uk"
              required
              rows={4}
              placeholder={t("Текст новини УКР", "Ukrainian Body")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="body_en"
              required
              rows={4}
              placeholder="English Body"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              type="file"
              name="pdf_file"
              accept=".pdf"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="pinned" value="true" />
                {t("Закріпити зверху", "Pin to top")}
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="send_notification" value="true" />
                {t("Надіслати push", "Send push alert")}
              </label>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-navy py-2.5 text-sm font-semibold text-white"
            >
              {t("Опублікувати", "Publish News")}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Новини парафії", "Parish News")} ({newsList.length})
            </h2>
            {newsList.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-borderWarm bg-parchment/60 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-navy">{pick(n.title)}</p>
                  <p className="text-xs text-slate-500">{n.author_name}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/v1/news/${n.id}`, {
                      method: "DELETE",
                      headers: authHeaders(token),
                    });
                    await refreshAll(token);
                  }}
                  className="rounded-lg p-2 text-liveRed hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: YOUTUBE LIVESTREAM */}
      {tab === "live" && liveState && (
        <form
          onSubmit={handleLiveUpdate}
          className="max-w-2xl space-y-4 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm"
        >
          <h2 className="font-serif-title text-lg font-bold text-navy">
            {t("Керування YouTube-трансляцією", "YouTube Livestream Controls")}
          </h2>

          <label className="flex items-center justify-between rounded-xl border border-borderWarm bg-parchment p-4">
            <span className="text-sm font-bold text-navy">
              {t("Перемикач «Зараз наживо» (підсвічує банер на всіх пристроях)", "Live Now Toggle (highlights banner on all clients)")}
            </span>
            <input
              type="checkbox"
              name="is_live"
              defaultChecked={liveState.is_live}
              className="h-5 w-5 accent-[#C62828]"
            />
          </label>

          <input
            name="youtube_url"
            defaultValue={liveState.youtube_url}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
          />
          <input
            name="channel_url"
            defaultValue={liveState.channel_url}
            placeholder="https://www.youtube.com/@stmarysbc"
            className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
          />
          <input
            name="title_uk"
            defaultValue={liveState.title.uk}
            placeholder="Назва трансляції УКР"
            className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
          />
          <input
            name="title_en"
            defaultValue={liveState.title.en}
            placeholder="Livestream Title EN"
            className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="send_notification" />
            {t("Розіслати сповіщення про початок трансляції", "Send push alert when going live")}
          </label>
          <button
            type="submit"
            className="rounded-xl bg-navy px-6 py-2.5 text-sm font-semibold text-white"
          >
            {t("Зберегти трансляцію", "Save Livestream")}
          </button>
        </form>
      )}

      {/* TAB 4: CALENDAR */}
      {tab === "calendar" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleEventSubmit}
            className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6"
          >
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Додати богослужіння / свято", "Add Service / Feast")}
            </h2>
            <input
              name="title_uk"
              required
              placeholder="Назва УКР"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="title_en"
              required
              placeholder="Title EN"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="start_time"
              type="datetime-local"
              required
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                name="category"
                defaultValue="liturgy"
                className="rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
              >
                <option value="liturgy">liturgy</option>
                <option value="feast">feast</option>
                <option value="community">community</option>
              </select>
              <input
                name="liturgical_language"
                defaultValue="UKR / ENG"
                className="rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
              />
            </div>
            <textarea
              name="description_uk"
              rows={2}
              placeholder="Опис УКР"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="description_en"
              rows={2}
              placeholder="Description EN"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" name="is_feast" />
              {t("Велике свято (виділити золотим)", "Major Feast Day")}
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-navy py-2.5 text-sm font-semibold text-white"
            >
              {t("Додати в розклад", "Add to Schedule")}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Заплановані події", "Scheduled Events")} ({eventsList.length})
            </h2>
            {eventsList.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-borderWarm bg-parchment/60 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-navy">{pick(ev.title)}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(ev.start_time).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/v1/events/${ev.id}`, {
                      method: "DELETE",
                      headers: authHeaders(token),
                    });
                    await refreshAll(token);
                  }}
                  className="rounded-lg p-2 text-liveRed hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: PUSH NOTIFICATIONS */}
      {tab === "notifications" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleBroadcast}
            className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6"
          >
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Надіслати push-сповіщення (APNs / FCM)", "Send Push Notification (APNs / FCM)")}
            </h2>
            <input
              name="title_uk"
              required
              placeholder="Заголовок УКР"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="title_en"
              required
              placeholder="Title EN"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="body_uk"
              rows={3}
              placeholder="Текст повідомлення УКР"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <textarea
              name="body_en"
              rows={3}
              placeholder="Message EN"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-navy py-2.5 text-sm font-semibold text-white"
            >
              {t("Надіслати парафіянам", "Broadcast Notification")}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Історія розсилок", "Broadcast History")} ({notifications.length})
            </h2>
            {notifications.map((nt) => (
              <div key={nt.id} className="rounded-xl border border-borderWarm bg-parchment/60 p-3">
                <p className="text-sm font-bold text-navy">{pick(nt.title)}</p>
                <p className="text-xs text-slate-600">{pick(nt.body)}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {nt.sent_by} · {nt.target_topic} · {nt.recipient_count} devices
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* TAB 6: USERS (ADMIN ONLY) */}
      {tab === "users" && user.role === "admin" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateUser}
            className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6"
          >
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Створити обліковий запис (логін + пароль)", "Create User Account (Login + Password)")}
            </h2>
            <input
              name="username"
              required
              placeholder={t("Логін (напр. father_ivan)", "Username (e.g. father_ivan)")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="email"
              type="email"
              required
              placeholder="Email"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="full_name"
              required
              placeholder={t("Повне ім’я", "Full Name")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <input
              name="password"
              type="password"
              required
              minLength={6}
              placeholder={t("Пароль (мін. 6 символів)", "Password (min 6 chars)")}
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            />
            <select
              name="role"
              defaultValue="priest"
              className="w-full rounded-xl border border-borderWarm bg-parchment px-3 py-2 text-sm"
            >
              <option value="priest">priest (Священнослужитель / Редактор)</option>
              <option value="admin">admin (Повний доступ)</option>
              <option value="member">member (Парафіянин)</option>
            </select>
            <button
              type="submit"
              className="w-full rounded-xl bg-navy py-2.5 text-sm font-semibold text-white"
            >
              {t("Створити користувача", "Create Account")}
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-6">
            <h2 className="font-serif-title text-lg font-bold text-navy">
              {t("Зареєстровані користувачі", "Registered Accounts")} ({usersList.length})
            </h2>
            {usersList.map((u) => (
              <div key={u.id} className="rounded-xl border border-borderWarm bg-parchment/60 p-3">
                <p className="text-sm font-bold text-navy">
                  @{u.username} · {u.full_name}
                </p>
                <p className="text-xs text-slate-500">
                  {u.email} · <span className="font-bold uppercase text-gold">{u.role}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
