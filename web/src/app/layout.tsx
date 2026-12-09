import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { PlayerProvider } from "@/lib/player";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Собор Пресвятої Євхаристії, УГКЦ • Нью-Вестмінстер | HEUCC",
  description:
    "Офіційний парафіяльний портал Собору Пресвятої Євхаристії УГКЦ у Нью-Вестмінстері (HEUCC): аудіо-молитви, розклад богослужінь, прямі трансляції YouTube, бюлетені та кабінет духовенства.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Montserrat:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <I18nProvider>
          <PlayerProvider>
            <AppShell>{children}</AppShell>
          </PlayerProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
