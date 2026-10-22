import type { Metadata } from "next";
import { DM_Mono, Fredoka, JetBrains_Mono, Press_Start_2P, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });
const jetBrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-hacker" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-genz" });
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--font-pixel" });

export const metadata: Metadata = {
  title: "Zyren_Nox | Media Downloader",
  description: "Preview media downloads from your favorite platforms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${spaceGrotesk.variable} ${dmMono.variable} ${jetBrains.variable} ${fredoka.variable} ${pixel.variable}`}>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => { const saved = localStorage.getItem("zyren-theme"); const valid = ["dark","light","hacker","genz","retro"]; const system = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; document.documentElement.dataset.theme = valid.includes(saved) ? saved : system; })()`,
          }}
        />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
