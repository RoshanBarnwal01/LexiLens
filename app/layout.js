import { Atkinson_Hyperlegible, Lexend } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";

const lexend = Lexend({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-lexend",
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

export const metadata = {
  title: "LexiLens — Dyslexia-Friendly Reading Assistant",
  description:
    "Paste text, upload a photo of a page, or enter a website URL to read in a calm, simplified, dyslexia-friendly reader with read aloud and word highlighting.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${lexend.variable} ${atkinson.variable}`}>
      <body className="min-h-screen bg-[#FDF6E3] font-[var(--font-lexend),system-ui,sans-serif] text-slate-900 antialiased">
        <SiteHeader />
        <main>{children}</main>
      </body>
    </html>
  );
}
