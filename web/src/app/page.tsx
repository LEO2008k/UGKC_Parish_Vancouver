"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Calendar, Clock, Play, Radio, Sparkles } from "lucide-react";
import {
  apiFetch,
  formatDuration,
  type AudioPrayer,
  type DailyReading,
  type LivestreamState,
  type NewsPost,
  type ParishEvent,
} from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { usePlayer } from "@/lib/player";

export default function TodayPage() {
  const { lang, pick, t } = useI18n();
  const { playPrayer } = usePlayer();
  const [reading, setReading] = useState<DailyReading | null>(null);
  const [events, setEvents] = useState<ParishEvent[]>([]);
  const [prayers, setPrayers] = useState<AudioPrayer[]>([]);
  const [news, setNews] = useState<NewsPost[]>([]);
  const [live, setLive] = useState<LivestreamState | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<DailyReading>("/api/v1/daily-readings/today").catch(() => null),
      apiFetch<ParishEvent[]>("/api/v1/events").catch(() => []),
      apiFetch<AudioPrayer[]>("/api/v1/audio").catch(() => []),
      apiFetch<NewsPost[]>("/api/v1/news").catch(() => []),
      apiFetch<LivestreamState>("/api/v1/livestream").catch(() => null),
    ]).then(([r, ev, pr, nw, lv]) => {
      setReading(r);
      setEvents(ev);
      setPrayers(pr);
      setNews(nw);
      setLive(lv);
      setLoading(false);
    });
  }, []);

  const upcomingEvent = events.find((e) => new Date(e.start_time).getTime() >= Date.now()) || events[0];

  return (
    <div className="space-y-6">
      {/* Live Stream Alert Banner */}
      {live?.is_live && (
        <Link
          href="/live"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-liveRed px-5 py-4 text-white shadow-lg transition hover:brightness-110"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-3 w-3 animate-pulse rounded-full bg-white" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-white/90">
                {t("Зараз наживо на YouTube", "Live Now on YouTube")}
              </p>
              <p className="font-serif-title text-lg font-bold">{pick(live.title)}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-liveRed">
            <Radio className="h-4 w-4" />
            {t("Дивитися трансляцію", "Watch Live")}
          </span>
        </Link>
      )}

      {/* Hero Card: Parish Greeting + Next Liturgy */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-navy to-navyLight p-6 text-white shadow-xl md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-goldLight">
              {t("Слава Ісусу Христу!", "Glory to Jesus Christ!")}
            </p>
            <h1 className="font-serif-title text-2xl font-bold md:text-3xl">
              {t("Парафія Покрови Пресвятої Богородиці", "Holy Protection UGCC Parish")}
            </h1>
            <p className="text-sm text-white/80">
              {t(
                "550 W 14th Ave, Ванкувер • Аудіо-молитви, розклад, трансляції та вісник",
                "550 W 14th Ave, Vancouver • Audio prayers, liturgy schedule, live streams & parish news",
              )}
            </p>
          </div>

          {upcomingEvent && (
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur md:min-w-[290px]">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-goldLight">
                <Clock className="h-3.5 w-3.5" />
                {t("Найближче богослужіння", "Next Service")}
              </p>
              <p className="mt-1 font-serif-title text-base font-bold">{pick(upcomingEvent.title)}</p>
              <p className="mt-1 text-xs text-white/80">
                {new Date(upcomingEvent.start_time).toLocaleString(lang === "uk" ? "uk-UA" : "en-CA", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                · {upcomingEvent.liturgical_language}
              </p>
            </div>
          )}
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-borderWarm bg-white p-8 text-center text-sm text-slate-500">
          {t("Завантаження даних парафії...", "Loading parish data...")}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Daily Readings Card (Amen-style) */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-goldMuted px-3 py-1 text-xs font-semibold text-navy">
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                {t("Сьогодні у літургійному календарі", "Today in the Liturgical Calendar")}
              </span>
              {reading && (
                <span className="text-xs font-medium text-slate-500">{reading.reading_date}</span>
              )}
            </div>

            {reading ? (
              <div className="mt-4 space-y-4">
                <h2 className="font-serif-title text-xl font-bold text-navy">{pick(reading.feast)}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-parchment p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      {t("Апостол", "Epistle")}
                    </p>
                    <p className="mt-1 font-semibold text-navy">{pick(reading.epistle_ref)}</p>
                  </div>
                  <div className="rounded-xl bg-parchment p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      {t("Євангеліє", "Gospel")}
                    </p>
                    <p className="mt-1 font-semibold text-navy">{pick(reading.gospel_ref)}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-slate-700">{pick(reading.reflection)}</p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                {t("Читання дня оновлюються.", "Daily readings are being updated.")}
              </p>
            )}
          </section>

          {/* Quick Audio Prayers Carousel */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-title text-lg font-bold text-navy">
                {t("Аудіо-молитви дня", "Daily Audio Prayers")}
              </h2>
              <Link href="/pray" className="text-xs font-semibold text-gold hover:underline">
                {t("Усі молитви →", "All prayers →")}
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {prayers.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => playPrayer(p)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-borderWarm bg-parchment/70 p-3 text-left transition hover:border-gold hover:bg-goldMuted/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">{pick(p.title)}</p>
                    <p className="truncate text-xs text-slate-500">
                      {pick(p.speaker)} · {formatDuration(p.duration_sec)}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-gold">
                    <Play className="h-4 w-4 translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Latest News Preview */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-12">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-title text-lg font-bold text-navy">
                {t("Останні оголошення парафії", "Latest Parish Announcements")}
              </h2>
              <div className="flex gap-4 text-xs font-semibold">
                <Link href="/calendar" className="inline-flex items-center gap-1 text-navy hover:underline">
                  <Calendar className="h-3.5 w-3.5 text-gold" />
                  {t("Розклад", "Schedule")}
                </Link>
                <Link href="/news" className="inline-flex items-center gap-1 text-gold hover:underline">
                  <BookOpen className="h-3.5 w-3.5" />
                  {t("Усі новини →", "All news →")}
                </Link>
              </div>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {news.slice(0, 3).map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-xl border border-borderWarm bg-parchment/50 p-4"
                >
                  <div>
                    {post.pinned && (
                      <span className="mb-2 inline-block rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                        {t("Важливо", "Pinned")}
                      </span>
                    )}
                    <h3 className="font-serif-title text-base font-bold text-navy">{pick(post.title)}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600">{pick(post.body)}</p>
                  </div>
                  <p className="mt-4 text-xs text-slate-400">{post.author_name}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
