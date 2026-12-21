// Guards for the design rollouts of 16.12.2026 (Codebook product-standards.md
// "Karten-Überschrift: das Kopfband" Fassung F, "Hinweis Sitzung abgelaufen",
// and the contrast rule for brand-coloured text; the band itself moved to the
// Fassung "Hauch" and the amber save state on 18.12.2026, see below). The contrast checks read the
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
    // The session notice still uses the full tint and the full edge (3:1 for its
    // left edge). The card BAND no longer does: since the Fassung "Hauch" its line
    // is outline, not identity (see the Hauch tests below).
    assert.ok(contrast(color("brand-edge"), soft) >= GRAPHIC_MIN, `notice edge on its tint ${contrast(color("brand-edge"), soft).toFixed(2)}:1`);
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

// The Fassung "Hauch" (Codebook product-standards.md, 17.12.2026) and the amber
// band of "Speichern erscheint bei Änderung" (18.12.2026). Tailwind mixes the
// /45 and /55 tints in oklab over the card; this test mixes in sRGB, which
// differs by a few thousandths, far inside the margins asserted here.
for (const [name, selectors] of Object.entries(THEMES)) {
  test(`${name}: title, chip and receipt read on the Hauch band and on the amber band`, () => {
    const props = themeProps(selectors);
    const color = (token) => resolve(props, `var(--${token})`);
    const card = color("card");
    const hauch = resolve({ s: color("brand-soft"), c: card }, "color-mix(in srgb, var(--s) 45%, var(--c))");
    const warn = color("warn-soft");
    const title = color("foreground");
    assert.ok(contrast(title, hauch) >= TEXT_MIN, `title on Hauch ${contrast(title, hauch).toFixed(2)}:1`);
    assert.ok(contrast(title, warn) >= TEXT_MIN, `title on amber ${contrast(title, warn).toFixed(2)}:1`);
    // The title turns green once after saving, on the calm band again.
    const ok = color("status-ok-text");
    assert.ok(contrast(ok, hauch) >= TEXT_MIN, `green title on Hauch ${contrast(ok, hauch).toFixed(2)}:1`);
    // The chip stands on the card surface: "Gespeichert" in green, "Speichern" in
    // the brand text variant, and the latter on its hover tint.
    assert.ok(contrast(ok, card) >= TEXT_MIN, `"Saved" on card ${contrast(ok, card).toFixed(2)}:1`);
    const hover = color("update-surface");
    const chip = color("primary-text-strong");
    assert.ok(contrast(chip, card) >= TEXT_MIN, `"Save" on card ${contrast(chip, card).toFixed(2)}:1`);
    assert.ok(contrast(chip, hover) >= TEXT_MIN, `"Save" on its hover tint ${contrast(chip, hover).toFixed(2)}:1`);
    // The chip border (brand text variant) is a control edge: 3:1 on the card.
    assert.ok(contrast(color("primary-text"), card) >= GRAPHIC_MIN, "chip border on card");
  });
}

test("warn-soft is the warning tone at 12 % on the card, defined once for every theme", () => {
  assert.equal(block(":root")["warn-soft"], "color-mix(in srgb, var(--status-warn) 12%, var(--card))");
  for (const selector of Object.keys(THEMES).flatMap((name) => THEMES[name]).filter((s) => s !== ":root")) {
    assert.equal(block(selector)["warn-soft"], undefined, `${selector} redefines --warn-soft`);
  }
});

test("CardPanel builds the Hauch band from the brand tokens and titles in the text colour", () => {
  const source = readFileSync(join(ROOT, "src/components/ui/CardPanel.tsx"), "utf8");
  // 1 px line at 35 %, tint at 45 %, no tint under the line, 8 px padding.
  assert.match(source, /CARD_BAND_TINT_CLASS = "border-brand-edge\/35 bg-brand-soft\/45"/);
  assert.match(source, /CARD_BAND_LAYOUT_CLASS =[\s\S]*?bg-clip-padding px-5 py-\[8px\]/);
  // The line under the band belongs to an open card; a folded one is only its band.
  assert.match(source, /folded \? "" : "border-b"/);
  assert.doesNotMatch(source, /border-b-2/, "the 2 px line is the old Fassung F");
  // Pixel title kept (deliberate deviation), on the standard's 20 px line.
  assert.match(source, /CARD_TITLE_CLASS =[\s\S]*?font-heading text-xs leading-\[20px\][\s\S]*?text-foreground"/);
  // Harmonisierung 21.12.2026: 46 px with an action or the chip, 37 px without;
  // the action sits with air in the band, no negative margin any more.
  assert.match(source, /CARD_BAND_TALL_CLASS = "min-h-\[46px\]"/);
  assert.match(source, /CARD_BAND_SHORT_CLASS = "min-h-\[37px\]"/);
  assert.match(source, /save \|\| actions \? CARD_BAND_TALL_CLASS : CARD_BAND_SHORT_CLASS/);
  assert.match(source, /<div className="flex items-center gap-2">\{actions\}<\/div>/);
  assert.doesNotMatch(source, /-my-\[/, "no negative margin in the band");
  // px, not rem: the font-size setting would otherwise change the band height.
  assert.doesNotMatch(source.match(/CARD_BAND_LAYOUT_CLASS =[^;]*;/)?.[0] ?? "", /\bpy-2\b/);
  // The amber band and the chip, behind the title, a real submit in a real form.
  assert.match(source, /CARD_BAND_DIRTY_CLASS = "border-status-warn\/55 bg-warn-soft"/);
  assert.match(source, /type="submit"/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /quittung-titel/);
});

test("the chip keeps 28 px on touch screens and gets a 44 px tap area moved downward", () => {
  const coarse = CSS.slice(CSS.indexOf("@media (pointer: coarse) {\n  button,"));
  assert.match(coarse, /\.save-chip,\s*\.band-btn \{\s*min-height: 0;/);
  assert.match(coarse, /\.save-chip::after,\s*\.band-btn::after \{[^}]*top: -3px;[^}]*height: 44px;/);
  const source = readFileSync(join(ROOT, "src/components/ui/CardPanel.tsx"), "utf8");
  assert.match(source, /SAVE_CHIP_CLASS =[\s\S]*?\bsave-chip relative inline-flex h-\[28px\]/);
});

test("the receipt turns the title green once, and stands green under reduced motion", () => {
  assert.match(CSS, /@keyframes quittung-titel \{[\s\S]*?0%, 18%/);
  assert.match(CSS, /@media \(prefers-reduced-motion: reduce\) \{\s*\.quittung-titel \{ color: var\(--status-ok-text\); \}/);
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
