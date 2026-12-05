import type { Metadata, Viewport } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "CraftChoco CRM — Заказы и Голосовой ИИ",
  description: "Личная CRM-система шоколадной мастерской CraftChoco",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#2C1A12",
  width: "device-width",
  initialScale: 1,
};

export default function CrmRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-[#FAF6F0] font-sans text-[#241610] antialiased">
        {children}
      </body>
    </html>
  );
}
