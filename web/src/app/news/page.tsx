"use client";

import React, { useEffect, useState } from "react";
import { FileText, Mail, MapPin, Phone, Globe } from "lucide-react";
import { apiFetch, apiUrl, type NewsPost, type ParishInfo } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function NewsPage() {
  const { lang, pick, t } = useI18n();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [parish, setParish] = useState<ParishInfo | null>(null);

  useEffect(() => {
    apiFetch<NewsPost[]>("/api/v1/news").then(setPosts).catch(() => {});
    apiFetch<ParishInfo>("/api/v1/parish").then(setParish).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          {t("Вісник, оголошення та Святі Тайни", "Bulletin, News & Sacraments")}
        </p>
        <h1 className="font-serif-title text-2xl font-bold text-navy md:text-3xl">
          {t("Новини й Парафія", "News & Parish Info")}
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: News Feed */}
        <div className="space-y-4 lg:col-span-7">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  {post.pinned && (
                    <span className="rounded-full bg-gold px-2.5 py-0.5 text-[10px] font-bold uppercase text-navy">
                      {t("Закріплено", "Pinned")}
                    </span>
                  )}
                  <span className="rounded-full bg-parchment px-2.5 py-0.5 font-medium uppercase">
                    {post.category}
                  </span>
                </div>
                <span>
                  {new Date(post.created_at).toLocaleDateString(lang === "uk" ? "uk-UA" : "en-CA")}
                </span>
              </div>

              <h2 className="mt-2 font-serif-title text-xl font-bold text-navy">
                {pick(post.title)}
              </h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {pick(post.body)}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-borderWarm pt-3 text-xs text-slate-500">
                <span>{post.author_name}</span>
                {post.pdf_url && (
                  <a
                    href={apiUrl(post.pdf_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-1.5 font-semibold text-white hover:bg-navyLight"
                  >
                    <FileText className="h-3.5 w-3.5 text-goldLight" />
                    {t("Відкрити PDF-вісник", "Open PDF Bulletin")}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Right: Parish Contacts & Sacraments */}
        <aside className="space-y-4 lg:col-span-5">
          {parish && (
            <>
              <section className="rounded-2xl border border-borderWarm bg-navy p-6 text-white shadow-sm">
                <h2 className="font-serif-title text-lg font-bold text-goldLight">
                  {pick(parish.name)}
                </h2>
                <p className="mt-1 text-xs text-white/75">{pick(parish.eparchy)}</p>

                <ul className="mt-4 space-y-2.5 text-sm">
                  <li className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-goldLight" />
                    <span>{parish.address}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-goldLight" />
                    <span>{parish.phone}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-goldLight" />
                    <span>{parish.email}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Globe className="h-4 w-4 shrink-0 text-goldLight" />
                    <a href={parish.website} target="_blank" rel="noreferrer" className="underline">
                      {parish.website}
                    </a>
                  </li>
                </ul>

                <p className="mt-4 rounded-xl bg-white/10 p-3 text-xs text-white/90">
                  {pick(parish.office_hours)}
                </p>
              </section>

              <section className="rounded-2xl border border-borderWarm bg-white p-6 shadow-sm">
                <h2 className="font-serif-title text-lg font-bold text-navy">
                  {t("Святі Тайни", "Holy Sacraments")}
                </h2>
                <div className="mt-4 space-y-3">
                  {parish.sacraments.map((s, idx) => (
                    <div key={idx} className="rounded-xl bg-parchment p-3.5">
                      <p className="text-sm font-bold text-navy">{pick(s.title)}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {pick(s.details)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
