"use client";

import React, { useEffect, useState } from "react";
import { Download, Headphones, Play } from "lucide-react";
import { apiFetch, formatDuration, type AudioPrayer } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { usePlayer } from "@/lib/player";

const CATEGORIES = [
  { key: "all", uk: "Усі", en: "All" },
  { key: "morning", uk: "Ранкові", en: "Morning" },
  { key: "evening", uk: "Вечірні", en: "Evening" },
  { key: "rosary", uk: "Вервиця", en: "Rosary" },
  { key: "akathist", uk: "Акафісти", en: "Akathists" },
  { key: "confession", uk: "Сповідь", en: "Confession" },
  { key: "sermon", uk: "Проповіді", en: "Homilies" },
];

export default function PrayPage() {
  const { pick, t } = useI18n();
  const { current, playPrayer, offlineIds, saveOffline, setModalOpen } = usePlayer();
  const [prayers, setPrayers] = useState<AudioPrayer[]>([]);
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<AudioPrayer | null>(null);

  useEffect(() => {
    const q = category === "all" ? "" : `?category=${encodeURIComponent(category)}`;
    apiFetch<AudioPrayer[]>(`/api/v1/audio${q}`)
      .then((list) => {
        setPrayers(list);
        if (!selected && list.length > 0) setSelected(list[0]);
      })
      .catch(() => {});
  }, [category]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          {t("Аудіо та текст • У стилі Amen", "Audio & Text • Amen-style Prayer Library")}
        </p>
        <h1 className="font-serif-title text-2xl font-bold text-navy md:text-3xl">
          {t("Молитовник та аудіо-записи УГКЦ", "UGCC Audio & Text Prayer Library")}
        </h1>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategory(c.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              category === c.key
                ? "bg-navy text-white shadow"
                : "border border-borderWarm bg-white text-slate-700 hover:bg-goldMuted"
            }`}
          >
            {t(c.uk, c.en)}
          </button>
        ))}
      </div>

      {/* Two-Column Adaptive Layout (Tablet/Desktop split view) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          {prayers.map((p) => {
            const active = selected?.id === p.id;
            const playingThis = current?.id === p.id;
            return (
              <div
                key={p.id}
                onClick={() => setSelected(p)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  active
                    ? "border-gold bg-white shadow-md"
                    : "border-borderWarm bg-white/80 hover:border-gold/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-goldMuted px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                      {p.category}
                    </span>
                    <h2 className="mt-1.5 font-serif-title text-base font-bold text-navy">
                      {pick(p.title)}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {pick(p.speaker)} · {formatDuration(p.duration_sec)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelected(p);
                      playPrayer(p);
                    }}
                    aria-label={t("Відтворити", "Play")}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                      playingThis ? "bg-gold text-navy" : "bg-navy text-gold"
                    }`}
                  >
                    <Play className="h-4 w-4 translate-x-0.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {prayers.length === 0 && (
            <p className="rounded-xl border border-borderWarm bg-white p-6 text-sm text-slate-500">
              {t("У цій категорії ще немає записів.", "No recordings in this category yet.")}
            </p>
          )}
        </div>

        {/* Right Detail / Text Panel */}
        <section className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm lg:col-span-7">
          {selected ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderWarm pb-4">
                <div>
                  <h2 className="font-serif-title text-xl font-bold text-navy">
                    {pick(selected.title)}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {pick(selected.speaker)} · {formatDuration(selected.duration_sec)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playPrayer(selected);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2 text-xs font-semibold text-white hover:bg-navyLight"
                  >
                    <Headphones className="h-4 w-4 text-goldLight" />
                    {t("Слухати з таймером", "Listen with Sleep Timer")}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveOffline(selected)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold ${
                      offlineIds.includes(selected.id)
                        ? "bg-emerald-100 text-emerald-800"
                        : "border border-borderWarm bg-parchment text-navy hover:bg-elevated"
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {offlineIds.includes(selected.id)
                      ? t("Збережено офлайн", "Saved Offline")
                      : t("Завантажити офлайн", "Save Offline")}
                  </button>
                </div>
              </div>

              <div className="whitespace-pre-line text-base leading-relaxed text-slate-800">
                {pick(selected.text)}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {t("Оберіть молитву зі списку ліворуч.", "Select a prayer from the list.")}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
