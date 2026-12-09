"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiUrl, type AudioPrayer } from "./api";
import { useI18n } from "./i18n";

interface PlayerContextValue {
  current: AudioPrayer | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  sleepMinutesLeft: number | null;
  offlineIds: string[];
  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
  playPrayer: (prayer: AudioPrayer) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  saveOffline: (prayer: AudioPrayer) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<AudioPrayer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [offlineIds, setOfflineIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onMeta = () => setDuration(audio.duration || 0);
    const onEnd = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("ended", onEnd);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    try {
      const saved = JSON.parse(window.localStorage.getItem("ugcc_offline_audio") || "[]");
      if (Array.isArray(saved)) setOfflineIds(saved);
    } catch {
      // ignore
    }

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("ended", onEnd);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
    };
  }, []);

  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    if (sleepMinutesLeft <= 0) {
      audioRef.current?.pause();
      setSleepMinutesLeft(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setSleepMinutesLeft((m) => (m === null ? null : m - 1));
    }, 60_000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutesLeft]);

  const playPrayer = useCallback(
    (prayer: AudioPrayer) => {
      const audio = audioRef.current;
      if (!audio) return;
      const src = prayer.audio_url[lang] || prayer.audio_url.uk || prayer.audio_url.en;
      setCurrent(prayer);
      if (!src) {
        setModalOpen(true);
        return;
      }
      const resolved = apiUrl(src);
      if (audio.src !== new URL(resolved, window.location.origin).href) {
        audio.src = resolved;
      }
      audio.play().catch(() => {
        setIsPlaying(false);
      });

      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: prayer.title[lang] || prayer.title.uk,
          artist: prayer.speaker[lang] || prayer.speaker.uk,
          album: "Holy Protection UGCC Vancouver",
        });
      }
    },
    [lang],
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      setCurrentTime(seconds);
    }
  }, []);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setSleepMinutesLeft(minutes);
  }, []);

  const saveOffline = useCallback(
    async (prayer: AudioPrayer) => {
      const src = prayer.audio_url[lang] || prayer.audio_url.uk || prayer.audio_url.en;
      if (src && "caches" in window) {
        const cache = await caches.open("ugcc-parish-audio-v1");
        await cache.add(apiUrl(src));
      }
      setOfflineIds((prev) => {
        const next = Array.from(new Set([...prev, prayer.id]));
        window.localStorage.setItem("ugcc_offline_audio", JSON.stringify(next));
        return next;
      });
    },
    [lang],
  );

  return (
    <PlayerContext.Provider
      value={{
        current,
        isPlaying,
        currentTime,
        duration,
        sleepMinutesLeft,
        offlineIds,
        modalOpen,
        setModalOpen,
        playPrayer,
        togglePlay,
        seek,
        setSleepTimer,
        saveOffline,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
