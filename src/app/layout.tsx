import type { Metadata } from "next";
import "@fontsource/oswald/600.css";
import "@fontsource/oswald/700.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sineas Harian: Tebak Film Indonesia",
  description:
    "Permainan tebak film Indonesia harian. Temukan judul film rahasia dalam maksimal 8 tebakan berdasarkan tahun, durasi, genre, pemeran, sutradara, studio, dan rating usia.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[#F5DABF] text-[#241917] flex flex-col font-[family-name:var(--font-sans)]">
        {children}
      </body>
    </html>
  );
}
