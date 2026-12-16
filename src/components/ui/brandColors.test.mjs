// Guards for the design rollouts of 16.12.2026 (Codebook product-standards.md
// "Karten-Überschrift: das Kopfband" Fassung F, "Hinweis Sitzung abgelaufen",
// and the contrast rule for brand-coloured text). The contrast checks read the
// real theme blocks from globals.css, so a changed token is measured, not trusted.
// Run with: node --test src/components/ui/brandColors.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("../../../", import.meta.url).pathname;
const CSS = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const TEXT_MIN = 4.5;
const GRAPHIC_MIN = 3;

// The six themes and the selectors that apply to each, in stylesheet order
// (all theme blocks sit on the same <html>, later blocks win).
const THEMES = {
  "Retro 80er hell": [":root"],
  "Retro 80er dunkel": [":root", ".dark"],
  "Retro 90er hell": [":root", '[data-theme="retro90s"]'],
  "Retro 90er dunkel": [":root", ".dark", '[data-theme="retro90s"]', '[data-theme="retro90s"].dark'],
  "Modern hell": [":root", '[data-theme="modern"]'],
  "Modern dunkel": [":root", ".dark", '[data-theme="modern"]', '[data-theme="modern"].dark'],
};

function block(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = CSS.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `globals.css has no block for ${selector}`);
  const props = {};
  for (const [, name, value] of match[1].replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    props[name] = value.trim();
  }
  return props;
}

function themeProps(selectors) {
  return Object.assign({}, ...selectors.map(block));
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  assert.match(h, /^[0-9a-f]{6}$/i, `not a #rrggbb colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function rgbToHex(rgb) {
  return `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

/** Resolve a token value to #rrggbb: var(), color-mix(in srgb, a N%, b) and hex. */
function resolve(props, value, depth = 0) {
  assert.ok(depth < 10, `token loop at ${value}`);
  const v = value.trim();
  const ref = v.match(/^var\(--([\w-]+)\)$/);
  if (ref) {
    assert.ok(props[ref[1]], `undefined token --${ref[1]}`);
    return resolve(props, props[ref[1]], depth + 1);
  }
  const mix = v.match(/^color-mix\(in srgb,\s*(.+?)\s+(\d+(?:\.\d+)?)%,\s*(.+)\)$/);
  if (mix) {
    const share = Number(mix[2]) / 100;
    const a = hexToRgb(resolve(props, mix[1], depth + 1));
    const b = hexToRgb(resolve(props, mix[3], depth + 1));
    return rgbToHex(a.map((c, i) => c * share + b[i] * (1 - share)));
  }
  return v.toLowerCase();
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [name, selectors] of Object.entries(THEMES)) {
  test(`${name}: card band and session notice meet their contrast`, () => {
    const props = themeProps(selectors);
    const color = (token) => resolve(props, `var(--${token})`);
    const soft = color("brand-soft");
    assert.ok(contrast(color("foreground"), soft) >= TEXT_MIN, `title on band ${contrast(color("foreground"), soft).toFixed(2)}:1`);
    assert.ok(contrast(color("brand-edge"), soft) >= GRAPHIC_MIN, `band line ${contrast(color("brand-edge"), soft).toFixed(2)}:1`);
    assert.ok(contrast(color("brand-edge"), color("card")) >= GRAPHIC_MIN, `notice edge on card`);
  });

  test(`${name}: update notice text and close cross read on their tint`, () => {
    const props = themeProps(selectors);
    const color = (token) => resolve(props, `var(--${token})`);
    const surface = color("update-surface");
    const text = color("primary-text-strong");
    assert.ok(contrast(text, surface) >= TEXT_MIN, `text ${contrast(text, surface).toFixed(2)}:1`);
    // The cross is the text colour at opacity-70 over the tint.
    const cross = resolve({ t: text, s: surface }, "color-mix(in srgb, var(--t) 70%, var(--s))");
    assert.ok(contrast(cross, surface) >= GRAPHIC_MIN, `close cross ${contrast(cross, surface).toFixed(2)}:1`);
  });

  test(`${name}: brand text (primary-text-strong) reads on every surface`, () => {
    const props = themeProps(selectors);
    const color = (token) => resolve(props, `var(--${token})`);
    for (const surface of ["background", "card", "popover", "secondary", "muted"]) {
      const ratio = contrast(color("primary-text-strong"), color(surface));
      assert.ok(ratio >= TEXT_MIN, `on --${surface}: ${ratio.toFixed(2)}:1`);
    }
  });
}

test("dark themes draw the brand edge in the text variant, light themes in the brand", () => {
  assert.equal(block(":root")["brand-edge"], "var(--primary)");
  assert.equal(block(".dark")["brand-edge"], "var(--primary-text)");
});

function tsxFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

test("no text is set in the raw brand colour (text-primary misses 4.5:1 in four themes)", () => {
  const offenders = tsxFiles(join(ROOT, "src")).flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .map((line, i) => ({ line, at: `${file.slice(ROOT.length)}:${i + 1}` }))
      .filter(({ line }) => /(?<![-\w])(?:[\w-]+:)*text-primary(?![-\w/])/.test(line))
      .map(({ at }) => at),
  );
  assert.deepEqual(offenders, []);
});

test("CardPanel builds the band from the brand tokens and titles in the text colour", () => {
  const source = readFileSync(join(ROOT, "src/components/ui/CardPanel.tsx"), "utf8");
  assert.match(source, /border-b-2 border-brand-edge bg-brand-soft/);
  assert.match(source, /CARD_TITLE_CLASS =[\s\S]*?font-heading[\s\S]*?text-foreground"/);
});

test("the sign-in page shows the session notice card, not the old amber line", () => {
  const form = readFileSync(join(ROOT, "src/app/(auth)/login/LoginForm.tsx"), "utf8");
  assert.match(form, /<SessionExpiredNotice message=\{t\.auth\.sessionExpired\} \/>/);
  assert.doesNotMatch(form, /text-status-warn-text[^\n]*\n\s*\{t\.auth\.sessionExpired\}/);
  const notice = readFileSync(join(ROOT, "src/components/auth/SessionExpiredNotice.tsx"), "utf8");
  assert.match(notice, /role="status"/);
  assert.match(notice, /<svg\s+aria-hidden="true"/);
  assert.match(notice, /border-l-4 border-l-brand-edge bg-brand-soft/);
});

test("the update notice uses the tint token and the brand text variant", () => {
  const rule = CSS.match(/\.version-banner-card\s*\{([^}]*)\}/)?.[1] ?? "";
  assert.match(rule, /background:\s*var\(--update-surface\)/);
  assert.match(rule, /color:\s*var\(--primary-text-strong\)/);
  const banner = readFileSync(join(ROOT, "src/components/layout/VersionBanner.tsx"), "utf8");
  assert.match(banner, /opacity-70/, "the cross stays at 70 %, which is what the contrast above assumes");
});
