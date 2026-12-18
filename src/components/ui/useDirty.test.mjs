// "Changed" for a card that saves itself (Codebook product-standards.md, "Karte
// mit Kopfband: Speichern erscheint bei Änderung", rule 1): compared by value,
// and nothing counts as changed before the data has loaded.
// Run with: node --test src/components/ui/useDirty.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { valuesEqual } from "./useDirty.ts";

const saved = { name: "Dennis", lang: "de", region: "PAL" };

test("equal values are not a change, even as a different object", () => {
  assert.equal(valuesEqual(saved, { name: "Dennis", lang: "de", region: "PAL" }), true);
});

test("one differing field is a change", () => {
  assert.equal(valuesEqual(saved, { ...saved, name: "Dennis K." }), false);
  assert.equal(valuesEqual(saved, { ...saved, region: "NTSC-U" }), false);
});

test("putting a value back to the saved one leaves nothing to save", () => {
  const edited = { ...saved, name: "Dennis K." };
  assert.equal(valuesEqual(saved, edited), false);
  assert.equal(valuesEqual(saved, { ...edited, name: "Dennis" }), true);
});

test("a missing or extra key is a change, not a match", () => {
  assert.equal(valuesEqual(saved, { name: "Dennis", lang: "de" }), false);
  assert.equal(valuesEqual(saved, { ...saved, extra: "x" }), false);
  assert.equal(valuesEqual({ a: null }, { b: null }), false);
});

test("the type is part of the value: 5 is not \"5\"", () => {
  assert.equal(valuesEqual({ n: 5 }, { n: "5" }), false);
});

test("the hook is false until the data has loaded and the baseline is set by markClean", () => {
  const source = readFileSync(new URL("./useDirty.ts", import.meta.url), "utf8");
  assert.match(source, /dirty: saved !== null && !valuesEqual\(saved, current\)/);
});

test("the profile card sets fields and baseline in one step and guards Enter without a chip", () => {
  const page = readFileSync(new URL("../../app/(app)/profile/page.tsx", import.meta.url), "utf8");
  const apply = page.match(/const applyProfile = useCallback\(\(d: Profile\): void => \{([\s\S]*?)\n  \}, \[/)?.[1] ?? "";
  assert.match(apply, /setName\(d\.name\)/);
  assert.match(apply, /markProfileClean\(/);
  assert.match(page, /if \(d\) applyProfile\(d\)/, "after loading");
  assert.match(page, /applyProfile\(\(await res\.json\(\)\) as Profile\)/, "after saving");
  assert.match(page, /if \(!profileDirty\.dirty\) return;/);
  assert.match(page, /save=\{\{ dirty: profileDirty\.dirty, state: profileSave\.state \}\}/);
  // "Passwort ändern" keeps its own button (variant A): it ends every session, so
  // no receipt could ever be seen, and the button names what happens.
  assert.match(page, /t\.profile\.changePasswordBtn/);
});
