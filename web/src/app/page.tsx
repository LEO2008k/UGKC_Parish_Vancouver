"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Calendar, Clock, ExternalLink, Heart, Play, Radio, Sparkles } from "lucide-react";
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
    <div className="space-y-8">
      {/* Live Stream Alert Banner */}
      {live?.is_live && (
        <Link
          href="/live"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-liveRed px-6 py-4 text-white shadow-md transition hover:brightness-105"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-white" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
                {t("Зараз наживо · @HolyEucharistCathedral", "Live Now · @HolyEucharistCathedral")}
              </p>
              <p className="font-serif-title text-xl font-semibold">{pick(live.title)}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-liveRed">
            <Radio className="h-4 w-4" />
            {t("Дивитися", "Watch Live")}
          </span>
        </Link>
      )}

      {/* Editorial Hero inspired by heucc.co/uk */}
      <section className="overflow-hidden rounded-2xl border border-borderWarm bg-gradient-to-br from-navyDark via-navy to-navyLight p-7 text-white shadow-lg md:p-10">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-xl space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-goldLight">
              {t(
                "Українська Греко-Католицька Церква · Британська Колумбія",
                "Ukrainian Catholic Eparchy of New Westminster · BC",
              )}
            </p>
            <h1 className="font-serif-title text-3xl font-semibold leading-tight md:text-4xl">
              {t(
                "Собор Пресвятої Євхаристії, УГКЦ",
                "Holy Eucharist Ukrainian Catholic Cathedral",
              )}
            </h1>
            <p className="text-sm leading-relaxed text-white/80">
              {t(
                "HEUCC — це спільнота віри, що ґрунтується на любові до Бога. 501 4th Avenue, Нью-Вестмінстер.",
                "HEUCC is a community of faith rooted in the love of God. 501 4th Avenue, New Westminster, BC.",
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/live"
                className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:brightness-110"
              >
                <Radio className="h-3.5 w-3.5" />
                {t("YouTube трансляції", "YouTube Streams")}
              </Link>
              <a
                href="https://www.heucc.co/uk/donate"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-white/20"
              >
                <Heart className="h-3.5 w-3.5 text-goldLight" />
                {t("Пожертвувати", "Donate")}
              </a>
            </div>
          </div>

          {upcomingEvent && (
            <div className="rounded-xl border border-white/15 bg-white/10 p-5 backdrop-blur lg:min-w-[300px]">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-goldLight">
                <Clock className="h-3.5 w-3.5" />
                {t("Найближче богослужіння", "Next Liturgical Service")}
              </p>
              <p className="mt-1.5 font-serif-title text-xl font-semibold">
                {pick(upcomingEvent.title)}
              </p>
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

      {/* Weekly Cathedral Liturgical Schedule Strip (exact heucc.co/uk schedule) */}
      <section className="rounded-2xl border border-borderWarm bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderWarm pb-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              {t("ЛІТУРГІЙНИЙ РОЗКЛАД СОБОРУ", "CATHEDRAL LITURGICAL SCHEDULE")}
            </p>
            <h2 className="font-serif-title text-2xl font-semibold text-navy">
              {t("Щотижневі богослужіння · 501 4th Ave", "Weekly Services · 501 4th Ave")}
            </h2>
          </div>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-navy hover:text-gold"
          >
            <Calendar className="h-3.5 w-3.5" />
            {t("Повний календар →", "Full Calendar →")}
          </Link>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-parchment p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy">
              {t("Неділя", "Sundays")}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[#4A4942]">
              <li><strong className="text-navy">8:00</strong> — {t("Недільна Утреня (англ.)", "Sunday Matins (EN)")}</li>
              <li><strong className="text-navy">9:00</strong> — {t("Божественна Літургія (англ.)", "Divine Liturgy (EN)")}</li>
              <li><strong className="text-navy">10:30</strong> — {t("Божественна Літургія (укр.)", "Divine Liturgy (UK)")}</li>
            </ul>
          </div>
          <div className="rounded-xl bg-parchment p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy">
              {t("Щодня (Вт–Сб)", "Daily (Tue–Sat)")}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[#4A4942]">
              <li><strong className="text-navy">8:45</strong> — {t("Божественна Літургія (укр./англ.)", "Divine Liturgy (UK/EN)")}</li>
            </ul>
          </div>
          <div className="rounded-xl bg-parchment p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy">
              {t("Субота", "Saturdays")}
            </p>
            <ul className="mt-2.5 space-y-1.5 text-sm text-[#4A4942]">
              <li><strong className="text-navy">18:00</strong> — {t("Велика Вечірня", "Great Vespers")}</li>
              <li className="pt-1 text-xs">
                <a
                  href="https://www.heucc.co/uk/bulletins"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-navy underline"
                >
                  {t("Актуальний бюлетень", "Weekly Bulletin")}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="rounded-2xl border border-borderWarm bg-white p-8 text-center text-sm text-[#616057]">
          {t("Завантаження даних собору...", "Loading cathedral data...")}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Daily Readings Card */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                {t("Читання дня", "Daily Liturgical Readings")}
              </span>
              {reading && <span className="text-xs text-[#8F8F8F]">{reading.reading_date}</span>}
            </div>

            {reading ? (
              <div className="mt-3 space-y-4">
                <h2 className="font-serif-title text-2xl font-semibold text-navy">
                  {pick(reading.feast)}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-borderWarm bg-parchment p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                      {t("Апостол", "Epistle")}
                    </p>
                    <p className="mt-1 font-medium text-navy">{pick(reading.epistle_ref)}</p>
                  </div>
                  <div className="rounded-xl border border-borderWarm bg-parchment p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                      {t("Євангеліє", "Gospel")}
                    </p>
                    <p className="mt-1 font-medium text-navy">{pick(reading.gospel_ref)}</p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#4A4942]">{pick(reading.reflection)}</p>
              </div>
            ) : null}
          </section>

          {/* Audio Prayers */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-title text-2xl font-semibold text-navy">
                {t("Аудіо-молитви", "Audio Prayers")}
              </h2>
              <Link href="/pray" className="text-xs font-semibold uppercase tracking-wider text-gold hover:underline">
                {t("Усі →", "All →")}
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {prayers.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => playPrayer(p)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-borderWarm bg-parchment/70 p-3 text-left transition hover:border-navy/40 hover:bg-parchment"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy">{pick(p.title)}</p>
                    <p className="truncate text-xs text-[#616057]">
                      {pick(p.speaker)} · {formatDuration(p.duration_sec)}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-goldLight">
                    <Play className="h-4 w-4 translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Latest Cathedral News */}
          <section className="rounded-2xl border border-borderWarm bg-white p-6 lg:col-span-12">
            <div className="flex items-center justify-between border-b border-borderWarm pb-3">
              <h2 className="font-serif-title text-2xl font-semibold text-navy">
                {t("Оголошення та життя парафії", "Parish Life & Announcements")}
              </h2>
              <Link href="/news" className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-navy hover:text-gold">
                <BookOpen className="h-3.5 w-3.5" />
                {t("Усі новини →", "All News →")}
              </Link>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {news.slice(0, 3).map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col justify-between rounded-xl border border-borderWarm bg-parchment/60 p-4"
                >
                  <div>
                    {post.pinned && (
                      <span className="mb-2 inline-block rounded bg-gold px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                        {t("Важливо", "Pinned")}
                      </span>
                    )}
                    <h3 className="font-serif-title text-lg font-semibold text-navy">{pick(post.title)}</h3>
                    <p className="mt-2 line-clamp-3 text-sm text-[#616057]">{pick(post.body)}</p>
                  </div>
                  <p className="mt-4 text-xs text-[#8F8F8F]">{post.author_name}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
