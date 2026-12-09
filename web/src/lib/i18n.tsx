"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { BilingualText, Lang } from "./api";

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  pick: (b?: BilingualText | null) => string;
  t: (uk: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("uk");

  useEffect(() => {
    const saved = window.localStorage.getItem("ugcc_lang");
    if (saved === "uk" || saved === "en") setLangState(saved);
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    window.localStorage.setItem("ugcc_lang", next);
  };

  const toggleLang = () => setLang(lang === "uk" ? "en" : "uk");
  const pick = (b?: BilingualText | null) => (b ? b[lang] || b.uk || b.en : "");
  const t = (uk: string, en: string) => (lang === "uk" ? uk : en);

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, pick, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
