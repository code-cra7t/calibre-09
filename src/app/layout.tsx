import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CALIBRE 09 — Haute Horology & Mechanical Atelier",
  description:
    "An architectural Grade-5 titanium openworked flying tourbillon machined in Geneva. Explore the 2.4x sapphire optical loupe, Super-LumiNova night chamber, 28,800 vph flyback chronograph, and bespoke case atelier.",
  keywords: [
    "Haute Horology",
    "Flying Tourbillon",
    "Calibre 09",
    "Mechanical Watchmaking",
    "Geneva Atelier",
    "Super-LumiNova",
    "Grade-5 Titanium",
  ],
};

export const viewport: Viewport = {
  themeColor: "#09080A",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${plexMono.variable} bg-obsidian text-ivory`}
    >
      <body className="atelier-grain min-h-screen bg-obsidian font-sans text-ivory antialiased selection:bg-champagne/30 selection:text-ivory">
        {children}
      </body>
    </html>
  );
}
