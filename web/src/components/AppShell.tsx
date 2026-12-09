"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Calendar,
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
    { href: "/pray", label: t("Молитва", "Pray"), icon: BookOpen },
    { href: "/live", label: t("Наживо", "Live"), icon: Radio, liveDot: isLive },
    { href: "/calendar", label: t("Календар", "Calendar"), icon: Calendar },
    { href: "/news", label: t("Новини", "News"), icon: Newspaper },
  ];

  return (
    <div className="min-h-screen bg-parchment text-slate-900">
      {/* Desktop / Tablet Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-borderWarm bg-navy text-white md:flex">
        <div className="border-b border-white/10 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gold text-xl font-bold text-navy shadow">
              ☦
            </div>
            <div>
              <p className="font-serif-title text-base font-bold leading-tight">
                {t("Покрова УГКЦ", "Holy Protection")}
              </p>
              <p className="text-xs text-goldLight">{t("Ванкувер • Канада", "Vancouver • Canada")}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-gold text-navy shadow-sm"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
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

        <div className="space-y-2 border-t border-white/10 p-4">
          <Link
            href="/login"
            className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
              pathname.startsWith("/login")
                ? "bg-white/20 text-white"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <LogIn className="h-4 w-4 text-goldLight" />
            {t("Вхід (Логін / Пароль)", "Sign In (Login)")}
          </Link>
          <Link
            href="/admin"
            className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
              pathname.startsWith("/admin")
                ? "bg-white/20 text-white"
                : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <ShieldCheck className="h-4 w-4 text-goldLight" />
            {t("Адмін священника", "Clergy Admin")}
          </Link>

          <button
            type="button"
            onClick={toggleLang}
            className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-goldLight" />
              {t("Мова інтерфейсу", "Language")}
            </span>
            <span className="rounded bg-gold px-2 py-0.5 text-navy">
              {lang === "uk" ? "УКР" : "ENG"}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-borderWarm bg-navy px-4 py-3 text-white md:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold font-bold text-navy">
            ☦
          </span>
          <div>
            <p className="font-serif-title text-sm font-bold leading-tight">
              {t("Покрова УГКЦ", "Holy Protection")}
            </p>
            <p className="text-[11px] text-goldLight">Vancouver</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-lg border border-white/20 p-2 text-goldLight"
            aria-label={t("Вхід", "Sign In")}
          >
            <LogIn className="h-4 w-4" />
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-white/20 p-2 text-goldLight"
            aria-label={t("Адмін-панель", "Admin Panel")}
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={toggleLang}
            className="rounded-lg bg-gold px-2.5 py-1.5 text-xs font-bold text-navy"
          >
            {lang === "uk" ? "УКР" : "ENG"}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-32 md:ml-64 md:pb-24">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>

      <MiniPlayer />

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-borderWarm bg-white/95 backdrop-blur md:hidden"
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
                active ? "text-navy" : "text-slate-500"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-gold" : ""}`} />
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
