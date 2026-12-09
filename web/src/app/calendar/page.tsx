"use client";

import React, { useEffect, useState } from "react";
import { CalendarPlus, MapPin, Sparkles } from "lucide-react";
import { apiFetch, apiUrl, type ParishEvent } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function CalendarPage() {
  const { lang, pick, t } = useI18n();
  const [events, setEvents] = useState<ParishEvent[]>([]);
  const [filter, setFilter] = useState<"all" | "feast" | "liturgy" | "community">("all");

  useEffect(() => {
    const query =
      filter === "all"
        ? ""
        : filter === "feast"
          ? "?feasts_only=true"
          : `?category=${encodeURIComponent(filter)}`;
    apiFetch<ParishEvent[]>(`/api/v1/events${query}`)
      .then(setEvents)
      .catch(() => {});
  }, [filter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          {t("Розклад 2026–2027 • Експорт .ics", "2026–2027 Schedule • .ics Export")}
        </p>
        <h1 className="font-serif-title text-2xl font-bold text-navy md:text-3xl">
          {t("Літургійний календар та розклад", "Liturgical Calendar & Parish Schedule")}
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Усі події", "All Services"],
            ["feast", "Великі свята", "Major Feasts"],
            ["liturgy", "Літургії", "Liturgies"],
            ["community", "Спільнота", "Community"],
          ] as const
        ).map(([k, uk, en]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === k
                ? "bg-navy text-white shadow"
                : "border border-borderWarm bg-white text-slate-700 hover:bg-goldMuted"
            }`}
          >
            {t(uk, en)}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {events.map((ev) => {
          const dt = new Date(ev.start_time);
          return (
            <article
              key={ev.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-borderWarm bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl py-2.5 text-center ${
                    ev.is_feast ? "bg-gold text-navy" : "bg-navy text-white"
                  }`}
                >
                  <span className="text-[11px] font-bold uppercase">
                    {dt.toLocaleDateString(lang === "uk" ? "uk-UA" : "en-CA", { month: "short" })}
                  </span>
                  <span className="font-serif-title text-2xl font-bold leading-none">
                    {dt.getDate()}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.is_feast && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-goldMuted px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                        <Sparkles className="h-3 w-3 text-gold" />
                        {t("Свято", "Feast")}
                      </span>
                    )}
                    <span className="rounded-full bg-parchment px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {ev.liturgical_language}
                    </span>
                    <span className="text-xs font-semibold text-navy">
                      {dt.toLocaleTimeString(lang === "uk" ? "uk-UA" : "en-CA", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <h2 className="mt-1 font-serif-title text-lg font-bold text-navy">
                    {pick(ev.title)}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{pick(ev.description)}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-gold" />
                    {ev.location}
                  </p>
                </div>
              </div>

              <a
                href={apiUrl(`/api/v1/events/${ev.id}/ics`)}
                download
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-borderWarm bg-parchment px-4 py-2 text-xs font-semibold text-navy transition hover:border-gold hover:bg-goldMuted"
              >
                <CalendarPlus className="h-4 w-4 text-gold" />
                {t("У календар (.ics)", "Add to Calendar (.ics)")}
              </a>
            </article>
          );
        })}
      </div>
    </div>
  );
}
