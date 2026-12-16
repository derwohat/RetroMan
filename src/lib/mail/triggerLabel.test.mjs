// The mail history in the admin settings labels each send by its cause.
// Until 1.22.1 every invitation stood there as "Passwort zurücksetzen".
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { mailTriggerLabel } from "./triggerLabel.ts";

const LABELS = {
  mailTriggerTest: "Test",
  mailTriggerPasswordReset: "Passwort zurücksetzen",
  mailTriggerInvitation: "Einladung",
};

test("each known trigger gets its own label", () => {
  assert.equal(mailTriggerLabel("test", LABELS), "Test");
  assert.equal(mailTriggerLabel("passwordReset", LABELS), "Passwort zurücksetzen");
  assert.equal(mailTriggerLabel("invitation", LABELS), "Einladung");
});

test("an unknown trigger is shown as it is, not as a password reset", () => {
  assert.equal(mailTriggerLabel("somethingNewer", LABELS), "somethingNewer");
});

test("every trigger the mailer can write has a label", () => {
  const mailer = readFileSync(new URL("../mailer.ts", import.meta.url), "utf8");
  const union = mailer.match(/export type MailTrigger = ([^;]+);/);
  assert.ok(union, "MailTrigger union not found");
  const triggers = [...union[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(triggers.sort(), ["invitation", "passwordReset", "test"]);
  for (const trigger of triggers) {
    assert.notEqual(mailTriggerLabel(trigger, LABELS), trigger, `${trigger} has no label`);
  }
});

test("all three languages carry the invitation label, and the history uses it", () => {
  const i18n = readFileSync(new URL("../i18n/index.ts", import.meta.url), "utf8");
  assert.equal([...i18n.matchAll(/mailTriggerInvitation: "[^"]+"/g)].length, 3);
  const probe = readFileSync(new URL("../../components/admin/MailProbe.tsx", import.meta.url), "utf8");
  assert.match(probe, /mailTriggerLabel\(trigger, t\.settings\)/);
  assert.doesNotMatch(probe, /trigger === "test" \?/, "the two-way choice must not come back");
});
