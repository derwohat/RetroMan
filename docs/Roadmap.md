# RetroMan — Roadmap

Stand: 27.11.2026 · Grundlage: der ursprüngliche Bauplan vom Juni 2026 (`PLAN.md`, mit Commit
6531661 entfernt, lesbar mit `git show 6531661^:PLAN.md`), [changelog.ts](../src/data/changelog.ts)
und die Git-Tags.

> **Konvention:** Jede spätere Änderung wird mit einem roten Zeitstempel hinter dem betroffenen
> Eintrag gekennzeichnet: `<span style="color:red">(TT.MM.JJJJ, HH:MM)</span>`. Gestrichene Punkte
> bleiben durchgestrichen stehen.
>
> Zielversionen sind Vorschläge; die tatsächliche Version wird vor jedem Push abgefragt.

Dieses Dokument ist die **Quelle der Planung**. Die Seite „RetroMan Roadmap“ (privates Artifact,
Codebook `project-workflow.md` § „Roadmap-Seite für alle Beteiligten“) ist seine abgehakte, leicht
lesbare Sicht für alle Beteiligten. Sie wird mit dem Skill `roadmap` aus [roadmap.json](roadmap.json)
gebaut und nach jedem Release fortgeschrieben. Weichen beide voneinander ab, gilt dieses Dokument, und
`roadmap.json` wird nachgezogen.

**Neue Punkte** kommen zuerst hierher (mit Zeitstempel), danach in `roadmap.json`: ans Ende, wenn kein
anderer Punkt auf sie wartet, sonst an die Stelle, an die sie fachlich gehören. Offene Punkte dahinter
rücken mit ihrer Version auf; erledigte und begonnene Punkte werden nie umnummeriert.

## Überblick

| Abschnitt | Versionen | Stand |
|---|---|---|
| Grundbau | 0.0–0.4 | erledigt, 10.–23.06.2026 |
| Mehrere Benutzer | 0.5–0.8 | erledigt, 12.07.–11.08.2026 |
| Weg zu Version 1.0 | 0.9–1.0 | erledigt, 21.09.–20.10.2026 |
| Im Alltag | 1.1–1.4 | erledigt, 26.–30.10.2026 |
| Feinschliff und Pflege | 1.5–1.10.4 | erledigt, 04.–28.11.2026 <span style="color:red">(13.11.2026, 09:27)</span> <span style="color:red">(27.11.2026, 15:12)</span> |
| Geplant | 1.10.5–1.17 | offen <span style="color:red">(13.11.2026, 09:27)</span> <span style="color:red">(27.11.2026, 15:12)</span> |

## Erledigt

Nur die Linie; was jede Version im Einzelnen gebracht hat, steht in
[changelog.ts](../src/data/changelog.ts).

### Grundbau

- [x] 0.0 — Bauplan mit acht Bauabschnitten (10.06.2026)
- [x] 0.1 — Erste Fassung mit allen Grundfunktionen (16.06.2026, Tag 0.1.0)
- [x] 0.1.x — Drei Sprachen, Handy-Ansicht, mehr Datenquellen; Wunschliste bewusst entfernt
  (0.1.2–0.1.9, bis 19.06.2026)
- [x] 0.2 — Suche nach Jahr, Tags, Shop und Lagerort (19.06.2026)
- [x] 0.3 — Drei Farbthemen: Retro 80s, Retro 90s, Modern (19.06.2026)
- [x] 0.4 — Strichcode-Scanner auf dem Handy (0.4.0–0.4.4, 23.06.2026)

### Mehrere Benutzer

- [x] 0.5 — Eigene Sammlungen und Tags für jede Person (12.07.2026)
- [x] 0.6 — Benutzerverwaltung mit Einmal-Passwort und Erstanmeldung (0.6.0–0.6.6, 12.07.2026)
- [x] 0.7 — Neue Sammlung direkt anlegen, Zähler im Menü (0.7.0–0.7.8, 13.07.2026)
- [x] 0.8 — Anmeldung mit Benutzername statt E-Mail-Adresse (0.8.0–0.8.2, 11.08.2026)

### Weg zu Version 1.0

- [x] 0.9 — Passwort vergessen: neuer Zugang per E-Mail (21.09.2026)
- [x] 0.10 — Argon2id und Sperre nach Fehlversuchen (0.10.0–0.10.1, 21.09.2026)
- [x] 1.0 — Erste stabile Version (1.0.0–1.0.2, 20.10.2026, Tag v1.0.0)

### Im Alltag

- [x] 1.1 — Kaufdatum, Strichcode-Eingabe, Schutz vor Datenverlust (26.10.2026)
- [x] 1.2 — Anmeldung über beide Wege, Installationsanleitung (1.2.0–1.2.3, 27.10.2026)
- [x] 1.3 — Neues Gesicht und sichere Installation (29.10.2026)
- [x] 1.4 — Bilder nur noch nach Anmeldung erreichbar (1.4.0–1.4.1, 30.10.2026)

### Feinschliff und Pflege

- [x] 1.5 — Alle Einstellungen an einer Stelle (1.5.0–1.5.1, 04.11.2026)
- [x] 1.6 — Einladung per E-Mail und sichere Kontoverwaltung (1.6.0–1.6.3, 04.11.2026)
- [x] 1.7 — Zugangsschlüssel für Datenbanken per Knopf prüfen (04.11.2026)
- [x] 1.8 — Seitenleiste folgt sofort, Gruppen bleiben zugeklappt (1.8.0–1.8.1, 04.11.2026)
- [x] 1.9 — Status „CIB“, verstellbare Karten, aufgeräumte Tags (1.9.0–1.9.1, 07.11.2026)
- [x] 1.9.x — Sicherheitsupdates und monatlicher Versions-Check (1.9.2–1.9.5, 09.11.2026)
- [x] 1.10 — Umstieg auf Node.js 26 (09.11.2026, Tag v1.10.0)
- [x] 1.10.1 — Lesbarer aktiver Menüpunkt, Reiterleiste im Profil (12.11.2026, Tag v1.10.1)
- [x] 1.10.2 — Korrekturversion (13.11.2026, Tag v1.10.2) <span style="color:red">(13.11.2026, 09:27)</span>
  - Ausgewählte Knöpfe überall lesbar: `text-primary-text` an sechs Stellen; dafür ist der
    Markentextton in Retro 90s dunkel (`#eb5870`) und Modern dunkel (`#8691f8`) eine Spur heller,
    weil der Ton aus 1.10.1 dort auf der getönten Kartenfläche nur 4,13 bzw. 4,42 : 1 erreichte.
    Im Browser gemessen: 4,61–7,13 : 1 in allen sechs Themes (Variante A2 aus dem
    Abnahme-Artifact).
  - Hinweis „Noch ohne Wirkung“ am MFA-Schalter, Kasten mit gelber Kante (Variante B2); entfällt
    mit 1.11.
  - Admin-Einstellungen vor dem Speichern geprüft
    ([appSettingsInput.ts](../src/lib/settings/appSettingsInput.ts)): feste Feldliste mit Typ,
    422 mit lesbarer Meldung, 400 bei kaputtem JSON. Dazu die Rückmeldung in der Oberfläche:
    Scheitert das Speichern von Sprache, Schriftgröße oder MFA-Schalter, springt die Auswahl
    zurück, und darunter steht der Grund (Text mit roter Kante, Variante C2).
- [x] 1.10.3 — Sicherheitskorrektur Zwei-Faktor-Anmeldung (27.11.2026, Version 1.10.3) <span style="color:red">(27.11.2026, 15:12)</span>
  - Lücke geschlossen: Der `jwt`-Callback übernahm `mfaPending` aus dem Update des Browsers, die
    Verify-Route legte keinen Nachweis ab; mit dem Passwort allein ließ sich der Code überspringen
    (Codebook `security.md`, Prüfung vom 17.11.2026). Jetzt stellt die Route nach einem gültigen Code
    einen HMAC-Nachweis aus, gebunden an Nutzer und Sitzungs-ID (`sid`), und nur er hebt den
    Wartezustand auf ([mfaProof.ts](../src/lib/auth/mfaProof.ts)).
  - Kontosperre für Codes: falsche Codes zählen auf demselben Zähler wie falsche Passwörter, fünf
    Fehlversuche sperren 15 Minuten, verdoppelnd bis 24 Stunden; gesperrte Konten werden nicht
    geprüft ([lockout.ts](../src/lib/auth/lockout.ts), [totpCheck.ts](../src/lib/auth/totpCheck.ts)).
    Gilt für `verify`, `disable` und `setup`, die als Teil von `/api/auth` im Proxy öffentlich sind
    und deshalb jede für sich schützen müssen; `disable` und `setup` lehnen Sitzungen im
    Wartezustand ab. Bei Konten mit zweitem Faktor setzt erst der richtige Code den Zähler zurück,
    nicht schon das Passwort.
  - Zwei Tests mit `node --test` in der CI (`mfaProof.test.mjs`, `lockout.test.mjs`).
  - Bewusst nicht Teil dieser Version, weiter offen aus demselben Codebook-Abschnitt: Cookie und
    JWT tragen fest `maxAge` 168 Stunden statt der Restlaufzeit, und `lastSeen` gleitet nicht bei
    jeder Anfrage (`src/proxy.ts`).
- [x] 1.10.4 — Reiter-Leiste, lesbare Statusfarben, Theme ohne Aufblitzen (28.11.2026, Version 1.10.4) <span style="color:red">(28.11.2026)</span>
  - Reiter-Leiste (Codebook `product-standards.md`, Ergänzung 18.11.2026, Variante A aus dem Artifact):
    aktiver Reiter im Profil und aktiver Knopf des Ansichts-Umschalters als
    `bg-primary/10 text-primary-text-strong ring-1 ring-inset ring-primary/55`, der Reiter in 600; Höhen 32/42/36 px
    unverändert. Neues Token `--primary-text-strong` (nur in Retro 80s und 90s dunkel heller, `#f864b1`, `#ec7383`).
    Gerechnet 4,65–8,46 : 1.
  - Statusfarben (Variante C aus dem Artifact): vier Tokens `--status-ok`, `--status-ok-text`, `--status-warn`,
    `--status-warn-text` in allen sechs Themes. Zeilen und Plaketten mit farbiger Schrift im lesbaren Ton,
    Hinweisflächen mit Fließtext mit 3-px-Kante und Symbol in Farbe, Schrift normal; Orange und Gelb gehen in der
    Warnfarbe auf. 33 Zeilen in 9 Dateien. Heute in den hellen Themes 1,0–2,6 : 1, danach Schrift ≥ 4,5 : 1 und
    Kante/Symbol ≥ 3 : 1, gerechnet.
  - Theme ohne Aufblitzen: Skript `THEME_INIT_SCRIPT` im `<head>` ([layout.tsx](../src/app/layout.tsx)) setzt Hell/Dunkel
    und Theme vor dem ersten Zeichnen; behebt zugleich, dass eingeklappte Seitenleiste und Anmeldeseiten das gewählte
    Theme nie bekamen.
  - **Nicht im Browser gemessen** (Chromium startet auf dem Entwicklungsrechner nicht, `libnspr4` fehlt): Kontraste
    gerechnet, das Aufblitzen nur am gebauten HTML und an einer Attrappe geprüft.

## Geplant

Abgeglichen am 12.11.2026 gegen den Bauplan und den Code, von Dennis am 13.11.2026 vollständig
übernommen. Je Punkt: was heute im Code steht (Ist), was geplant ist (Soll), was vorher zu klären ist.

### 1.10.5 — Korrekturversion <span style="color:red">(27.11.2026)</span>

- [ ] **Zwei weitere Stellen mit zu blasser Statusfarbe.** <span style="color:red">(27.11.2026)</span>
  - Ist: Das Protokollfeld der Migration ([admin/settings/page.tsx:446](../src/app/(app)/admin/settings/page.tsx#L446),
    Hintergrund `bg-black/40`) ist in den hellen Themes für alle vier Zeilenfarben zu blass (1,6–2,7 : 1). Die
    Zustands-Plaketten der Sammlung (`CONDITION_COLORS` in [types.ts](../src/components/views/types.ts), Mint,
    Sehr gut, Gut, Gebraucht, Schlecht) haben denselben Fehler, auch in Rot und Cyan.
  - Soll: in allen sechs Themes ≥ 4,5 : 1, möglichst mit den Status-Tokens aus 1.10.4; für Rot und Cyan sind
    eigene Werte nötig. Gemessen im Browser.
  - Designänderung: vorher per Artifact bestätigen lassen (Protokollfeld: anderer Hintergrund?).
  - Entschieden im Artifact <span style="color:red">(29.11.2026)</span>: Plaketten **Variante B**, volle Farbfläche
    (feste Füllungen Tailwind-500, Schrift `neutral-950`, 5,2–10,4 : 1, in allen Themes gleich, kein neues Token,
    lesbar auch auf dem Titelbild). Protokollfeld **Variante F**: Fläche `bg-muted`, Text neutral, nur ✓ ✗ ▶ in
    Farbe. Dazu repariert: der Zustandsstreifen der Buchrücken-Ansicht war unsichtbar (Textklasse als Hintergrund).
  - Stand <span style="color:red">(29.11.2026)</span>: umgesetzt, noch nicht committet; tsc, Lint und Build sauber.
    Messung im Browser steht aus (Chromium startet hier nicht).

### 1.10.6 — Korrekturversion <span style="color:red">(29.11.2026)</span>

- [ ] **Fehlerrot als Schrift zu blass.** <span style="color:red">(29.11.2026)</span>
  - Ist: `text-destructive` (Token `--destructive`) erreicht als Schrift auf der Muted-Fläche in allen sechs Themes
    nur 3,2–4,4 : 1 (Retro 90s hell 3,24, Modern dunkel 3,89). Betroffen ist jede Fehlerzeile der App, sofern sie
    auf `bg-muted` oder einer Tönung steht. Gerechnet beim Artifact zu 1.10.5, nicht im Browser gemessen.
  - Soll: neues Token `--destructive-text` je Theme (Schrift ≥ 4,5 : 1 auf bg, card, muted und auf eigener
    10 %-Tönung), die Fläche und Kante bleiben bei `--destructive`. Alle `text-destructive`-Stellen prüfen und
    umstellen, wo sie Schrift sind (nicht bei Kante, Symbol oder Knopffläche).
  - Vorher zu klären: Zahl der Stellen (grep), Designänderung per Artifact bestätigen lassen (Varianten wie bei
    den Statusfarben in 1.10.4). Gemessen im Browser.

### 1.11 — Zwei-Faktor-Pflicht durchsetzen

- [ ] Ist: `AppSettings.requireMfa` ([schema.prisma:168](../prisma/schema.prisma#L168)) wird auf
  der Einstellungsseite gesetzt und gespeichert, sonst liest ihn kein Code.
- [ ] Soll: Ist der Schalter an, führt jede Anmeldung eines Kontos ohne zweiten Faktor zuerst zur
  Einrichtung. Bis dahin sind alle anderen Seiten und Schnittstellen gesperrt, serverseitig geprüft
  und nicht nur in der Oberfläche. Der Hinweis „Noch ohne Wirkung“ aus 1.10.2 entfällt (Kommentar
  „Remove with 1.11“ in [admin/settings/page.tsx](../src/app/(app)/admin/settings/page.tsx)).
- [ ] Vorher: den Guide zu Middleware/Proxy in `node_modules/next/dist/docs/` lesen (siehe
  [AGENTS.md](../AGENTS.md)).
- Grundlage: `PLAN.md:281`.

### 1.12 — Gelöschte Konten endgültig entfernen, Datenschutzseite

- [ ] Ist: [me/delete/route.ts:20](../src/app/api/me/delete/route.ts#L20) setzt nur `deletedAt`;
  Sammlungen, Einträge, Bilder und persönliche Angaben bleiben unbegrenzt gespeichert.
- [ ] Soll: 30 Tage Frist, in der sich die Löschung rückgängig machen lässt. Danach wird das Konto
  mit allen Sammlungen, Einträgen und Bilddateien auf der Platte endgültig gelöscht, durch einen
  regelmäßigen Lauf im Server.
- [ ] Soll: Seite `/privacy`, die in einfachen Worten erklärt, was RetroMan speichert, wie lange, und
  welche externen Datenbanken bei einer Suche angefragt werden.
- [ ] Vorher klären: Wer macht eine Löschung rückgängig, die Person selbst durch erneute Anmeldung
  oder ein Administrator?
- Grundlage: `PLAN.md:293` und DSGVO-Abschnitt des Bauplans.

### 1.13 — Strengere Sicherheitsregeln für den Browser

- [ ] Ist: [next.config.ts:4](../next.config.ts#L4) setzt fünf Security-Header, aber weder
  `Content-Security-Policy` noch `Strict-Transport-Security`.
- [ ] Soll: CSP nach dem Next-Guide (Nonce für Skripte). `img-src` muss alles erlauben, woher Cover
  tatsächlich geladen werden, das vorher prüfen. HSTS nur bei verschlüsselter Verbindung, nicht auf
  der internen HTTP-Adresse (seit 1.2 sind beide Wege erlaubt).
- [ ] Dabei bedenken <span style="color:red">(27.11.2026)</span>: Das Skript in [layout.tsx](../src/app/layout.tsx)
  (`THEME_INIT_SCRIPT`, seit 1.10.4) steht inline im `<head>` und braucht in der CSP eine Nonce oder einen Hash,
  sonst stellt es das Theme nicht mehr vor dem Zeichnen ein.
- Grundlage: `PLAN.md:343`; Codebook `security.md`.

### 1.14 — Cover und Treffer passend zur eigenen Region, MobyGames

- [ ] Ist: `User.preferredRegion` ([schema.prisma:99](../prisma/schema.prisma#L99), Standard
  `PAL-EU`) und `CollectionSettings.regionOverride` (:371) sind angelegt, aber ohne Verwendung.
  `mobyGamesKey` wird gespeichert ([route.ts:10](../src/app/api/admin/settings/route.ts#L10)), aber
  nicht gelesen.
- [ ] Soll: Die Suche zeigt Treffer der eigenen Region zuerst, andere aufklappbar dahinter; je
  Sammlung umstellbar (z. B. eine Sammlung mit US-Importen). MobyGames als weitere Cover-Quelle für
  Spiele.
- Grundlage: `PLAN.md:47` und `:63`.

### 1.15 — Marktwert der Spiele über PriceCharting

- [ ] Wartet auf: einen Zugang zu PriceCharting (Schlüssel).
- [ ] Ist: `pricechartingKey` wird gespeichert, nichts liest ihn.
- [ ] Soll: Marktwert je Spiel holen und zwischenspeichern; die Statistik zeigt „Wert heute“ neben
  dem Kaufpreis.
- [ ] Vorher klären: Nutzungsbedingungen der Schnittstelle, wie oft aktualisiert wird.
- Grundlage: `PLAN.md:39` und Abschnitt Statistiken (Gesamtwert).

### 1.16 — Import aus Tabellen mit Spaltenzuordnung

- [ ] Ist: [import/route.ts](../src/app/api/import/route.ts) nimmt nur das eigene JSON-Format an.
- [ ] Soll: CSV hochladen, Spalten der Datei anzeigen, jeder Spalte ein Feld zuordnen (auch eigene
  Felder), Vorschau, dann importieren.
- [ ] Vorher klären: eine neue Abhängigkeit zum Lesen von CSV nur nach Absprache.
- Grundlage: `PLAN.md:258`.

### 1.17 — Foto der Grading-Hülle

- [ ] Ist: `GradingInfo.caseImagePath` ([schema.prisma:345](../prisma/schema.prisma#L345)) ist
  angelegt, aber ohne Verwendung; die Note selbst lässt sich schon eintragen.
- [ ] Soll: Foto der Hülle über den seit 1.4 geschützten Bildweg hochladen und im Eintrag zeigen.
- Grundlage: `PLAN.md:249`.

## Beim Abgleich nicht aufgenommen

Am 12.11.2026 aus dem Bauplan bewusst nicht übernommen:

- Wunschliste: in 0.1.9 absichtlich entfernt.
- Spenden-Link: schon umgesetzt (`AppSettings.donationUrl`).
- `CONTRIBUTING.md` und Abzeichen „Made with Claude Code“: geringer Nutzen für eine selbst
  betriebene App.
