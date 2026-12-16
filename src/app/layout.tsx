import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { NextAuthProvider } from "@/components/NextAuthProvider";
import { fontVariables } from "@/fonts";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "RetroMan",
  description: "Your personal physical media collection manager",
  // Defining `icons` at all suppresses the App Router's apple-icon file
  // convention, so the home-screen icon has to be named explicitly here.
  icons: {
    icon: [
      // First, and with all four sizes it carries: the icon service of a
      // self-hosted password manager reads /favicon.ico only (Codebook
      // product-standards.md "favicon.ico für jede App"). Because `icons` is
      // set here, Next ignores src/app/icon.png, so nothing is put before it.
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48 64x64", type: "image/x-icon" },
      // public/icon.png is the 2167px logo artwork, not a tab icon — the
      // old entry pointed here and declared it 64x64, which is why Firefox
      // showed nothing usable.
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    title: "RetroMan",
  },
};

// Runs in <head>, before the first paint, so the saved colour theme and light/dark
// choice are on <html> when the page is first drawn. Until 1.10.4 only ThemeToggle
// (in the sidebar footer) applied them, after the profile had loaded: every page
// flashed the dark Retro 80s look first, the login pages and a collapsed sidebar
// never got the saved theme at all.
// The values come from localStorage, so they are validated: only the three known
// theme ids are accepted. The server-rendered "dark" + "retro80s" stay as the
// fallback when nothing is saved or storage is blocked.
// Inline on purpose (no extra request, no change to the proxy matcher). Since 1.13
// the strict CSP lets it run through the nonce the proxy sets (see RootLayout).
const THEME_INIT_SCRIPT = `(function () {
  try {
    var root = document.documentElement;
    var stored = localStorage.getItem("theme");
    root.classList.toggle("dark", stored ? stored === "dark" : true);
    var colorTheme = localStorage.getItem("colorTheme");
    if (colorTheme === "retro80s" || colorTheme === "retro90s" || colorTheme === "modern") {
      root.setAttribute("data-theme", colorTheme);
    }
  } catch (err) {
    console.warn("RetroMan: saved theme could not be read, using the default.", err);
  }
})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The nonce the proxy made for this request (src/proxy.ts). Reading request
  // headers also makes every page render per request, which a nonce needs: a
  // page built once at build time has no request to take one from.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html
      lang="de"
      suppressHydrationWarning
      data-theme="retro80s"
      className={`dark ${fontVariables} h-full antialiased`}
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <NextAuthProvider>{children}</NextAuthProvider>
      </body>
    </html>
  );
}
