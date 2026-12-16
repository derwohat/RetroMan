// Module resolution for proxy.test.mjs, so the real src/proxy.ts and the real
// next-auth run in plain Node:
// - "next/server" etc.: Next.js has no export map, and ESM needs the file name.
// - "@/lib/auth/config": a lazy test config without a database (authConfig.mjs).
// - any other "@/…": the file under src/, as tsconfig's paths say.
// Test-only; nothing in the app imports it.
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = fileURLToPath(new URL("../../../", import.meta.url));

export async function resolve(specifier, context, next) {
  if (/^next\/[a-z-]+$/.test(specifier)) return next(`${specifier}.js`, context);
  if (specifier === "@/lib/auth/config") return next(new URL("./authConfig.mjs", import.meta.url).href, context);
  if (specifier.startsWith("@/")) {
    const base = SRC + specifier.slice(2);
    for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
      if (existsSync(candidate)) return next(pathToFileURL(candidate).href, context);
    }
  }
  return next(specifier, context);
}
