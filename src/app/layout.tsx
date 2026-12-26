import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HSLC 1990 — Sapatgram College Alumni Gallery",
  description:
    "An interactive 3D architectural exhibition celebrating the Sapatgram College HSLC Alumni Association 1990 Batch — heritage archives, cultural showcases, honors, and reunion memories.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Inter:wght@300;400;500;600&family=Montserrat:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#121113] text-[#f2eee7] antialiased selection:bg-[#be6854] selection:text-white">
        {children}
      </body>
    </html>
  );
}
