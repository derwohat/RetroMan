// Tests for the mail layout (Codebook docs/operations.md "Gestaltete Mails",
// points 3, 5, 6 and 7). Run with: node --test src/lib/mail/layout.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { Html, htmlText, renderMailHtml, renderMailText } from "./layout.ts";

const HOSTILE_NAME = 'Robin <b onmouseover="alert(1)">Meyer</b> & Sohn';
const LINK = "https://retroman.example/reset-password?token=abc%2Fdef";

function resetMail(name) {
  return {
    preview: "Link zum Vergeben eines neuen Passworts",
    heading: "Neues Passwort vergeben",
    paragraphs: [
      htmlText("<strong>{greeting}</strong>", { greeting: `Hallo ${name},` }),
      "über den folgenden Weg kannst du ein neues Passwort für RetroMan setzen.",
    ],
    facts: [
      { label: "Benutzername", value: "robin", mono: true },
      { label: "Gültig", value: "eine Stunde, einmalig verwendbar" },
    ],
    button: { label: "Passwort festlegen", url: LINK },
    note: "Hast du das nicht angefordert, ignoriere diese Nachricht einfach.",
  };
}

test("point 7: the template's <strong> arrives as markup, not as text", () => {
  const html = renderMailHtml(resetMail("Robin"));
  assert.match(html, /<strong>Hallo Robin,<\/strong>/);
  assert.doesNotMatch(html, /&lt;strong&gt;/);
});

test("point 3: an inserted value is escaped inside the trusted template", () => {
  const html = renderMailHtml(resetMail(HOSTILE_NAME));
  assert.match(html, /<strong>Hallo Robin &lt;b onmouseover=&quot;alert\(1\)&quot;&gt;Meyer&lt;\/b&gt; &amp; Sohn,<\/strong>/);
  assert.doesNotMatch(html, /<b onmouseover/);
});

test("a plain string paragraph is escaped in the HTML version", () => {
  const content = { ...resetMail("Robin"), paragraphs: ["<em>kein</em> Markup & so"] };
  const html = renderMailHtml(content);
  assert.match(html, /&lt;em&gt;kein&lt;\/em&gt; Markup &amp; so/);
});

test("the text version drops the tags of Html and decodes its entities", () => {
  const text = renderMailText(resetMail(HOSTILE_NAME));
  assert.match(text, /^Hallo Robin <b onmouseover="alert\(1\)">Meyer<\/b> & Sohn,$/m);
  assert.doesNotMatch(text, /<strong>|&amp;|&lt;/);
});

test("the text version keeps a plain string exactly as written", () => {
  const content = { ...resetMail("Robin"), paragraphs: ["Tom &amp; Jerry <3"] };
  assert.match(renderMailText(content), /^Tom &amp; Jerry <3$/m);
});

test("point 6: the user name is a monospace fact and a line in the text version", () => {
  const content = resetMail("Robin");
  const html = renderMailHtml(content);
  assert.match(html, /Benutzername<\/td>\s*<td[^>]*font-family:Consolas[^>]*>robin<\/td>/);
  assert.match(renderMailText(content), /^Benutzername: robin$/m);
});

test("point 5: button and written-out address lead to the same target, nothing is loaded", () => {
  const content = resetMail("Robin");
  const html = renderMailHtml(content);
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
  assert.deepEqual(hrefs, [LINK]);
  assert.ok(renderMailText(content).includes(LINK));
  assert.doesNotMatch(html, /<img|<link|@font-face|url\(/i);
});

test("Html cannot be built around htmlText(), so raw markup cannot slip in", () => {
  assert.throws(() => new Html(Symbol("forged"), "<script>alert(1)</script>"), /htmlText/);
});
