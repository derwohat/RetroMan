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
| Feinschliff und Pflege | 1.5–1.14 | erledigt, 04.11.–01.12.2026 <span style="color:red">(13.11.2026, 09:27)</span> <span style="color:red">(27.11.2026, 15:12)</span> <span style="color:red">(30.11.2026)</span> <span style="color:red">(30.11.2026, 1.12)</span> <span style="color:red">(01.12.2026, 1.14)</span> |
| Geplant | 1.15–1.22 | alles erledigt oder gestrichen <span style="color:red">(13.11.2026, 09:27)</span> <span style="color:red">(27.11.2026, 15:12)</span> <span style="color:red">(30.11.2026)</span> <span style="color:red">(01.12.2026, 1.18)</span> <span style="color:red">(03.12.2026, 1.18 gestrichen, 1.21)</span> <span style="color:red">(16.12.2026, 1.22)</span> |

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

- [x] 1.10.5 — Zustands-Plaketten und Protokollfeld lesbar (30.11.2026, mit Version 1.10.6 ausgeliefert) <span style="color:red">(30.11.2026)</span>
  - Die fünf Zustands-Plaketten (`CONDITION_COLORS` in [types.ts](../src/components/views/types.ts)) sind kleine
    ausgefüllte Farbflächen (feste Füllungen Tailwind-500, Schrift `neutral-950`, 5,2–10,4 : 1), in allen Themes
    gleich, kein neues Token, lesbar auch auf dem Titelbild (Variante B aus dem Artifact). Heute-Stand vorher in den
    hellen Themes 1,0–2,4 : 1.
  - Protokollfeld der Migration ([admin/settings/page.tsx](../src/app/(app)/admin/settings/page.tsx), Komponente
    `MigrationLogLine`): Fläche `bg-muted`, Text neutral, nur ✓ ✗ ▶ in Farbe (Variante F). Vorher 1,3–3,4 : 1 in den
    hellen Themes.
  - Dazu repariert: Der Zustandsstreifen der Buchrücken-Ansicht war unsichtbar (eine Textklasse als Hintergrund); die
    Füllklasse steht jetzt vorn, `SpineView` blieb unverändert.
- [x] 1.10.6 — Fehlerrot lesbar, Schrift auf roten Flächen (30.11.2026, Version 1.10.6) <span style="color:red">(30.11.2026)</span>
  - Neue Tokens `--destructive-text` und `--destructive-foreground` in allen sechs Theme-Blöcken. Vorher erreichte
    rote Schrift 3,2–4,4 : 1 (auf Tönung 2,8–3,8, gedämpfte ✕-Knöpfe 1,8–2,6), weiße Schrift auf roter Fläche in den
    drei dunklen Themes 3,76 : 1.
  - Variante B „Je nach Form“ aus dem Artifact: Kurze Zeilen, Knopfbeschriftungen und Überschriften (41 Stellen)
    nehmen `text-destructive-text` (6,4–6,6 : 1 auf Fläche, 5,5–6,0 : 1 auf Tönung). Hinweisboxen mit Fließtext
    (FormDialog, Sammlungs-Liste, Dienst-Test, Gefahrenzone) zeigen 3-px-Kante und ⚠ in `--destructive`, Schrift
    normal. Die sieben gedämpften ✕-Knöpfe sind neutral und werden erst beim Darüberfahren rot.
  - D: Schrift auf roten Flächen (`text-destructive-foreground`, 6 Stellen) ist in den dunklen Themes `#0a0a0a`
    (5,26 : 1). Flächen, Ränder und Symbole bleiben `--destructive` (≥ 3,24 : 1).
  - Mit ausgeliefert (kein Roadmap-Punkt, Rollout aus dem Codebook): Commit 46f8fb1, Mobile-Standard „Mobile Ansicht,
    Ergänzung“ (Codebook 2.18.0), Regeln 2–5: 44-px-Fingerziele, abgesetzte Löschknöpfe in den Karten der Benutzerliste,
    Umbruch von E-Mail-Adressen und Servernamen an Punkten. Im Changelog als eigene Zeile 1.10.6.
  - 20 Dateien plus `globals.css`. **Nicht im Browser gemessen** (Chromium startet auf dem Entwicklungsrechner nicht):
    Kontraste gerechnet, die Werte im gebauten CSS gegen die Rechnung geprüft.

- [x] 1.10.7 — Schalter „MFA erzwingen“ entfernt, Warnzeichen lesbar (30.11.2026, Version 1.10.7) <span style="color:red">(30.11.2026)</span>
  - Weil 2FA freiwillig bleibt (1.11 gestrichen), entfallen der Schalter „MFA für alle Benutzer erzwingen“ in
    `admin/settings/page.tsx`, sein Hinweis und sechs Textschlüssel in Deutsch, Englisch und Französisch.
    `appSettingsInput.ts` kennt `requireMfa` nicht mehr (PUT antwortet „Unbekannte Einstellung“). Die Spalte
    `AppSettings.requireMfa` ([schema.prisma:168](../prisma/schema.prisma#L168)) bleibt ungenutzt, keine Migration.
  - Dazu, im Browser nachgemessen: das ⚠ in den roten Hinweisboxen und im Symbolkreis der Gefahrenzone lag in
    Retro 90s hell bei 2,86 bzw. 2,74 : 1 (gerechnet 3,24, Tönung unter dem Symbol nicht berücksichtigt), jetzt
    `text-destructive-text`, mindestens 5,4 : 1. 468 Werte in sechs Themes, alle über dem Ziel.
- [x] 1.14.1 — Sicherheitskorrektur Import (01.12.2026, Version 1.14.1) <span style="color:red">(01.12.2026)</span>
  - Fund beim Lesen vor 1.16: [import/route.ts](../src/app/api/import/route.ts) lud mit `prisma.collection.findMany` die
    Sammlungen **aller** Personen. Ein Import konnte Einträge an eine fremde Sammlung hängen, per Namen oder über die
    Rückfallsammlung (die erste Sammlung irgendeiner Person). Jetzt `where: { userId }`. Gegenprobe mit zwei Wegwerf-Konten:
    gegen 1.14.0 landeten 4 von 5 Beispieleinträgen in der Sammlung des Administrators, gegen die Korrektur keiner.
    Keine Migration; bereits falsch zugeordnete Einträge werden nicht verschoben (Hinweis im Changelog).

## Geplant

Abgeglichen am 12.11.2026 gegen den Bauplan und den Code, von Dennis am 13.11.2026 vollständig
übernommen. Je Punkt: was heute im Code steht (Ist), was geplant ist (Soll), was vorher zu klären ist.

### ~~1.11 — Zwei-Faktor-Pflicht durchsetzen~~ <span style="color:red">(30.11.2026, gestrichen)</span>

Gestrichen von Dennis am 30.11.2026: **2FA bleibt freiwillig** (wie im Codebook, `user-management.md`: „2FA ist
optional, nicht Pflicht“). Der Schalter „MFA für alle Benutzer erzwingen“ und der Hinweis „Noch ohne Wirkung“ aus
1.10.2 haben damit keinen Zweck mehr; ihr Rückbau ist noch offen und wird gesondert geplant. Die folgenden Versionen
behalten ihre Nummern.

<details><summary>Frühere Fassung</summary>

~~Ist: `AppSettings.requireMfa` wird auf der Einstellungsseite gesetzt und gespeichert, sonst liest ihn kein Code.
Soll: Ist der Schalter an, führt jede Anmeldung eines Kontos ohne zweiten Faktor zuerst zur Einrichtung, bis dahin sind
alle anderen Seiten und Schnittstellen serverseitig gesperrt. Grundlage: `PLAN.md:281`.~~

</details>

### 1.12 — Gelöschte Konten endgültig entfernen, Datenschutzseite <span style="color:red">(erledigt 30.11.2026, v1.12.0)</span>

- [x] Ist: [me/delete/route.ts:20](../src/app/api/me/delete/route.ts#L20) setzt nur `deletedAt`;
  Sammlungen, Einträge, Bilder und persönliche Angaben bleiben unbegrenzt gespeichert.
- [x] Soll: 30 Tage Frist, in der sich die Löschung rückgängig machen lässt. Danach wird das Konto
  mit allen Sammlungen, Einträgen und Bilddateien auf der Platte endgültig gelöscht, durch einen
  regelmäßigen Lauf im Server.
- [x] Soll: Seite `/privacy`, die in einfachen Worten erklärt, was RetroMan speichert, wie lange, und
  welche externen Datenbanken bei einer Suche angefragt werden.
- [x] Geklärt <span style="color:red">(30.11.2026)</span>: Die Person macht eine Löschung selbst rückgängig, durch Anmeldung innerhalb der 30 Tage.
- [x] Entschieden mit Dennis <span style="color:red">(30.11.2026)</span>:
  - **Konto-Zustand:** `deletedAt` bedeutet heute „selbst gelöscht“ und „vom Admin deaktiviert“ zugleich
    ([admin/users/[id]/route.ts:54](../src/app/api/admin/users/[id]/route.ts#L54) setzt dasselbe Feld). Ein neues,
    leeres Feld nur für die Selbstlöschung (Arbeitsname `deletionRequestedAt`, nullable, Migration fügt nur eine
    Spalte hinzu) steuert die Frist; der Lauf trifft ausschließlich diese Konten. Admin-Deaktivierung bleibt
    unbegrenzt und ändert sich nicht.
  - **Rückgängig:** Heute sperrt [config.ts:225](../src/lib/auth/config.ts#L225) die Anmeldung bei `deletedAt`.
    Für selbstgelöschte Konten innerhalb der Frist wird sie erlaubt (Passwort und, falls aktiv, Code), danach steht
    ein Hinweis „Deine Löschung ist zurückgenommen“ und das Konto ist wieder normal. Nach Ablauf der Frist keine Anmeldung.
  - **Lauf:** im Server-Prozess, einmal täglich (Instrumentation von Next.js; dort gibt es heute keinen Zeitgeber).
    RetroMan läuft als eine Instanz, eine Sperre gegen Doppellauf ist nicht nötig, ein zweiter Lauf am selben Tag
    wäre aber harmlos (idempotent). Beim Löschen auch die Dateien in `uploads` entfernen: Die Kaskade der Datenbank
    löscht nur Zeilen.
  - **`/privacy`:** einfache Erklärung für Angehörige, **ohne** Betreiberangaben und ohne Einstellungsfelder, weil jede
    Instanz selbst gehostet und selbstverantwortlich ist. Inhalt: was gespeichert wird, wie lange (30 Tage nach einer
    Selbstlöschung), welche externen Datenbanken bei einer Suche angefragt werden.
  - **Stand** <span style="color:red">(30.11.2026)</span>: Alles gebaut: Löschfrist, Anmeldung in der Frist (bei 2FA erst nach dem
    Code), täglicher Lauf mit Dateilöschung, Hinweis „Löschung zurückgenommen“ und die öffentliche Seite `/privacy` (Aufbau B,
    „Ein Text zum Lesen“, in Deutsch, Englisch, Französisch; Links auf der Anmeldeseite und im Profil unter „Datenschutz (DSGVO)“).
    Dazu: Der einzige Admin kann sich nicht mehr selbst löschen (409; vorher ging es). Ende-zu-Ende gegen ein lokal gebautes
    Abbild geprüft (27 Fälle, gegen das Abbild 1.10.7 scheitern davon 16), `/privacy` im Browser gesehen (drei Farbthemen, drei
    Sprachen, Handy-Breite; Textkontrast mindestens 4,75:1) und der Update-Pfad über eine mit 1.10.7 angelegte Datenbank geprüft.
    Noch nicht im Browser gesehen: der Hinweis „Löschung zurückgenommen“ und die Anzeige „Löschung vorgemerkt“ in der Benutzerliste.
  - **Vor dem Bau zu prüfen (erledigt):** Kann sich der letzte Admin selbst löschen ([me/delete/route.ts](../src/app/api/me/delete/route.ts))?
    Dann stünde die Instanz ohne Admin da. Und der Guide zu Instrumentation in `node_modules/next/dist/docs/`
    (siehe [AGENTS.md](../AGENTS.md)).
- Grundlage: `PLAN.md:293` und DSGVO-Abschnitt des Bauplans.

### 1.13 — Strengere Sicherheitsregeln für den Browser <span style="color:red">(erledigt 30.11.2026, v1.13.0)</span>

- [x] Ist: [next.config.ts:4](../next.config.ts#L4) setzt fünf Security-Header, aber weder
  `Content-Security-Policy` noch `Strict-Transport-Security`.
- [x] Soll: CSP nach dem Next-Guide (Nonce für Skripte). `img-src` muss alles erlauben, woher Cover
  tatsächlich geladen werden, das vorher prüfen. HSTS nur bei verschlüsselter Verbindung, nicht auf
  der internen HTTP-Adresse (seit 1.2 sind beide Wege erlaubt).
- [x] Dabei bedenken <span style="color:red">(27.11.2026)</span>: Das Skript in [layout.tsx](../src/app/layout.tsx)
  (`THEME_INIT_SCRIPT`, seit 1.10.4) steht inline im `<head>` und braucht in der CSP eine Nonce oder einen Hash,
  sonst stellt es das Theme nicht mehr vor dem Zeichnen ein.
- Grundlage: `PLAN.md:343`; Codebook `security.md`.
- [x] Entschieden mit Dennis <span style="color:red">(30.11.2026)</span>:
  - **Bilder:** `img-src 'self' blob: data: https:`. Die Cover lädt der Browser direkt vom Fremdserver (gespeichert ist die
    ursprüngliche Adresse in `images.url`, im Formular lässt sich eine eigene eintragen); eine feste Liste würde gespeicherte Cover
    brechen. Cover auf den Server zu laden wäre ein eigenes Vorhaben (Privatsphäre, dann `img-src 'self'`), nicht eingeplant.
  - **Einführung:** scharf, vorher selbst im Browser durchgespielt (kein Report-Only, kein Schalter).
  - **Stile:** Skripte streng (Nonce + `'strict-dynamic'`), Stile `'unsafe-inline'` (24 `style`-Attribute, eine Nonce deckt keine Attribute).
  - **HSTS:** aus `X-Forwarded-Proto` (erster Wert `https`), ein Jahr, ohne `includeSubDomains`, ohne Preload; nie auf der internen HTTP-Adresse.
  - **Kein `upgrade-insecure-requests`:** Es würde die interne HTTP-Adresse (seit 1.2) unbrauchbar machen.
- **Stand** <span style="color:red">(30.11.2026)</span>: Umgesetzt in `src/lib/security/csp.ts` (Regel, Nonce, HSTS), `src/proxy.ts` (`pass()` setzt Nonce und
  Regel auf Anfrage und Antwort, HSTS auf jeder Antwort bei `https`) und `src/app/layout.tsx` (liest `x-nonce`, das Theme-Skript trägt
  sie; das Lesen der Header macht alle Seiten dynamisch). 8 Unit-Tests, CI-Schritt „Test content security policy and HSTS“.
  Im Browser über alle Seiten, drei Ansichten, Profil-Reiter, Formular (Bild-Adresse, Upload, Scanner mit Kamera-Attrappe) gegen ein lokal
  gebautes Abbild durchgespielt: **0 Verstöße**. Gegenprobe: ein ohne Nonce eingeschleustes Skript und ein `onerror` laufen nicht und
  werden gemeldet; Nonce und Regel eines Clients werden ersetzt. **Fund beim Prüfen:** `Permissions-Policy: camera=()` stand seit dem
  ersten Commit (15.06.2026) in `next.config.ts` und sperrt die Kamera auch für RetroMan selbst, der Scanner meldete „Kamerazugriff verweigert“
  (in Chromium; ohne den Header lief er). Jetzt `camera=(self)`. Mit dazu: Linkfarbe der Anmeldeseiten auf `--primary-text` (Variante A,
  gewählt am 30.11.2026). **Nicht geprüft:** `next dev` (dort braucht React `unsafe-eval`, im Code vorgesehen, Entwicklungsserver nicht gestartet),
  HSTS hinter einem echten Reverse Proxy mit TLS (nur mit gesetztem Header geprüft).

### 1.14 — Cover und Treffer passend zur eigenen Region <span style="color:red">(01.12.2026, MobyGames als eigener Punkt 1.18)</span> <span style="color:red">(erledigt 01.12.2026, v1.14.0)</span>

- [x] Ist: `User.preferredRegion` ([schema.prisma:99](../prisma/schema.prisma#L99), Standard
  `PAL-EU`) und `CollectionSettings.regionOverride` (:371) sind angelegt, aber ohne Verwendung.
- [x] Soll: Die Suche zeigt Treffer der eigenen Region zuerst, andere aufklappbar dahinter; je
  Sammlung umstellbar (z. B. eine Sammlung mit US-Importen). <span style="color:red">(01.12.2026)</span>
- Entschieden am 01.12.2026 <span style="color:red">(01.12.2026)</span>: drei Zonen (PAL-EU, NTSC-U, NTSC-J); Region im Profil und je Spiele-Sammlung
  (Knopf in der Kopfzeile, „Wie im Profil“ als Standard); Reihenfolge eigene Region, dann „Region
  unbekannt“ (rund die Hälfte aller Einträge in TheGamesDB hat keine Angabe, sie werden nie
  ausgeblendet), dann die übrigen Regionen zugeklappt. Das Land eines Eintrags gilt vor seiner Region
  (TheGamesDB führt die USA mal als NTSC, mal als NTSC-U). Region und Land liefert TheGamesDB je
  Eintrag, stehen aber nicht in der veröffentlichten Beschreibung (am 01.12.2026 gegen 100 echte
  Treffer geprüft). Nur Spiele; die übrigen Medienarten kennen keine Regionen.
- Grundlage: `PLAN.md:47` und `:63`.

### ~~1.15 — Marktwert der Spiele über PriceCharting~~ <span style="color:red">(02.12.2026, gestrichen)</span>

- **Gestrichen am 02.12.2026 (Dennis):** <span style="color:red">(02.12.2026)</span> **keine kostenpflichtigen Abos in RetroMan.** Die Schnittstelle von PriceCharting gibt es nur mit dem Abo „Legendary“
  (siehe unten), und sie liefert ohnehin nur Dollar. Die Nummer 1.15 bleibt frei, keine andere Version rückt auf (wie bei 1.11).
  Der Schlüssel `pricechartingKey` in den App-Einstellungen bleibt vorerst ungenutzt. **Regel für künftige Quellen:** nur Dienste mit kostenlosem Zugang; vor jeder neuen Quelle klären, ob er kostenlos ist und bleibt.

- [ ] Wartet auf: einen Zugang zu PriceCharting (Schlüssel).
- [ ] Ist: `pricechartingKey` wird gespeichert, nichts liest ihn.
- [ ] Soll: Marktwert je Spiel holen und zwischenspeichern; die Statistik zeigt „Wert heute“ neben
  dem Kaufpreis.
- [ ] Vorher klären: Nutzungsbedingungen der Schnittstelle, wie oft aktualisiert wird.
- **Kosten** <span style="color:red">(02.12.2026)</span>: Die Schnittstelle gibt es nur mit dem Abo „Legendary“ (Preisseite: 49 US-Dollar im Monat, Seite mehrere Jahre alt, Betrag vor dem
  Abschluss prüfen); „Free“ und „Collector“ haben keinen Zugang, kostenlose Schlüssel gibt es nicht. Das Abo braucht Dennis' Entscheidung, bevor 1.15 gebaut wird.
- **Anforderung von Dennis, 02.12.2026** <span style="color:red">(02.12.2026)</span>: PriceCharting zeigt nur die amerikanischen Preise, gebraucht werden deutsche oder europäische (Euro).
  Recherche am 02.12.2026 (Webseiten von PriceCharting, nicht die Schnittstelle selbst ausprobiert, es fehlt der Schlüssel):
  - Preise sind **US-Dollar**; die Seite hat einen Währungsumschalter, ob die Schnittstelle eine Währung oder Region als Parameter
    kennt, ist **nicht belegt** (die Dokumentation nennt keinen).
  - PriceCharting führt **PAL-Ausgaben als eigene Einträge** („PAL Playstation 5“ usw.), die Preise stammen aus verkauften Angeboten
    auf eBay und anderen Märkten. Ein Spiel hat also eine eigene PAL-Zeile mit europäischer Preisbasis, nur in Dollar angegeben.
  - Lizenz: Schnittstelle und CSV sind **nur für den internen Gebrauch**; Weitergabe an Dritte oder Einbau in eine Anwendung, die
    andere nutzen, braucht eine kommerzielle Lizenz. Zum Zwischenspeichern steht dort nichts. Für eine selbst betriebene Instanz
    eines Haushalts liegt „intern“ nahe, bei einer Instanz für mehrere Personen ist es offen.
  - Ein **Euro-Preisführer mit Schnittstelle** (für Retro-Spiele, PAL) wurde nicht gefunden.
  - Mögliche Wege: (A) PAL-Zeilen von PriceCharting holen und mit dem Referenzkurs der EZB in Euro umrechnen, in der Oberfläche als
    „umgerechnet“ gekennzeichnet; (B) nur ein von Hand gepflegtes Feld „Marktwert“ ohne Schnittstelle; (C) 1.15 zurückstellen, bis
    eine Euro-Quelle gefunden ist. ~~Noch nicht entschieden.~~ <span style="color:red">(02.12.2026, entschieden: Weg A. PAL-Zeilen holen, mit dem EZB-Referenzkurs in Euro umrechnen, als „umgerechnet“ kennzeichnen. Vor dem Bauen mit dem Schlüssel prüfen: kennt die Schnittstelle PAL, wie wird gecacht, ist die Nutzung der Instanz „intern“ im Sinne der Lizenz.)</span>
- Grundlage: `PLAN.md:39` und Abschnitt Statistiken (Gesamtwert).

### 1.16 — Import aus Tabellen mit Spaltenzuordnung <span style="color:red">(01.12.2026, Konzept)</span> <span style="color:red">(erledigt 02.12.2026, v1.16.0)</span>

- [x] Ist: [import/route.ts](../src/app/api/import/route.ts) nimmt nur das eigene JSON-Format an.
- [x] Soll: CSV hochladen, Spalten der Datei anzeigen, jeder Spalte ein Feld zuordnen (auch eigene
  Felder), Vorschau, dann importieren. <span style="color:red">(02.12.2026, umgesetzt als Seite „Import aus einer Tabelle“ unter `/profile/import`, Variante B, Route [import/table/route.ts](../src/app/api/import/table/route.ts))</span>
- ~~Vorher klären: eine neue Abhängigkeit zum Lesen von CSV nur nach Absprache.~~ <span style="color:red">(01.12.2026, entschieden: keine neue Abhängigkeit)</span>
- Entschieden am 01.12.2026 <span style="color:red">(01.12.2026)</span>:
  - **Eigener kleiner CSV-Leser**, keine neue Abhängigkeit. Erkennt Trennzeichen Komma, Semikolon (deutsches Excel) und
    Tab, Anführungszeichen mit Zeilenumbruch in der Zelle und doppelte Anführungszeichen, ein BOM am Anfang, leere Zeilen.
  - **Zeichensatz:** UTF-8, bei ungültigen Bytes Windows-1252. Die Vorschau nennt, was erkannt wurde.
  - **Gelesen wird im Browser.** Vorschau und Spaltenzuordnung brauchen keinen Rundlauf; zum Server gehen nur fertige
    Zeilen, und **der Server prüft jede Zeile erneut** (nie dem Browser vertrauen).
  - **Ziel:** eine Zielsammlung wählen (nur eigene, seit 1.14.1); optional eine Spalte „Sammlung“, die je Zeile überschreibt.
    Ein unbekannter Name wird in der Vorschau markiert, nie still in eine andere Sammlung gelegt.
  - **Zielfelder:** die festen Felder (Titel, Jahr, Zustand, Status, Kaufpreis, Kaufdatum, Laden, Lagerort, Anzahl, Barcode,
    Notizen, Beschreibung, Cover-Adresse, Favorit, Wunschliste) **plus die eigenen Felder der gewählten Sammlung**, je Feldtyp
    geprüft (Zahl, Datum, Auswahl, Ja/Nein, Text). Vorschlag der Zuordnung aus den Spaltennamen, je Import änderbar.
  - ~~**Doppelte:** gleicher Titel, gleiches Jahr, gleiche Sammlung (Groß-/Kleinschreibung egal). Die Vorschau markiert sie,
    Standard „überspringen“, umschaltbar auf „trotzdem anlegen“.~~ <span style="color:red">(01.12.2026, ersetzt, siehe „Echte Tabelle“: verglichen wird nur mit dem, was schon in RetroMan liegt)</span>
  - **Zuordnung wird nicht gemerkt** (keine neue Tabelle, keine Migration).
- **Echte Tabelle als Vorlage** <span style="color:red">(01.12.2026)</span>: Dennis' Datei `gaming.csv` (Semikolon, Dezimalkomma, `1.999,00 €`, Datum mit Punkten) ist
  keine flache Tabelle. Aus ihr folgen, entschieden am 01.12.2026:
  - **Kopfzeile wählbar:** Sie steht dort in Zeile 4; davor Titelzeile mit Legende, Leerzeile und eine Gruppenzeile
    („PRODUKT / EINKAUF / VERKAUF“). Die Seite rät die Zeile vor (erste Zeile, deren Zellen fast alle gefüllt und danach Daten
    folgen), die Auswahl ist änderbar. Zeilen davor werden nie importiert.
  - **Abschnittszeilen** (nur die erste Zelle gefüllt, z. B. „PS5“, „Switch“, „Bücher“) gelten für alle Zeilen darunter.
    Der Abschnitt wird **Wert in einem Feld** (z. B. eigenes Feld „Plattform“, wählbar wie jede Spalte), und je Abschnitt ist die
    **Zielsammlung wählbar** (z. B. Abschnitt „Bücher“ → Sammlung „Bücher“, der Rest → „Konsolenspiele“). Eine Abschnittszeile ist nie
    ein Fehler.
  - **Leerzeilen** werden still übersprungen. Eine **Summenzeile** („SUMME“ in der ersten Zelle) wird erkannt und vorab
    abgewählt; in der Vorschau lässt sich jede Zeile an- und abwählen.
  - **„Neues Feld anlegen“** in der Spaltenauswahl: Name und Typ (Text, Zahl, Datum, Auswahl, Ja/Nein) werden dort festgelegt, das Feld
    wird beim Import **in derselben Transaktion** zur Sammlung angelegt und gehört danach zu ihr (nur eigene Sammlungen). Für
    `gaming.csv`: Plattform, Lieferdatum, UVP, Amazon/eBay, Angeboten, Verkauft, Datum, NK, Überw., Gewinn, Status.
  - **Mehrfach vorkommende Zeilen bleiben einzelne Einträge** (echte Mehrfachexemplare, z. B. dreimal „Horizon Zero Dawn Remastered“).
    Die **Doppelt-Prüfung vergleicht nur mit dem, was schon in RetroMan liegt**: gleicher Titel, gleiches Jahr und, wenn zugeordnet,
    gleicher Plattform-Wert (dasselbe Spiel auf PS5 und Switch ist nicht doppelt). Standard „überspringen“, umschaltbar. Zeilen
    derselben Datei werden nie gegeneinander als doppelt markiert.
  - **Verkaufte Zeilen** (Status „Verkauft“, hier fünf) werden **übernommen**, Status und Verkaufsdaten stehen in eigenen Feldern.
    Sie zählen vorerst als Bestand in Zähler und Statistik. Ein echter Status „Verkauft“ ist ein eigener Vorschlag nach 1.16.
  - **Wertumwandlung zusätzlich:** Euro-Zeichen und Tausenderpunkt im Preis (`1.999,00 €` → 1999.00), Leerzeichen am Rand
    der Zellen werden abgeschnitten. <span style="color:red">(01.12.2026)</span>
  - **Umgesetzt abweichend vom Entwurf** <span style="color:red">(02.12.2026)</span>: Der Server legt nur Felder an, für die mindestens eine Zeile der jeweiligen
    Sammlung einen Wert hat (Entwurf: alle zugeordneten Spalten in jeder Zielsammlung). Mit `gaming.csv`: 9 neue Felder in
    „Konsolenspiele“, 3 in „Bücher“, zusammen 12 statt 18. Die Vorschau kommt vom Server (Probelauf der echten Prüfung), sie kann
    vom Import nicht abweichen. Neue Felder sind Text, Zahl oder Datum; Auswahl und Ja/Nein legt der Import nicht an.
  - **Mit ausgeliefert, Sicherheit** <span style="color:red">(02.12.2026)</span>: Gegenprobe mit zwei Konten fand dieselbe Lücke wie in 1.14.1 im Weg für einzelne Einträge:
    `POST /api/items` nahm die Sammlungsnummer ungeprüft ([items/route.ts](../src/app/api/items/route.ts)). Gegen 1.14.1 legte ein
    zweites Konto einen Eintrag in der Sammlung des Administrators an (201, im Zähler dort mitgezählt); jetzt 404. Bereits so
    angelegte Einträge werden nicht verschoben.
- Aus der Konzeptprüfung, entschieden am 01.12.2026 <span style="color:red">(01.12.2026)</span>: **ja** zu Fehlerzeilen mit Transaktion, Serverlimits und Wertumwandlung;
  **nein** zur Härtung des CSV-Exports (bleibt unverändert, siehe unten); der Rest ist Bedienung und Tests:
  - **Fehlerzeilen vor dem Import sichtbar machen:** jede Zeile mit Zeilennummer und Grund („Jahr ist keine Zahl“,
    „Titel fehlt“); Fehlerzeilen werden nicht importiert, der Rest läuft in **einer Datenbank-Transaktion** (alles oder nichts
    für die gültigen Zeilen). Der JSON-Import schluckt Fehler dagegen still als „übersprungen“ und nennt keinen Grund.
  - **Grenzen auf dem Server:** höchstens 5000 Zeilen (wie der JSON-Import), 5 MB, 100 Spalten, Zellen und Titel mit
    Längenlimit; Cover-Adressen nur `http(s)`.
  - **Wertumwandlung:** Dezimalkomma (12,50) und Punkt, Datum TT.MM.JJJJ und JJJJ-MM-TT, Zustand und Status auf Deutsch und
    Englisch (Mint/Sehr gut/Gut/Gebraucht/Schlecht, CIB/Geöffnet/Versiegelt/Bewertet), Ja/Nein/1/0/true.
  - **Laden und Lagerort:** unbekannte Werte werden wie im JSON-Import in die Liste eingetragen (Codebook `data-standards.md`
    Regel 3) und im Ergebnis genannt.
  - ~~**CSV-Export entschärfen (Formel-Einschleusung):** Zellen, die mit `=`, `+`, `-` oder `@` beginnen, führt Excel als Formel
    aus. Ein importierter Titel wie `=HYPERLINK(…)` würde im Export zur Formel. Der Export setzt dann ein `'` davor
    ([export/route.ts](../src/app/api/export/route.ts)). Der Export hat heute keine Absicherung. Eigene kleine Korrektur,
    nicht Teil von 1.16, falls nicht gewünscht.~~ <span style="color:red">(01.12.2026, nicht gewünscht, der Export bleibt wie er ist)</span>
  - **Bedienung:** Vorschau und Zuordnung auf dem Handy (390 px) in einem eigenen scrollbaren Bereich, jede Auswahl mit
    Beschriftung, Texte in de, en, fr; Tests für den Leser (alle Trennzeichen, BOM, Zeilenumbruch in der Zelle, leere Zeilen,
    Windows-1252), die Wertumwandlung und die Doppelterkennung, dazu ein Ende-zu-Ende-Lauf mit zwei Konten.
  - **Nicht in 1.16:** Import rückgängig machen, Abgleich mit TheGamesDB/Discogs beim Import (Cover und Beschreibung
    nachholen), andere Formate als CSV.
- Grundlage: `PLAN.md:258`.

### 1.16.1 — Prüfung der Verweise beim Anlegen und Bearbeiten von Einträgen <span style="color:red">(02.12.2026)</span> <span style="color:red">(erledigt 02.12.2026, v1.16.1)</span>

- Fund bei der Gegenprobe mit zwei Konten (02.12.2026): [items/[id]/route.ts](../src/app/api/items/[id]/route.ts) schrieb Feldwerte per
  Feld-Nummer, ohne zu prüfen, ob das Feld zur Sammlung des Eintrags gehört. Ein zweites Konto legte so einen Wert in ein Feld
  der Sammlung des Administrators und konnte danach Name und Sammlung dieses Feldes zurücklesen (Antwort 200, Wert gespeichert).
  Das Bearbeiten eines **fremden** Eintrags änderte nichts, antwortete aber mit 500 statt 404. Schlagworte (`tags`) wurden beim Anlegen
  und Bearbeiten ebenfalls ungeprüft angehängt.
- Korrektur: neuer Baustein `src/lib/api/itemRefs.ts` (Feld-Nummern müssen zur Sammlung des Eintrags gehören, Schlagwort-Werte zu
  einer geteilten oder eigenen Gruppe), fremder Eintrag → 404. Gegenprobe: 11 Prüfungen, vorher gegen 1.16.0 das Gegenteil.
  Dazu die Statusspalte der Importvorschau breiter (Fehlertexte brachen auf vier Zeilen um).

### 1.17 — Foto der Grading-Hülle <span style="color:red">(02.12.2026, entschieden: ein Foto, wie das Feld es vorsieht)</span> <span style="color:red">(erledigt 02.12.2026, v1.17.0)</span>

- [x] Ist: `GradingInfo.caseImagePath` ([schema.prisma:345](../prisma/schema.prisma#L345)) ist
  angelegt, aber ohne Verwendung; die Note selbst lässt sich schon eintragen.
- [x] Soll: Foto der Hülle über den seit 1.4 geschützten Bildweg hochladen und im Eintrag zeigen. <span style="color:red">(02.12.2026, Variante A „Foto neben der Note“, Route [grading/photo/route.ts](../src/app/api/items/[id]/grading/photo/route.ts))</span>
- Entschieden am 02.12.2026 <span style="color:red">(02.12.2026)</span>: **ein** Foto je Eintrag (`caseImagePath` ist ein einzelner Pfad), keine Migration; Hochladen über den geschützten Bildweg, im Grading-Block zeigen, ersetzen und löschen; beim Löschen des Eintrags und der Datei darf nichts liegen bleiben.
- **Umgesetzt, mit Zusätzen** <span style="color:red">(02.12.2026)</span>: Was eine Datei ist, entscheidet ihr Inhalt (erste Bytes), nicht Name oder Typangabe; die Größe wird über die **ganze Anfrage**
  begrenzt, weil Next Anfragen im Proxy nur bis 10 MB puffert und darüber still abschneidet. Das Foto fällt mit Wertung, Eintrag und Konto-Löschung weg; **neu aufgeräumt wird auch
  beim Löschen einer Sammlung**: Dort blieben bisher alle Bilddateien der Einträge auf dem Server liegen (Fund beim Lesen). Bereits verwaiste Dateien werden nicht bereinigt.
- Grundlage: `PLAN.md:249`.

### 1.24 — Man-Suite-Harmonisierung der Oberfläche <span style="color:red">(21.12.2026, neu)</span> <span style="color:red">(erledigt 21.12.2026, v1.24.0)</span>

- [x] Anlass: Harmonisierung der Oberfläche über alle Man-Suite-Apps, von Dennis am 21.12.2026 entschieden (Codebook v2.32.0, Brandbook v1.41.0).
- **Umgesetzt** <span style="color:red">(21.12.2026)</span>: Kopfband 46 px mit Aktion, Chip oder Schalter, sonst 37 px (`CardPanel`, 28-px-Knöpfe); Speichern-Chip an „Passwort ändern“, Quellen-Karten (speichern, dann Schlüssel prüfen) und der neuen Karte „Sitzungsdauer“; Tabellen als Panel mit 3-px-Kante und Kopfzeile im Sidebar-Ton (Benutzer, Sammlung); Werkzeugleiste der Sammlungsseite 32 px, Umschalter als Segment; Einstellungen als Untermenü (Profil, System, Sammlungen, Tags, Quellen, Benachrichtigungen, Darstellung, Benutzer), der Elternpunkt ist ein Knopf, der gemerkte Zustand entscheidet allein; Profil und Einstellungsseiten gleich breit (`max-w-2xl`); Anmeldekarte 360 px mit Überschrift „Anmelden“ und fester Zeile „Passwort vergessen?“.
- **Neue Funktion, mit Dennis abgesprochen** <span style="color:red">(21.12.2026)</span>: Schalter „verwenden“ am Mailversand (`AppSettings.mailEnabled`, Migration, Standard an). Ein ausgeschalteter Weg sendet nichts und bleibt gespeichert; Passwort-vergessen-Link und Einladung per Mail richten sich nach „eingerichtet und verwendet“. Keine Matrix „Wer bekommt was“ (nur KONTOR).
- **Ausnahmen (im Codebook vermerkt)**: Karte-in-Karte bei der Vorschau-Tabelle im Tabellen-Import; sortierbare Listenzeilen in „Sammlungen“ und „Tags“ ohne Band; Artikel-Detailseite bleibt bei `max-w-3xl`; Titel der Bänder bleiben in der Pixelschrift.

### 1.23 — Kopfband „Hauch“ und Speichern erscheint bei Änderung <span style="color:red">(18.12.2026, neu)</span> <span style="color:red">(erledigt 18.12.2026, v1.23.0)</span>

- [x] Anlass: Update-Rundlauf über die Man-Suite-Standards (Codebook „Karten-Überschrift: das Kopfband“, Fassung „Hauch“, und „Karte mit Kopfband: Speichern erscheint bei Änderung“).
- **Entschieden am 18.12.2026 (Dennis)** <span style="color:red">(18.12.2026)</span>: im Artifact Variante A: Hauch auf allen Karten, Chip nur an „Persönliche Daten“, „Passwort ändern“ behält seinen Knopf (die Änderung beendet alle Sitzungen, eine Quittung wäre nie zu sehen). Das neue Verhalten des Chips war mit Dennis abgesprochen.
- **Umgesetzt** <span style="color:red">(18.12.2026)</span>: Band mit Fläche zu 45 %, Linie 1 px zu 35 %, Pixel-Titel auf 20-px-Zeile, 37 px hoch (`src/components/ui/CardPanel.tsx`, 26 Karten); Speichern-Chip, Amber-Band (`--warn-soft`) und Quittung an Profil › Persönliche Daten (`src/components/ui/useDirty.ts`, `src/app/(app)/profile/page.tsx`). Höhen in px, weil die Einstellung „Schriftgröße“ die Wurzelgröße ändert (mit rem 34,75 statt 37 px). Im Browser gemessen: alle 19 Bänder 37 px in sechs Themes und drei Schriftgrößen. Keine Migration.

### 1.22 — Reiter, Einladung erneut senden, Sitzungsdauer <span style="color:red">(16.12.2026, neu)</span> <span style="color:red">(erledigt 16.12.2026, v1.22.0)</span>

- [x] Anlass: Update-Rundlauf über die Man-Suite-Standards (Codebook, Brandbook) und der monatliche Versions-Check, beide am 16.12.2026.
- **Entschieden am 16.12.2026 (Dennis)** <span style="color:red">(16.12.2026)</span>: im Artifact A1 (Kopfband in Markenfarbe), B (Hinweis „Sitzung abgelaufen“), C (Reset-Mail), D (Markenfarbe als Schrift), E1 (Update-Hinweis), F2 (Wortknopf „Erneut senden“ am Status) und G1 (Reiter-Aufteilung); als neue Funktionen „Einladung erneut senden“, „Sitzungsdauer“ und „Reiter bei mehr als drei Karten“. Passkeys nicht. Die Health-Route aus einer anderen Sitzung geht mit.
- **Umgesetzt** <span style="color:red">(16.12.2026)</span>: Reiter auf Eintrag, Statistik, Admin-Einstellungen und Profil (`src/lib/tabs/pageTabs.ts`); Einladungsstatus und erneutes Senden (`src/lib/invitation.ts`, `POST /api/admin/users/[id]/invitation`); Cookie läuft nach der eingestellten Leerlaufzeit ab (`src/lib/auth/config.ts`, `src/proxy.ts`); `/api/health`; Next.js 16.5.2 und Paketpflege. Keine Migration.
- **Korrektur 1.22.1** <span style="color:red">(16.12.2026, erledigt, v1.22.1)</span>: In 1.22.0 antwortete jede angemeldete Seite mit 500 (Aufruf der Anmeldeprüfung im Proxy). Gefunden von der Startprobe des veröffentlichten Abbilds, behoben mit Regressionstest `src/lib/auth/proxy.test.mjs`.
- **Korrektur 1.22.2** <span style="color:red">(16.12.2026, erledigt, v1.22.2)</span>: Nebenfunde aus 1.22. Der Abmelde-Timer im Browser folgt der Einstellung statt fest 30 Minuten und endet mit dem Hinweis „Sitzung abgelaufen“. Die Update-Prüfung fragt `/api/health` und hält die Sitzung offener Tabs nicht mehr am Leben; echte Eingaben melden höchstens einmal pro Minute Aktivität. Der Mail-Verlauf beschriftet Einladungen richtig.

### 1.21 — Eintrag auf die Wunschliste zurücksetzen <span style="color:red">(03.12.2026, neu)</span> <span style="color:red">(erledigt 03.12.2026, v1.21.0)</span>

- [x] Ist: Ein Eintrag im Besitz ließ sich nur über „Rückgängig“ direkt nach dem Kauf auf die Wunschliste setzen.
- [x] Soll: dauerhaft möglich, mit Rückfrage; Kaufpreis und -datum bleiben.
- **Entschieden am 03.12.2026 (Dennis)** <span style="color:red">(03.12.2026)</span>: Aussehen **A** (zweiter Knopf „Auf die Wunschliste“ in der Karte „Verkauf“) und **D** (Kaufpreis und Kaufdatum bleiben stehen, die Rückfrage sagt es offen). Verkaufte gehen nicht direkt auf die Wunschliste.
- **Umgesetzt** <span style="color:red">(03.12.2026)</span>: nur Oberfläche und Texte, keine Migration. Dazu die Korrektur der Löschfenster für Bild und Wertung (nennen das Bild bzw. das Grading statt des Eintrags).

### 1.20 — Wunschliste in der Oberfläche wählbar <span style="color:red">(03.12.2026, neu)</span> <span style="color:red">(erledigt 03.12.2026, v1.20.0)</span>

- [x] Ist: Der Status `WISHLIST` entstand nur durch den Import; in der Oberfläche gab es keine Wahl, und Wünsche standen unmarkiert zwischen dem Besitz (sie zählen seit 1.19.0 nicht mehr im Bestand).
- [x] Soll: Wunsch beim Anlegen wählbar, „Gekauft“ macht ihn zum Besitz, die Liste trennt Besitz und Wunschliste.
- **Entschieden am 03.12.2026 (Dennis)** <span style="color:red">(03.12.2026)</span>: Aussehen **B** (zwei Knöpfe „Zur Sammlung“ / „Auf die Wunschliste“ im Formular, Karte „Wunschliste“ mit „Gekauft …“ auf der Eintragsseite) und **F** (Reiter „Besitz · Wunschliste“ mit Zählern in der Sammlung).
- **Umgesetzt** <span style="color:red">(03.12.2026)</span>: nur Oberfläche und Texte, keine Migration (Regeln und Status gab es seit 1.19.0). [ItemForm.tsx](../src/components/items/ItemForm.tsx), Karte und Plakette auf der Eintragsseite, Reiter in der Sammlungsseite, Plakette in Suche und Favoriten.

### 1.19 — Status „Verkauft“ mit Verkaufspreis und -datum <span style="color:red">(02.12.2026, neu)</span> <span style="color:red">(erledigt 02.12.2026, v1.19.0)</span>

- [x] Ist: `collectionStatus` kennt nur `OWNED` und `WISHLIST`. Verkaufte Geräte (Fund beim Import 1.16 mit `gaming.csv`, fünf Zeilen)
  stehen mit Status und Verkaufsdaten in eigenen Feldern und zählen als Bestand in Zähler und Statistik.
- [x] Soll: dritter Status `SOLD` (Migration), dazu Verkaufspreis und Verkaufsdatum am Eintrag; Verkaufte zählen nicht mehr in Zähler,
  Bestand und Gesamtwert, sind aber filterbar; die Statistik zeigt den Gewinn (Verkaufspreis minus Kaufpreis).
- Entschieden am 02.12.2026 <span style="color:red">(02.12.2026)</span>: Variante „Dritter Status plus Verkaufspreis und -datum“. Das Aussehen (Markieren eines Eintrags als verkauft,
  Filter, Statistik) kommt vor dem Bauen als Artifact mit Varianten.
- ~~Vorher klären: Wie werden bereits importierte Verkaufte (Felder „Status“, „Verkauft“, „Datum“) übernommen, von Hand oder per Hilfsfunktion?~~ <span style="color:red">(02.12.2026, entschieden: von Hand, keine Hilfsfunktion)</span>
- **Entschieden am 02.12.2026 (Dennis)** <span style="color:red">(02.12.2026)</span>: Aussehen **A** (Karte „Verkauf“ mit Knopf), **D** (Verkaufte in der Liste ausgeblendet, Schalter „Verkaufte zeigen“), **F** (eine Kachel-Reihe mehr in der Statistik).
  Vorgaben, die er stehen ließ: Gewinn gerechnet statt gespeichert; „Rückgängig“ löscht Preis und Datum; Zähler und Gesamtwert zählen nur den Bestand (`OWNED`), **auch die Wunschliste zählt dort nicht mehr mit**
  (sie zählte bisher überall mit); der Import lernt „Verkauft“ (Zielfelder Verkaufspreis, Verkaufsdatum, Status; Lager und Aktiv gelten als Besitz).
- **Umgesetzt** <span style="color:red">(02.12.2026)</span>: Migration `20261202120000_add_sold_status`; Regeln [itemFields.ts](../src/lib/api/itemFields.ts), Summen [sales.ts](../src/lib/stats/sales.ts); Karte auf der Eintragsseite; Plakette in allen fünf Ansichten;
  Zähler in `/api/collections`, `/api/stats`, `/api/counts`. Mit `gaming.csv`: fünf verkaufte Zeilen, Erlös 2.689,00 €, Gewinn 1.343,61 € (wie in der Tabelle). Die Wunschliste ist in der Oberfläche weiterhin nicht wählbar (nur Import).

### ~~1.18 — MobyGames als weitere Cover-Quelle für Spiele~~ <span style="color:red">(01.12.2026, neu)</span> <span style="color:red">(03.12.2026, gestrichen)</span>

- **Gestrichen am 03.12.2026 (Dennis)** <span style="color:red">(03.12.2026)</span>: **keine kostenpflichtigen Abos in RetroMan.** Die Schnittstelle von MobyGames ist seit September 2024 nur mit Abo zu haben
  (günstigster Tarif „Hobbyist“ 9,99 US-Dollar im Monat, nur nicht-kommerziell; kostenlose Zugänge nur auf Antrag für Forschung und Non-Profits). Die Nummer 1.18 bleibt frei, keine andere Version rückt auf (wie bei 1.11 und 1.15).
  Stand der Recherche: Die offiziellen Seiten ließen sich nicht lesen (Zugriff gesperrt), die Angaben stammen aus Suchtreffern der Seiten, der Dokumentation von RomM und Foren. Der Schlüssel `mobyGamesKey` in den App-Einstellungen bleibt vorerst ungenutzt.
  Mögliche kostenlose Alternative, nicht geprüft: ScreenScraper (Bedingungen, Abfragegrenzen und Regionen je Cover wären zu klären).

~~- [ ] Wartet auf: einen Zugang zu MobyGames (Schlüssel).~~
~~- [ ] Soll: MobyGames als zweite Quelle für Cover und Treffer von Spielen, mit derselben Regionsreihenfolge wie 1.14.~~

## Beim Abgleich nicht aufgenommen

Am 12.11.2026 aus dem Bauplan bewusst nicht übernommen:

- Wunschliste: in 0.1.9 absichtlich entfernt.
- Spenden-Link: schon umgesetzt (`AppSettings.donationUrl`).
- `CONTRIBUTING.md` und Abzeichen „Made with Claude Code“: geringer Nutzen für eine selbst
  betriebene App.
