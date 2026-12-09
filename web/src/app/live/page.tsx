"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, Radio, Video } from "lucide-react";
import { apiFetch, type LivestreamState } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function LivePage() {
  const { lang, pick, t } = useI18n();
  const [live, setLive] = useState<LivestreamState | null>(null);
  const [activeEmbedId, setActiveEmbedId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState<string>("");

  useEffect(() => {
    apiFetch<LivestreamState>("/api/v1/livestream")
      .then((data) => {
        setLive(data);
        setActiveEmbedId(data.youtube_embed_id);
        setActiveTitle(data.title[lang] || data.title.uk);
      })
      .catch(() => {});
  }, [lang]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">
            YouTube Live & Archive
          </p>
          <h1 className="font-serif-title text-2xl font-bold text-navy md:text-3xl">
            {t("Прямі трансляції богослужінь", "Parish Live Streams")}
          </h1>
        </div>
        {live && (
          <a
            href={live.channel_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-borderWarm bg-white px-4 py-2 text-xs font-semibold text-navy hover:bg-goldMuted"
          >
            <ExternalLink className="h-3.5 w-3.5 text-gold" />
            {t("Канал YouTube", "YouTube Channel")}
          </a>
        )}
      </div>

      {/* Main Video Player */}
      <section className="overflow-hidden rounded-3xl border border-borderWarm bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borderWarm bg-navy px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                live?.is_live ? "bg-liveRed text-white" : "bg-white/15 text-white/80"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              {live?.is_live ? t("Зараз наживо", "Live Now") : t("Офлайн / Запис", "Offline / Replay")}
            </span>
            <h2 className="font-serif-title text-base font-bold">{activeTitle || pick(live?.title)}</h2>
          </div>
        </div>

        <div className="aspect-video w-full bg-slate-950">
          {activeEmbedId ? (
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${activeEmbedId}?rel=0`}
              title={activeTitle || "Parish Livestream"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-white/70">
              {t(
                "Трансляція ще не налаштована в адмін-панелі.",
                "Livestream URL has not been configured yet in the admin panel.",
              )}
            </div>
          )}
        </div>
      </section>

      {/* Archive */}
      <section className="space-y-3">
        <h2 className="font-serif-title text-lg font-bold text-navy">
          {t("Архів Літургій та проповідей", "Archive of Liturgies & Homilies")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {live?.archive.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveEmbedId(item.youtube_embed_id);
                setActiveTitle(pick(item.title));
              }}
              className="flex items-start gap-4 rounded-2xl border border-borderWarm bg-white p-4 text-left transition hover:border-gold hover:shadow"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy text-gold">
                <Video className="h-5 w-5" />
              </span>
              <div>
                <p className="font-serif-title text-sm font-bold text-navy">{pick(item.title)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(item.recorded_at).toLocaleDateString(lang === "uk" ? "uk-UA" : "en-CA", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
