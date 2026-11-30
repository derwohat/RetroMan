import type { NextConfig } from "next";
import { version } from "./package.json";

const securityHeaders = [
  { key: "X-Content-Type-Options",    value: "nosniff" },
  { key: "X-Frame-Options",           value: "DENY" },
  { key: "X-XSS-Protection",          value: "1; mode=block" },
  { key: "Referrer-Policy",           value: "strict-origin-when-cross-origin" },
  // camera=(self), not camera=(): an empty list switches the camera off for the
  // app's own pages too, and the barcode scanner (getUserMedia) then fails with
  // "permission denied" in Chromium-based browsers. It stood as camera=() from the
  // first commit until 1.13. Other origins still get nothing.
  { key: "Permissions-Policy",        value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  env: { NEXT_PUBLIC_APP_VERSION: version },
  // argon2 is a native addon and must not be bundled — it has to stay a real
  // require() so its platform binary is loaded at runtime.
  serverExternalPackages: ["@prisma/client", "@prisma/adapter-pg", "pg", "bcryptjs", "argon2"],
  experimental: {
    turbopackFileSystemCacheForDev: false,
  },
  // Einstellungen → Sammlungen moved out of the admin area. Config
  // redirects run before the proxy, so an old bookmark lands on the new page
  // for every user instead of on the admin lock. Temporary (307): a permanent
  // one would stay cached in browsers if the address ever moved again.
  async redirects() {
    return [{ source: "/admin/collections", destination: "/settings/collections", permanent: false }];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "*.discogs.com" },
      { protocol: "https", hostname: "coverartarchive.org" },
      { protocol: "https", hostname: "www.thegamesdb.net" },
      { protocol: "https", hostname: "*.mobygames.com" },
      { protocol: "https", hostname: "covers.openlibrary.org" },
      { protocol: "https", hostname: "images.igdb.com" },
      { protocol: "https", hostname: "covers.openlibrary.org" },
    ],
  },
};

export default nextConfig;
