"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Calendar,
  Heart,
  Home,
  LogIn,
  Newspaper,
  Radio,
  ShieldCheck,
  Languages,
} from "lucide-react";
import { apiFetch, type LivestreamState } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { MiniPlayer } from "./MiniPlayer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { lang, toggleLang, t } = useI18n();
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    apiFetch<LivestreamState>("/api/v1/livestream")
      .then((s) => setIsLive(Boolean(s.is_live)))
      .catch(() => {});
  }, [pathname]);

  const navItems = [
    { href: "/", label: t("Сьогодні", "Today"), icon: Home },
    { href: "/pray", label: t("Молитви", "Pray"), icon: BookOpen },
    { href: "/rosary", label: t("Вервиця", "Rosary"), icon: Heart },
    { href: "/live", label: t("Наживо", "Live"), icon: Radio, liveDot: isLive },
    { href: "/calendar", label: t("Календар", "Calendar"), icon: Calendar },
    { href: "/news", label: t("Новини", "News"), icon: Newspaper },
  ];

  return (
    <div className="min-h-screen bg-parchment text-[#202020]">
      {/* Desktop / Tablet Sidebar — Refined HEUCC Editorial Cathedral Aesthetic */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-borderWarm bg-white md:flex">
        <div className="border-b border-borderWarm px-6 py-7">
          <Link href="/" className="block">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-gold/40 bg-navy text-xl text-goldLight shadow-sm">
                ☦
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                  HEUCC · NEW WESTMINSTER
                </p>
                <p className="font-serif-title text-lg font-semibold leading-tight text-navy">
                  {t("Собор Пресвятої Євхаристії", "Holy Eucharist Cathedral")}
                </p>
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-4 py-5" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-lg px-4 py-3 text-[13px] font-medium tracking-wide transition ${
                  active
                    ? "bg-navy text-white shadow-sm"
                    : "text-[#4A4942] hover:bg-parchment hover:text-navy"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? "text-goldLight" : "text-navy/70"}`} />
                  {item.label}
                </span>
                {item.liveDot && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-liveRed px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    LIVE
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-borderWarm bg-parchment/50 p-4">
          <a
            href="https://www.heucc.co/uk/donate"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:brightness-105"
          >
            <Heart className="h-3.5 w-3.5" />
            {t("Пожертвувати", "Donate Now")}
          </a>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link
              href="/login"
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                pathname.startsWith("/login")
                  ? "border-navy bg-navy text-white"
                  : "border-borderWarm bg-white text-navy hover:bg-parchment"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              {t("Вхід", "Sign In")}
            </Link>
            <Link
              href="/admin"
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                pathname.startsWith("/admin")
                  ? "border-navy bg-navy text-white"
                  : "border-borderWarm bg-white text-navy hover:bg-parchment"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-gold" />
              {t("Адмін", "Admin")}
            </Link>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="flex w-full items-center justify-between rounded-lg border border-borderWarm bg-white px-3.5 py-2 text-xs font-medium text-[#4A4942] hover:border-navy/40"
          >
            <span className="flex items-center gap-2">
              <Languages className="h-3.5 w-3.5 text-navy" />
              {t("Мова", "Language")}
            </span>
            <span className="font-semibold tracking-wider text-navy">
              {lang === "uk" ? "УКР" : "ENG"}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-borderWarm bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-base text-goldLight">
            ☦
          </span>
          <div>
            <p className="font-serif-title text-base font-semibold leading-tight text-navy">
              {t("Собор Євхаристії", "Holy Eucharist")}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-gold">
              HEUCC · BC
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-lg border border-borderWarm bg-parchment p-2 text-navy"
            aria-label={t("Вхід", "Sign In")}
          >
            <LogIn className="h-4 w-4" />
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-borderWarm bg-parchment p-2 text-navy"
            aria-label={t("Адмін-панель", "Admin Panel")}
          >
            <ShieldCheck className="h-4 w-4 text-gold" />
          </Link>
          <button
            type="button"
            onClick={toggleLang}
            className="rounded-lg bg-navy px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-white"
          >
            {lang === "uk" ? "УКР" : "ENG"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-32 md:ml-72 md:pb-24">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-10 md:py-9">{children}</div>
      </main>

      <MiniPlayer />

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-6 border-t border-borderWarm bg-white/95 backdrop-blur md:hidden"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center py-2.5 text-[11px] font-medium ${
                active ? "text-navy" : "text-[#8F8F8F]"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-navy" : ""}`} />
              <span className="mt-0.5">{item.label}</span>
              {item.liveDot && (
                <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-liveRed" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
