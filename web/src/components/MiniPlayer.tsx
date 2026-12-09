"use client";

import React, { useEffect, useRef } from "react";
import { Download, Moon, Pause, Play, X } from "lucide-react";
import { formatDuration } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { usePlayer } from "@/lib/player";

export function MiniPlayer() {
  const { pick, t } = useI18n();
  const {
    current,
    isPlaying,
    currentTime,
    duration,
    sleepMinutesLeft,
    offlineIds,
    modalOpen,
    setModalOpen,
    togglePlay,
    seek,
    setSleepTimer,
    saveOffline,
  } = usePlayer();

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (modalOpen && !el.open) el.showModal();
    if (!modalOpen && el.open) el.close();
  }, [modalOpen]);

  if (!current) return null;
  const total = duration || current.duration_sec;
  const isOffline = offlineIds.includes(current.id);

  return (
    <>
      <div className="fixed bottom-16 left-0 right-0 z-40 border-t border-borderWarm bg-navy text-white shadow-xl md:bottom-0 md:left-72">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold">
              ✝
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{pick(current.title)}</p>
              <p className="truncate text-xs text-white/70">
                {pick(current.speaker)} · {formatDuration(currentTime)} / {formatDuration(total)}
                {sleepMinutesLeft ? ` · 🌙 ${sleepMinutesLeft}m` : ""}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? t("Пауза", "Pause") : t("Відтворити", "Play")}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-navy transition hover:bg-goldLight"
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setModalOpen(false)}
        className="w-full max-w-2xl rounded-2xl border border-borderWarm bg-parchment p-0 text-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-borderWarm bg-navy px-6 py-4 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-goldLight">{current.category}</p>
            <h2 className="font-serif-title text-lg font-bold">{pick(current.title)}</h2>
            <p className="text-xs text-white/75">{pick(current.speaker)}</p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label={t("Закрити", "Close")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="rounded-xl border border-borderWarm bg-white p-4">
            <input
              type="range"
              min={0}
              max={total || 100}
              value={Math.min(currentTime, total || 100)}
              onChange={(e) => seek(Number(e.target.value))}
              className="w-full accent-[#132C52]"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(total)}</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-navyLight"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? t("Пауза", "Pause") : t("Слухати молитву", "Play Prayer")}
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                <Moon className="h-4 w-4 text-navy" />
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSleepTimer(sleepMinutesLeft === m ? null : m)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      sleepMinutesLeft === m
                        ? "bg-gold text-navy"
                        : "border border-borderWarm bg-parchment text-slate-700 hover:bg-elevated"
                    }`}
                  >
                    {m} {t("хв", "min")}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => saveOffline(current)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${
                    isOffline
                      ? "bg-emerald-100 text-emerald-800"
                      : "border border-borderWarm bg-parchment text-navy hover:bg-elevated"
                  }`}
                >
                  <Download className="h-3.5 w-3.5" />
                  {isOffline ? t("Офлайн готово", "Saved Offline") : t("Офлайн", "Offline")}
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-borderWarm bg-white p-5">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold">
              {t("Текст молитви", "Prayer Text")}
            </h3>
            <p className="whitespace-pre-line text-base leading-relaxed text-slate-800">
              {pick(current.text)}
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}
