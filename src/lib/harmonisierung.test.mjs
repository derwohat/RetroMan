// Guards for the Man-Suite harmonisation of 21.12.2026 (Codebook
// product-standards.md, the "Rollout (Harmonisierung 21.12.2026)" lines): what
// would quietly drift back if the next change builds a card, a tab bar or a
// settings page the old way. Static checks on the sources, like the other
// guard tests of this project.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const i18n = read("lib/i18n/index.ts");
const sidebar = read("components/layout/AppSidebar.tsx");
const group = read("components/layout/SidebarNavGroup.tsx");
const view = read("app/(app)/admin/settings/SettingsView.tsx");
const mailCard = read("components/admin/MailProbe.tsx");
const cardPanel = read("components/ui/CardPanel.tsx");

test("Einstellungen is a submenu in the fixed order, with the two fixed entries by name", () => {
  const order = ["/profile", "/admin/settings", "/settings/collections", "/admin/tags", "/admin/sources", "/admin/notifications", "/settings/appearance", "/admin/users"];
  const positions = order.map((href) => sidebar.indexOf(`href: "${href}"`));
  assert.ok(positions.every((p) => p > 0), `an entry is missing: ${positions}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions, "order: general, own entries, Benachrichtigungen, Darstellung, Benutzer last");
  assert.match(sidebar, /label: t\.admin\.notifications/);
  assert.match(sidebar, /label: t\.admin\.appearance/);
  assert.equal([...i18n.matchAll(/notifications: "(Benachrichtigungen|Notifications)"/g)].length, 3);
  assert.match(i18n, /notifications: "Benachrichtigungen"/);
  assert.match(i18n, /appearance: "Darstellung"/);
  for (const page of ["app/(app)/admin/notifications/page.tsx", "app/(app)/settings/appearance/page.tsx", "app/(app)/admin/sources/page.tsx"]) {
    assert.ok(existsSync(new URL(`../${page}`, import.meta.url)), `${page} is missing`);
  }
});

test("the settings parent is a button whose remembered state alone decides, no jump to a child", () => {
  assert.doesNotMatch(sidebar, /opensOnArrival/);
  assert.doesNotMatch(group, /opensOnArrival|router\.push|useRouter/);
  assert.match(group, /<button[\s\S]*?aria-expanded=\{open\}/);
  assert.match(group, /headerMarked = Boolean\(activeItem\) && !open/);
});

test("no settings page and no card collection uses a tab bar for the app's collected settings", () => {
  for (const file of ["app/(app)/admin/settings/SettingsView.tsx", "app/(app)/admin/notifications/page.tsx", "app/(app)/settings/appearance/page.tsx", "components/admin/MailProbe.tsx"]) {
    assert.doesNotMatch(read(file), /<TabBar\b/, `${file} brings a tab bar back`);
  }
  assert.doesNotMatch(read("lib/tabs/pageTabs.ts"), /ADMIN_SETTINGS_TABS =/);
});

test("the mail route is a foldable card, closed by default, with the two separate indications and the switch", () => {
  assert.match(mailCard, /useState\(false\)[\s\S]*?collapse=\{\{ open, onToggle/);
  assert.match(mailCard, /role="switch"/);
  assert.match(mailCard, /t\.settings\.notifySetUp : t\.settings\.notifyNotSetUp/);
  // on but not set up is its own state with a warning, not a green "set up"
  assert.match(mailCard, /const warn = enabled === true && configured === false/);
  for (const key of ["notifyUse", "notifySetUp", "notifyNotSetUp", "notifyWarnNotSetUp", "notifyWarnBody", "notifyOffHint"]) {
    assert.equal([...i18n.matchAll(new RegExp(`${key}: "`, "g"))].length, 3, `${key} must exist in de, en and fr`);
  }
  assert.match(i18n, /notifyUse: "verwenden"/);
  assert.match(i18n, /notifySetUp: "eingerichtet"/);
  assert.match(i18n, /notifyNotSetUp: "nicht eingerichtet"/);
});

test("the switch is a stored field that defaults to on, and an off route sends nothing", () => {
  assert.match(read("../prisma/schema.prisma"), /mailEnabled\s+Boolean @default\(true\)/);
  const migration = read("../prisma/migrations/20261221120000_add_mail_enabled/migration.sql");
  assert.match(migration, /ADD COLUMN "mailEnabled" BOOLEAN NOT NULL DEFAULT true/);
  const mailer = read("lib/mailer.ts");
  const guardAt = mailer.indexOf("!(await mailIsEnabled())");
  assert.ok(guardAt > 0 && guardAt < mailer.indexOf("const client = getTransporter()"), "the check comes before anything is sent");
  assert.match(mailer, /status: "disabled"/);
  // every place that offers a mail-based way asks "set up AND in use"
  for (const file of ["app/(auth)/login/page.tsx", "app/(auth)/forgot-password/page.tsx", "app/api/auth/forgot-password/route.ts", "app/api/admin/users/route.ts", "app/api/admin/users/[id]/invitation/route.ts"]) {
    assert.match(read(file), /mailIsUsable/, `${file} still asks only whether a server is set up`);
    assert.doesNotMatch(read(file), /mailIsConfigured/, `${file}`);
  }
  assert.match(read("app/api/admin/mail/test/route.ts"), /error: "Disabled"/);
});

test("PUT /api/admin/mail takes exactly one boolean", () => {
  const route = read("app/api/admin/mail/route.ts");
  assert.match(route, /typeof enabled !== "boolean"/);
  assert.match(route, /status: 422/);
  assert.match(route, /export async function PUT[\s\S]*?requireAdmin\(\)/);
});

test("the sign-in card has the same build as every Man-Suite app", () => {
  const form = read("app/(auth)/login/LoginForm.tsx");
  assert.match(form, /<h2 className="font-heading[^"]*">\{t\.auth\.signIn\}<\/h2>/);
  assert.doesNotMatch(form, /uppercase tracking-wider">\{t\.auth\.(username|password)\}/, "labels are plain, not capitals");
  // order: button, error under it, fixed row for the reset link
  const button = form.indexOf("{loading ? t.auth.signingIn : t.auth.signIn}");
  const error = form.indexOf("{error && <p");
  const row = form.indexOf('<div className="min-h-5 text-center">');
  assert.ok(button > 0 && error > button && row > error);
  assert.match(read("components/auth/AuthHeader.tsx"), /max-w-\[360px\]/);
  assert.match(read("app/globals.css"), /input:-webkit-autofill,[\s\S]*?box-shadow: 0 0 0 1000px var\(--muted\) inset/);
});

test("a titled card has a band: no hand-built card heading is left", () => {
  const files = [
    "app/(app)/profile/page.tsx",
    "app/(app)/collection/[collectionId]/[itemId]/page.tsx",
    "components/import/TableImport.tsx",
    "app/(app)/admin/settings/SettingsView.tsx",
  ];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /<h3 className="text-sm font-medium (text-foreground|text-destructive-text)">/, `${file} builds a heading by hand`);
    assert.doesNotMatch(source, /rounded-xl border border-destructive\/\d+ bg-card p-\d/, `${file} builds a danger card by hand`);
  }
  // the sources are cards with their own band; nothing but a CardPanel carries the title
  assert.match(view, /<CardPanel[\s\S]*?collapse=\{\{/);
});

test("one outer edge on the profile page, fields keep their own maximum", () => {
  const page = read("app/(app)/profile/page.tsx");
  assert.match(page, /<div className="max-w-2xl space-y-6">/);
  assert.doesNotMatch(page, /max-w-xl space-y-8/, "the cards must not be narrower than the tab bar");
  assert.match(page, /<div className="max-w-xl space-y-1\.5">/, "fields keep their maximum");
});

test("save: password and key cards carry a chip, no loose save button, no autofill surprise", () => {
  const profile = read("app/(app)/profile/page.tsx");
  assert.match(profile, /save=\{\{ dirty: pwDirty,/);
  assert.doesNotMatch(profile, /type="submit" disabled=\{pwSaving\}/);
  assert.equal([...profile.matchAll(/type="password" autoComplete="new-password"/g)].length >= 1, true);
  assert.doesNotMatch(view, /<SaveButton\b/, "a key card saves with the chip");
  assert.match(view, /autoComplete="new-password"/);
  // the key card saves first and checks afterwards; a failing check never blocks the save
  assert.match(view, /if \(await saveKey\(serviceKey\)\) await probeKey\(serviceKey\)/);
  // session limits: one form, no save on blur
  assert.doesNotMatch(view, /onBlur=\{\(\) => \{ if \(idleMinutes/);
  assert.match(view, /save=\{\{ dirty: limitsDirty, state: limitSave\.state \}\}/);
});

test("tables: edge, sidebar tone and a 34 px head; the users table carries title and action in its band", () => {
  for (const file of ["components/views/TableView.tsx", "app/(app)/admin/users/page.tsx"]) {
    const source = read(file);
    assert.match(source, /thead className="border-b border-primary bg-sidebar"/, file);
    assert.match(source, /h-\[34px\]/, file);
  }
  const users = read("app/(app)/admin/users/page.tsx");
  assert.match(users, /BAND_BUTTON_PRIMARY_CLASS/);
  assert.match(users, /CARD_BAND_TALL_CLASS/);
});

test("the toolbar of the collection page is 32 px high, the view switch is a Hauch segment", () => {
  const page = read("app/(app)/collection/[collectionId]/page.tsx");
  const toolbar = page.slice(page.indexOf("{/* Toolbar"), page.indexOf("{/* Tabs \"Besitz"));
  assert.doesNotMatch(toolbar, /\bh-9\b|min-h-9|\bh-8\b/, "a control in the toolbar is 32 px, written in px (the root size follows the font-size setting)");
  assert.match(toolbar, /h-\[32px\]/);
  assert.match(toolbar, /border-brand-edge\/35 bg-brand-soft\/45/);
  assert.match(toolbar, /bg-card text-primary-text-strong ring-1 ring-inset ring-primary"/);
});

test("band buttons are 28 px like the chip, and the band is 46 px with an action", () => {
  assert.match(cardPanel, /BAND_BUTTON_CLASS =\s*"band-btn relative inline-flex h-\[28px\]/);
  assert.match(cardPanel, /CARD_BAND_TALL_CLASS = "min-h-\[46px\]"/);
});

test("every settings page and the profile share one outer width", () => {
  const pages = [
    "app/(app)/profile/page.tsx",
    "app/(app)/admin/settings/SettingsView.tsx",
    "app/(app)/admin/notifications/page.tsx",
    "app/(app)/settings/appearance/page.tsx",
    "app/(app)/settings/collections/page.tsx",
    "app/(app)/admin/tags/page.tsx",
  ];
  for (const file of pages) {
    assert.match(read(file), /<div className="(?:max-w-2xl space-y-\d|space-y-\d max-w-2xl)/, `${file} is not on the shared settings width`);
  }
});
