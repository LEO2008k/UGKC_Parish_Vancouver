import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
import { PlayerProvider } from "@/lib/player";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Покрова УГКЦ • Ванкувер | Holy Protection UGCC Vancouver",
  description:
    "Парафіяльний застосунок УГКЦ у Ванкувері: аудіо-молитви, розклад богослужінь, прямі YouTube-трансляції, вісник та адмін-панель священника.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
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
