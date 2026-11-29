import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Scouting",
  description: "Top 5 lig ve Süper Lig için yapay zeka destekli oyuncu keşfi",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header className="topbar">
          <div className="container">
            <Link href="/" className="brand">
              <span className="brand-dot" /> AI Scouting
            </Link>
            <span className="muted small">Top 5 lig + Süper Lig · Transfermarkt açık verisi · kendi eğittiğimiz modeller</span>
          </div>
        </header>
        <main>
          <div className="container">{children}</div>
        </main>
      </body>
    </html>
  );
}
