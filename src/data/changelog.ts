export type ChangelogEntry = {
  version: string;
  date: string;
  changes: string[];
};

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.24.0",
    date: "21.12.2026",
    changes: [
      "**Oberfläche nach dem Man-Suite-Standard vereinheitlicht:** Karten mit Kopfband und Speichern-Chip, Tabellen als eigene Karte, Werkzeugleisten einheitlich 32 Pixel hoch, alle Seiten gleich breit. Anmeldeseite mit gleicher Karte und fester Zeile „Passwort vergessen?“.",
      "**Einstellungen mit Untermenü.** Profil, System, Sammlungen, Tags, Quellen, Benachrichtigungen, Darstellung und Benutzer stehen als Punkte unter „Einstellungen“; „Benachrichtigungen“ und „Darstellung“ sind feste Punkte. Die Reiter der Systemseite sind entfallen: „Dienste“ heißt jetzt „Quellen“, der Mailversand liegt unter „Benachrichtigungen“, die Farbwelt unter „Darstellung“. Das Profil ist so breit wie die Einstellungsseiten.",
      "**Neuer Schalter „verwenden“ beim Mailversand.** Der Weg ist eine klappbare Karte mit „eingerichtet / nicht eingerichtet“. Ein ausgeschalteter Weg sendet nichts, die Einrichtung bleibt gespeichert; dann entfallen auch der Link „Passwort vergessen?“ und die Einladung per Mail. Ist der Weg an, aber nicht eingerichtet, warnt die Karte, dass nichts rausgeht. Bestehende Einrichtungen bleiben an.",
      "**Speichern erscheint bei Änderung** jetzt auch bei „Passwort ändern“, bei jedem Quellen-Schlüssel (speichert und prüft danach den Schlüssel, das Ergebnis steht im Kartenkopf) und bei der neuen Karte „Sitzungsdauer“, die nicht mehr beim Verlassen des Feldes speichert.",
      "**Technik:** Neue Spalte `AppSettings.mailEnabled` (Migration `20261221120000_add_mail_enabled`, Standard „an“), neue Seiten `/admin/sources`, `/admin/notifications` und `/settings/appearance`. Neu `src/lib/harmonisierung.test.mjs` mit Wächtertests (in CI). Keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.23.0",
    date: "18.12.2026",
    changes: [
      "**Ruhigere Kartenköpfe.** Das farbige Band über jeder Karte ist leiser geworden: die Tönung zarter, die Linie darunter nur noch 1 Pixel fein, das Band selbst niedriger. Die Überschriften bleiben in der Pixelschrift.",
      "**Speichern erscheint erst, wenn es etwas zu speichern gibt.** In Profil › Persönliche Daten ist der Knopf „Speichern“ nicht mehr unter den Feldern, sondern erscheint hinter der Überschrift, sobald du Name, Sprache oder Region änderst. Solange etwas ungespeichert ist, wird das Band bernsteinfarben. Stellst du den Wert zurück, verschwindet der Knopf wieder. Nach dem Speichern steht kurz „Gespeichert“ mit Haken, und die Überschrift leuchtet einmal grün.",
      "**Technik:** Höhen der Kartenköpfe in Pixeln statt in `rem`, damit sie bei jeder Schriftgröße gleich hoch bleiben. Neu `src/components/ui/useDirty.ts` mit Tests. Keine Migration, keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.22.2",
    date: "16.12.2026",
    changes: [
      "**Die automatische Abmeldung im Browser folgt jetzt der Einstellung „Abmelden nach Untätigkeit“.** Bisher meldete der Browser fest nach 30 Minuten ab, egal was eingestellt war. Danach erscheint auf der Anmeldeseite der Hinweis „Sitzung abgelaufen“, und nach dem Anmelden geht es zur letzten Seite zurück.",
      "**Sicherheit: Ein vergessener offener Tab endet jetzt auch auf dem Server.** Die Prüfung auf eine neue Version zählte bisher alle fünf Minuten als Aktivität und hielt die Sitzung so unbegrenzt offen; in seltenen Fällen machte sie sogar die automatische Abmeldung rückgängig. Jetzt zählt nur echte Arbeit in der Seite (Tippen, Klicken, Scrollen), höchstens einmal pro Minute gemeldet.",
      "**Korrigiert:** Im Mail-Verlauf der Einstellungen stehen Einladungen jetzt als „Einladung“ statt „Passwort zurücksetzen“.",
      "**Technik:** Die Versionsprüfung fragt `/api/health` statt `/api/changelog`. Neu `src/lib/auth/activitySignal.ts` und `src/lib/mail/triggerLabel.ts` mit Tests. Keine Migration, keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.22.1",
    date: "16.12.2026",
    changes: [
      "**Korrigiert: Nach dem Update auf 1.22.0 ließ sich keine Seite öffnen.** Die Anmeldung ging, danach antwortete jede Seite mit einem Serverfehler (500). Ursache war ein falscher Aufruf der Anmeldeprüfung, den weder die Typprüfung noch der Bau bemerkt hatten; gefunden hat ihn die Startprobe des veröffentlichten Abbilds. Daten waren nicht betroffen, 1.22.0 hatte keine Migration.",
      "**Technik:** Ein neuer Test (`src/lib/auth/proxy.test.mjs`) fährt die echte Anmeldeprüfung gegen das echte next-auth und schlägt mit dem Stand von 1.22.0 fehl. Keine Migration, keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.22.0",
    date: "16.12.2026",
    changes: [
      "**Reiter statt langer Seiten.** Wo eine Seite mehr als drei Karten trug, sind sie jetzt auf Reiter verteilt, höchstens drei je Reiter. **Eintrag:** Übersicht (Allgemein, Kauf, Kategorie-Felder), Wert (Wunschliste oder Verkauf, Grading), Inhalt (Trackliste, Notizen, weitere Details) und Verwalten (Cover, Löschen); die Kopfkarte mit Cover und Titel bleibt über den Reitern. **Statistik:** Bestand und Verlauf, die Kennzahlen bleiben oben. **Admin-Einstellungen:** Allgemein und Dienste (Mailversand, Quellen). **Profil:** Profil, Daten (Export, Import, Datenschutz), Sicherheit, Meine Tags. Der Reiter steht in der Adresse (`?tab=…`): Neuladen und Links bleiben auf ihm, „Zurück“ verlässt die Seite statt durch die Reiter zu blättern. Was in einem Reiter noch nicht gespeichert ist, geht beim Wechsel verloren.",
      "**Einladung erneut senden.** In der Benutzerverwaltung steht unter „Nie angemeldet“, wie es um die Einladung steht: „offen · bis …“, „abgelaufen“ oder „nicht zugestellt“. Daneben schickt „Erneut senden“ eine neue Einladung; der alte Link gilt danach nicht mehr, und scheitert der Versand, gilt auch der neue nicht. Der Knopf erscheint nur mit eingerichtetem Mailserver, höchstens dreimal in zehn Minuten je Konto. Wer über eine Einladung kommt, liest „Willkommen bei RetroMan“ und legt sein Passwort fest, statt ein „neues Passwort“ zu vergeben.",
      "**Die eingestellte Leerlaufzeit gilt auch im Browser.** Das Anmelde-Cookie lief bisher pauschal sieben Tage, auch wenn der Server die Sitzung nach der eingestellten Leerlaufzeit längst nicht mehr annahm. Jetzt läuft es nach genau dieser Zeit ab und verlängert sich mit jeder Anfrage. Die Höchstdauer einer Sitzung prüft weiter der Server.",
      "**Lesbarer und einheitlicher (Man-Suite-Standards):** Karten tragen ihre Überschrift in einem Band in Markenfarbe. Text in Markenfarbe erreicht jetzt in allen sechs Themes den nötigen Kontrast (vorher in vier Themes darunter), ebenso der Hinweis auf eine neue Version. Die Anmeldeseite zeigt „Sitzung abgelaufen“ als Hinweiskarte mit Uhr. Das Favicon hat Größen von 16 bis 64 Pixeln.",
      "**Mail „Passwort zurücksetzen“ nennt den Benutzernamen**, für alle, die ihn vergessen haben. Die Seite selbst antwortet für bekannte und unbekannte Adressen gleich. **Korrigiert:** Die Anrede konnte als sichtbares „<strong>Hallo …</strong>“ ankommen.",
      "**Neue Version schneller erkannt.** Die Prüfung auf eine neue Version bricht eine hängende Anfrage nach zehn Sekunden ab; vorher konnte eine einzige hängende Anfrage während eines Updates den Hinweis blockieren, bis der Tab neu geladen wurde. Neu ist auch `/api/health`: Die Adresse nennt ohne Anmeldung die laufende Version und ob die Datenbank antwortet, für Überwachung und Docker-Host. Mehr sagt sie nicht; Fehlerdetails bleiben im Server-Protokoll.",
      "**Monatlicher Versions-Check (16.12.2026):** Next.js 16.5.2, nodemailer 10.6.7, effect 3.22.6 und cross-spawn 7.1.2, damit sind die bekannten Lücken in den Laufzeitpaketen geschlossen (`npm audit`: 0). ESLint 10 und next-auth 5 stabil bleiben bewusst aus, Begründung in `docs/Versionspflege.md`.",
      "**Technik:** Keine Migration. Neue Endpunkte `POST /api/admin/users/[id]/invitation` (nur Admin) und `GET /api/health` (öffentlich). `.env.example` lässt die Geheimnisse leer, damit `docker compose up` ohne sie abbricht statt mit einem öffentlich lesbaren Platzhalter zu starten. Neue Tests für Kontraste, Mail-Aufbau, Favicon, Versionsprüfung, Sitzungs-Cookie, Einladungen und die Reiter-Aufteilung, alle in der CI.",
    ],
  },
  {
    version: "1.21.0",
    date: "03.12.2026",
    changes: [
      "**Ein Eintrag im Besitz lässt sich auf die Wunschliste zurücksetzen.** Die Karte „Verkauf“ hat neben „Als verkauft markieren“ einen zweiten Knopf „Auf die Wunschliste“. Eine Rückfrage nennt die Folgen: Der Eintrag zählt danach nicht mehr im Bestand, nicht im Gesamtwert und nicht in der Statistik. **Kaufpreis und Kaufdatum bleiben am Eintrag stehen** (sie lassen sich später ändern oder leeren, und beim nächsten „Gekauft …“ ist der alte Preis als Vorgabe da). Verkaufte Einträge gehen nicht direkt auf die Wunschliste: Erst „Rückgängig“ zu Besitz, dann zurücksetzen.",
      "**Korrigiert: Die Löschfenster für Bild und Wertung nannten den Eintrag.** „Pixel Quest wird dauerhaft gelöscht“ beim Entfernen eines zusätzlichen Bildes oder der Wertung klang, als würde der ganze Eintrag gelöscht. Die Fenster nennen jetzt „Zusätzliches Bild“ bzw. „Grading“.",
      "**Roadmap:** 1.18 (MobyGames als weitere Cover-Quelle) ist gestrichen. Der Zugang zur Schnittstelle ist seit September 2024 kostenpflichtig (ab 9,99 US-Dollar im Monat), und RetroMan nutzt keine kostenpflichtigen Dienste. Der Schlüssel `mobyGamesKey` in den App-Einstellungen bleibt vorerst ungenutzt.",
      "**Technik:** Nur Oberfläche und Texte (de, en, fr): keine Migration, keine neue Abhängigkeit, kein neuer Endpunkt (der Server erlaubt den Wechsel auf `WISHLIST` seit 1.19.0).",
    ],
  },
  {
    version: "1.20.0",
    date: "03.12.2026",
    changes: [
      "**Die Wunschliste ist wählbar.** Bisher entstand der Status „Wunschliste“ nur durch den Import. Im Formular „Neues Item“ stehen jetzt zwei Knöpfe: „Zur Sammlung“ und „Auf die Wunschliste“; beide speichern dasselbe Formular, nur mit anderem Status. Ein bestehender Eintrag behält seinen Status und ändert ihn auf der eigenen Seite.",
      "**Wunsch erfüllt: „Gekauft …“.** Ein Eintrag auf der Wunschliste trägt eine Plakette „Wunschliste“ und zeigt statt der Karte „Verkauf“ eine Karte „Wunschliste“ mit dem Knopf „Gekauft …“. Er fragt Kaufpreis und Kaufdatum (das Datum ist mit heute vorbelegt, beides ist optional) und macht den Eintrag zum Besitz. Direkt danach steht „Jetzt im Besitz. · Rückgängig“; „Rückgängig“ macht ihn wieder zum Wunsch, mit Preis und Datum wie vorher. Der Hinweis verschwindet beim nächsten Öffnen der Seite.",
      "**Reiter „Besitz · Wunschliste“ in der Sammlung.** Gibt es mindestens einen Wunsch, erscheinen über der Liste zwei Reiter mit Zählern; sie ersetzen die Zeile „n Einträge · n Wunschliste“ aus 1.19.0. Die Besitz-Liste enthält nur noch, was man besitzt (bisher stand die Wunschliste ohne Kennzeichnung mittendrin), der Schalter „Verkaufte zeigen“ gilt dort. Nach „Auf die Wunschliste“ öffnet sich der Reiter „Wunschliste“ von selbst, und sind alle Wünsche gekauft, verschwinden die Reiter. In Suche und Favoriten tragen Wünsche die Plakette „Wunschliste“.",
      "**Wie bisher:** Wünsche zählen weder im Bestand noch im Gesamtwert noch in der Statistik, und ein Wunsch lässt sich nicht verkaufen. Der Import versteht „Wunschliste“ weiter.",
      "**Behoben:** Schlug das Speichern im Formular wegen eines Netzfehlers fehl, blieb der Knopf gesperrt; jetzt erscheint eine Fehlermeldung.",
      "**Technik:** Keine Migration, keine neue Abhängigkeit, kein neuer Endpunkt: Der Status `WISHLIST` und seine Regeln gab es seit 1.19.0 im Backend. Neu sind nur Oberfläche und Texte (de, en, fr).",
    ],
  },
  {
    version: "1.19.0",
    date: "02.12.2026",
    changes: [
      "**Status „Verkauft“ mit Verkaufspreis und -datum.** Auf der Eintragsseite gibt es eine Karte „Verkauf“: Im Besitz steht dort „Als verkauft markieren“, das Preis und Datum abfragt (das Datum ist mit heute vorbelegt). Danach zeigt die Karte Gekauft für, Verkauft für, Verkauft am und den **Gewinn** (Verkaufspreis minus Kaufpreis, gerechnet und nicht gespeichert, auch ein Verlust). „Rückgängig“ nimmt den Verkauf nach einer Rückfrage zurück und löscht Preis und Datum. Ein Eintrag auf der Wunschliste hat keine Karte, ein verkaufter trägt eine Plakette „Verkauft“.",
      "**Verkaufte stehen nicht mehr im Bestand.** In der Liste einer Sammlung sind sie ausgeblendet, ein Schalter „Verkaufte zeigen (n)“ blendet sie mit Plakette und abgeblendet ein (die Wahl wird je Sammlung gemerkt). Die Sammlungszähler (Seitenleiste, Dashboard, Einstellungen), „Einträge gesamt“, „Gesamtwert“ und die Diagramme zählen nur noch den **Besitz**; ein verkaufter Eintrag ist auch kein Favorit mehr. **Das ändert auch die Wunschliste:** Sie zählte bisher überall mit, jetzt steht sie neben dem Bestand („2 Einträge · 1 Wunschliste“). Gelöscht wird weiterhin alles; die Löschwarnung nennt alle Einträge.",
      "**Statistik:** Zwei neue Kacheln, sobald etwas verkauft wurde: „Verkauft“ (Anzahl) und „Gewinn“ mit dem Erlös darunter. Verkäufe ohne Preis zählen mit, fließen aber nicht in Erlös und Gewinn ein; ohne Kaufpreis zählt der Verkauf zum Erlös, nicht zum Gewinn. Summiert wird in Cent, ohne Rundungsreste.",
      "**Import kennt „Verkauft“.** Neue Zielfelder „Verkaufspreis“, „Verkaufsdatum“ und „Status (Besitz, Verkauft, Wunschliste)“, mit Vorschlag aus Namen und Werten: Eine Spalte „Status“ mit Lager, Aktiv oder Verkauft wird der Verkaufsstatus (Lager und Aktiv gelten als Besitz), eine Spalte „Verkauft“ mit Beträgen der Verkaufspreis. Ein Preis oder Datum ohne Status macht die Zeile zu einer verkauften; Verkaufsdaten neben einem anderen Status sind ein Fehler statt still weggelassen zu werden. Mit der echten Tabelle ergeben die fünf verkauften Zeilen genau 1.343,61 € Gewinn wie in der Tabelle selbst. JSON- und CSV-Export enthalten Preis und Datum, der JSON-Import nimmt sie an.",
      "**Bereits importierte Verkäufe** (Status und Verkaufsdaten in eigenen Feldern, seit 1.16) werden nicht von selbst umgestellt; sie lassen sich einzeln als verkauft markieren.",
      "**Korrigiert:** Das Bestätigungsfenster zum Entfernen des Hüllenfotos nannte den Eintrag („Pixel Quest“ wird dauerhaft gelöscht); es nennt jetzt das Foto.",
      "**Technik:** Datenbank-Migration `20261202120000_add_sold_status` (neuer Wert `SOLD`, zwei neue leere Spalten `soldPrice`, `soldDate`, nichts Vorhandenes ändert sich). Regeln in `src/lib/api/itemFields.ts` (Verkaufsdaten nur bei verkauften Einträgen, Zurücknehmen löscht sie), Summen in `src/lib/stats/sales.ts`; 15 neue Tests, CI-Schritt. Keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.17.0",
    date: "02.12.2026",
    changes: [
      "**Foto der Grading-Hülle.** Im Grading-Block eines Eintrags steht neben Dienst, Wertung und Datum jetzt ein Foto des Gehäuses. Es lässt sich direkt im Block hochladen (auf dem Handy mit der Kamera oder aus den Fotos), ersetzen und entfernen; ein Klick zeigt es groß. Ein Foto je Eintrag, JPEG, PNG, WebP oder GIF bis 10 MB. Das Foto setzt voraus, dass Dienst und Wertung schon eingetragen sind. Es liegt wie alle Bilder hinter der Anmeldung.",
      "**Aufgeräumt: Dateien verschwinden mit dem, wozu sie gehören.** Beim Entfernen des Fotos, der Wertung, des Eintrags und beim endgültigen Löschen eines Kontos wird auch die Datei gelöscht. **Behoben:** Beim Löschen einer ganzen Sammlung blieben die Bilddateien ihrer Einträge bisher auf dem Server liegen, jetzt werden sie mit entfernt. Dateien, die bei früheren Löschungen liegen geblieben sind, werden nicht von selbst bereinigt.",
      "**Sicherheit: Was eine Datei ist, entscheidet ihr Inhalt.** Für das Hüllenfoto prüft der Server die ersten Bytes (JPEG, PNG, WebP, GIF), nicht den Dateinamen und nicht die Typangabe des Browsers; die Endung der gespeicherten Datei richtet sich danach. Eine HTML- oder SVG-Datei mit Bildnamen wird abgewiesen. Die Größe wird über die ganze Anfrage begrenzt, weil der Server größere Anfragen sonst still abschneiden würde. Die Adresse des Fotos setzt der Server, nie die Anfrage; hochladen und entfernen geht nur für Einträge des eigenen Kontos.",
      "**Technik:** Neue Route `/api/items/[id]/grading/photo` (POST, DELETE), Bausteine `src/lib/uploads/sniffImage.ts` (4 Tests, CI-Schritt) und `itemFiles.ts`; das Feld `GradingInfo.caseImagePath` gab es schon, keine Migration, keine neue Abhängigkeit. Außerdem: PriceCharting wird nicht mehr als Quelle geplant (RetroMan nutzt keine kostenpflichtigen Dienste) und steht nicht mehr im README.",
    ],
  },
  {
    version: "1.16.1",
    date: "02.12.2026",
    changes: [
      "**Sicherheit: Felder und Schlagworte eines Eintrags müssen zur eigenen Sammlung gehören.** Beim Bearbeiten eines Eintrags wurden Werte eigener Felder anhand einer Feld-Nummer gespeichert, ohne zu prüfen, ob das Feld zur Sammlung des Eintrags gehört. Ein zweites Konto konnte so einen Wert in ein Feld der Sammlung einer anderen Person schreiben und danach Name und Sammlung dieses Feldes zurücklesen. Schlagworte wurden beim Anlegen und Bearbeiten ebenso ungeprüft angehängt. Beides wird jetzt abgewiesen. Die Nummern sind nicht erratbar, aber eine einmal bekannt gewordene (ein Export, ein weitergegebenes Bildschirmfoto) darf nichts öffnen. Das betraf nur Instanzen mit mehreren Konten.",
      "**Behoben: Ein fremder Eintrag antwortete mit einem Fehler statt mit „Nicht gefunden“.** Das Bearbeiten eines Eintrags einer anderen Person änderte nichts, die Route antwortete aber mit Fehler 500.",
      "**Besser lesbar: Fehlerzeilen in der Importvorschau.** Die Statusspalte ist breiter, die Fehlertexte brachen sonst auf vier Zeilen um.",
      "**Technik:** Neuer Baustein `src/lib/api/itemRefs.ts`, benutzt von `POST /api/items` und `PATCH /api/items/[id]`; geteilte Schlagwort-Gruppen (die vorgegebenen) und eigene bleiben erlaubt. Gegenprobe mit zwei Konten: 11 Prüfungen, gegen 1.16.0 gespeichert und zurückgelesen, jetzt 422. Keine Migration, keine neue Abhängigkeit.",
    ],
  },
  {
    version: "1.16.0",
    date: "02.12.2026",
    changes: [
      "**Import aus Tabellen (CSV) mit Spaltenzuordnung.** Wer seine Sammlung in Excel führt, übernimmt die Datei jetzt direkt: Profil › Daten Export & Import › „Aus Tabelle importieren“. RetroMan liest die Datei in deinem Browser (Trennzeichen, UTF-8 oder Windows-1252 werden erkannt), zeigt ihre Spalten und schlägt vor, welche Spalte welches Feld ist. Der Vorschlag prüft auch die Werte, nicht nur den Namen: Eine Spalte „Status“ mit „Lager“ und „Verkauft“ wird nicht zum Status (CIB, versiegelt …), sondern zu einem neuen Feld.",
      "**Auch Tabellen, die nicht flach sind.** Die Kopfzeile darf irgendwo stehen (Titelzeilen davor werden nicht gelesen), Leerzeilen werden übersprungen, eine Summenzeile ist vorab abgewählt. Überschriftszeilen wie „PS5“ oder „Switch“ gelten für alle Zeilen darunter: Sie werden Wert in einem Feld (etwa „Plattform“), und jeder Abschnitt kann in eine andere Sammlung gehen oder übersprungen werden. Spalten ohne Gegenstück in RetroMan legt der Import als eigene Felder der Sammlung an, mit Name und Typ (Text, Zahl, Datum), und zwar nur, wenn mindestens eine Zeile dort einen Wert hat.",
      "**Vorschau vor dem Anlegen.** Jede Zeile ist „neu“, „schon vorhanden“ oder hat einen Fehler mit Zeilennummer und Grund, etwa „Kaufdatum: „31.02.2026“ ist kein Datum“. Doppelte werden nur mit dem verglichen, was schon in RetroMan liegt (Titel, Jahr und Plattform): Dasselbe Spiel zweimal in der Datei bleibt zwei Einträge, wie in der Tabelle. Vorhandene werden übersprungen, auf Wunsch trotzdem angelegt. Preise wie „1.999,00 €“, Datum mit Punkten, Ja/Nein sowie Zustand und Status auf Deutsch, Englisch und Französisch werden umgewandelt.",
      "**Verkaufte Geräte:** RetroMan kennt keinen Status „Verkauft“. Solche Zeilen werden übernommen, Status und Verkaufsdaten stehen in eigenen Feldern; sie zählen vorerst als Bestand in Zähler und Statistik. Ein echter Verkauft-Status wäre eine eigene Funktion.",
      "**Sicherheit: Einträge lassen sich nicht mehr in die Sammlung einer anderen Person anlegen.** Die Route zum Anlegen eines einzelnen Eintrags nahm die Nummer der Sammlung aus der Anfrage, ohne zu prüfen, wem sie gehört (wie der Import bis 1.14.0). Der Eintrag blieb beim Absender, zählte aber in der fremden Sammlung mit, erschien dort nicht in der Liste und verschwand, wenn die Sammlung gelöscht wurde. Jetzt antwortet die Route mit „Nicht gefunden“. Bereits so angelegte Einträge wurden nicht verschoben.",
      "**Technik:** Der Server prüft jede Zeile erneut und vertraut dem Browser nicht; nur eigene Sammlungen, höchstens 5000 Zeilen, 5 MB und 100 Spalten je Import. Alle gültigen Zeilen und die neuen Felder entstehen in einer Datenbank-Transaktion, Zeilen mit Fehlern nie. Keine Migration, keine neue Abhängigkeit. **Hinweis:** Der CSV-Export schützt Zellen, die mit `=`, `+`, `-` oder `@` beginnen, weiterhin nicht vor der Formelausführung in Excel; das bleibt wie es ist.",
    ],
  },
  {
    version: "1.14.1",
    date: "01.12.2026",
    changes: [
      "**Sicherheit: Der Import legt Einträge nur noch in eigenen Sammlungen an.** Wer eine Datei importierte, konnte die Einträge an die Sammlung einer anderen Person hängen: über einen Sammlungsnamen, den nur die andere Person hat, und bei Einträgen ohne Sammlungsnamen sogar an die erste Sammlung irgendeiner Person. Die Einträge gehörten weiter der importierenden Person, zählten aber in der fremden Sammlung mit, ohne dass deren Besitzerin oder Besitzer sie sah, und wären beim Löschen dieser Sammlung mit verschwunden. Das betraf nur Instanzen mit mehreren Konten und nur den Import; Anlegen, Bearbeiten und Löschen einzelner Einträge prüften den Besitzer schon immer. Jetzt zählen nur die eigenen Sammlungen, und wer noch keine hat, bekommt die Meldung, zuerst eine anzulegen",
      "**Wer bereits importiert hat:** Einträge, die auf diesem Weg in eine fremde Sammlung geraten sind, wurden nicht verschoben. In einer Instanz mit mehreren Konten lohnt ein Blick in die Sammlungen, ob dort Einträge liegen, die ihnen nicht gehören",
      "**Technik:** Eine Zeile im Import (`prisma.collection.findMany` ohne Filter auf das Konto). Gegenprobe im Wegwerf-Stack mit zwei Konten: gegen 1.14.0 landeten zwei importierte Einträge beide in der Sammlung des Administrators, gegen die korrigierte Fassung kein einziger. Keine Datenbank-Migration",
    ],
  },
  {
    version: "1.14.0",
    date: "01.12.2026",
    changes: [
      "**Spiele-Treffer und Cover passend zur eigenen Region.** Ein Spiel erschien je nach Land mit anderer Hülle und manchmal anderem Titel. Die Suche beim Anlegen eines Eintrags und die Cover-Auswahl zeigen jetzt zuerst die Ausgabe deiner Region, darunter „Region unbekannt“ (rund die Hälfte der Einträge in TheGamesDB hat keine Angabe, sie werden deshalb nie ausgeblendet), und die übrigen Regionen sind zugeklappt unter „Weitere Regionen“. Zur Wahl stehen drei Zonen: PAL-EU (Europa), NTSC-U (Nordamerika) und NTSC-J (Japan)",
      "**Die Region stellst du im Profil ein und kannst sie je Spiele-Sammlung ändern.** Im Profil gibt es unter „Sprache“ ein neues Feld „Region“, Standard ist PAL-EU. In einer Spiele-Sammlung zeigt ein Knopf „Region“ neben „Felder“ die gerade gültige Region; dort lässt sich für diese Sammlung eine andere wählen, etwa für eine Sammlung mit US-Importen, oder „Wie im Profil“. Die Wahl wird sofort gespeichert. Andere Medienarten kennen keine Regionen und bleiben unverändert",
      "**So wird die Region eines Treffers bestimmt.** TheGamesDB nennt zu jedem Eintrag ein Land und eine Region, die Angaben sind aber lückenhaft und widersprüchlich (die USA stehen mal als NTSC, mal als NTSC-U). Deshalb entscheidet zuerst das Land, die Region nur dort, wo kein Land steht. Eine allgemeine Angabe „NTSC“ ohne Land und „Andere“ gelten als unbekannt, nicht als geraten. Regionen außerhalb der drei Zonen, etwa Australien, stehen unter „Weitere Regionen“",
      "**Technik:** Keine Datenbank-Migration, die beiden Felder (`preferredRegion`, `regionOverride`) gab es schon. Die Region kommt auf dem Server aus dem Konto und der Sammlung, nie aus einem Wert, den der Browser mitschickt; es werden nur die drei bekannten Zonen angenommen. Die Trefferzahl zählt jetzt nur eigene und unbekannte Treffer, die zugeklappten Regionen werden nicht abgeschnitten. Neue Tests in der CI für die Regionslogik. MobyGames als zweite Cover-Quelle ist als eigener Punkt 1.18 eingeplant und wartet auf einen Zugang",
    ],
  },
  {
    version: "1.13.0",
    date: "30.11.2026",
    changes: [
      "**Sicherheit: Der Browser führt nur noch Skripte aus, die RetroMan selbst ausgeliefert hat.** Jede Seite trägt jetzt eine Sicherheitsregel (Content-Security-Policy) mit einem Kennzeichen, das nur für diese eine Anfrage gilt. Würde jemand Fremdcode in eine Seite einschleusen, bliebe er wirkungslos. Bilder dürfen weiter von jeder verschlüsselten Adresse kommen, weil die Cover direkt von den Datenbanken geladen werden, bei denen gesucht wird. Schriften und alles Übrige kommen nur von RetroMan selbst. Einzustellen ist nichts. Alle Seiten wurden im Browser durchgespielt, es gab keinen einzigen Verstoß",
      "**Sicherheit: HSTS bei verschlüsselter Verbindung.** Wer RetroMan über die verschlüsselte Adresse hinter dem vorgeschalteten Server nutzt, bekommt die Anweisung, diese Adresse ein Jahr lang nur noch verschlüsselt anzusprechen. Das Merkmal kommt nur, wenn der vorgeschaltete Server die Anfrage als verschlüsselt meldet (derselbe Hinweis, den schon das Anmelde-Cookie nutzt). Auf der internen Adresse ohne Verschlüsselung wird es nie gesendet, sie funktioniert wie bisher",
      "**Behoben: Der Barcode-Scanner konnte die Kamera nicht benutzen.** Eine Browser-Einstellung sperrte die Kamera von Anfang an auch für RetroMan selbst, im Scanner stand „Kamerazugriff verweigert“, obwohl nichts verweigert wurde. Jetzt darf nur RetroMan selbst die Kamera nutzen, andere Adressen weiterhin nicht. Mikrofon und Standort bleiben gesperrt. Auf iPhones fiel der Fehler nicht auf, weil Safari diese Einstellung anders behandelt",
      "**Besser lesbar: Links auf den Anmeldeseiten.** „Passwort vergessen“, „Zurück zur Anmeldung“ und der neue Link „Datenschutz“ hatten in „Modern“ dunkel einen zu blassen Blauton und in „Retro 80s“ hell ein zu blasses Rosa. Sie nutzen jetzt den kräftigeren Farbton, den auch Menü und Auswahlknöpfe haben. In den anderen Farbthemen sieht alles aus wie vorher",
      "**Technik:** Alle Seiten werden jetzt für jede Anfrage neu erzeugt, weil das Kennzeichen sonst nicht eingesetzt werden könnte; das fällt bei einer Instanz für wenige Personen nicht ins Gewicht. Neue Tests in der CI für die Sicherheitsregel und HSTS. Keine Datenbank-Migration",
    ],
  },
  {
    version: "1.12.0",
    date: "30.11.2026",
    changes: [
      "**Gelöschte Konten bleiben nicht mehr ewig liegen.** Wer sein Konto selbst löscht, ist sofort abgemeldet und gesperrt. Nach 30 Tagen werden das Konto, alle Sammlungen, Einträge und hochgeladenen Bilder endgültig gelöscht. Das erledigt ein täglicher Lauf im Server, ohne dass jemand etwas einrichten muss. Bisher blieb alles unbegrenzt gespeichert, auch die Bilddateien",
      "**Die Löschung lässt sich zurücknehmen: einfach wieder anmelden.** Innerhalb der 30 Tage genügt die normale Anmeldung. Bei Konten mit Zwei-Faktor-Anmeldung zählt erst der richtige Code, das Passwort allein nimmt die Löschung nicht zurück. Danach erscheint der Hinweis „Löschung zurückgenommen“ und alles ist wie vorher. Nach den 30 Tagen ist keine Anmeldung mehr möglich. Auf der Anmeldeseite steht nach dem Löschen ein Satz zu dieser Frist, in der Benutzerliste des Admins zeigt „Löschung vorgemerkt“, welche Konten in der Frist sind",
      "**Von der Admin-Person deaktivierte Konten bleiben unberührt.** Der tägliche Lauf trifft nur Konten, die ihre Besitzerin oder ihr Besitzer selbst gelöscht hat. Ein deaktiviertes Konto bleibt mit allen Daten erhalten, bis es jemand bewusst löscht, und eine Anmeldung holt es nicht zurück",
      "**Neue Seite „Datenschutz“ für alle, auch ohne Anmeldung.** Sie erklärt in einfachen Worten, was RetroMan über einen speichert, wie lange, welche externen Datenbanken bei einer Suche gefragt werden (Open Library, Discogs, TheGamesDB, TMDB, OMDb, ComicVine, Google Books, Wikipedia, MangaDex, UPCitemdb, OpenGTINdb) und dass es weder Werbung noch Tracking gibt. Sie steht unter der Anmeldung und im Profil beim Abschnitt „Datenschutz (DSGVO)“ und ist auf Deutsch, Englisch und Französisch da. Angaben zum Betreiber gibt es dort absichtlich nicht: Jede Instanz läuft selbstverantwortlich, gefragt wird die Person, die einen eingeladen hat",
      "**Sicherheit: Der einzige Administrator kann sich nicht mehr selbst löschen.** Das ging bisher, und die Instanz stand danach ohne Administrator da. Jetzt kommt eine Meldung, und zuerst muss eine weitere Person zur Administration ernannt werden",
      "**Technik:** Eine Datenbank-Migration, die nur eine leere Spalte („Löschung angefordert am“) hinzufügt. Bestehende Daten bleiben unverändert, eine Rückkehr zur Vorversion ist möglich. Neue Tests in der CI für die Fristregeln und das Löschen von Bilddateien",
    ],
  },
  {
    version: "1.10.7",
    date: "30.11.2026",
    changes: [
      "**Die Zwei-Faktor-Anmeldung bleibt freiwillig, der Schalter „MFA für alle Benutzer erzwingen“ ist entfernt.** Er wurde nur gespeichert, durchgesetzt hat ihn nichts, und sein Hinweis versprach eine Durchsetzung ab Version 1.11. Diese Pflicht ist gestrichen. Wer die Zwei-Faktor-Anmeldung nutzen will, richtet sie weiterhin selbst im Profil ein, auch die Sperre nach falschen Codes bleibt. Eine gespeicherte Einstellung in der Datenbank bleibt ungenutzt liegen und ändert nichts",
      "**Besser lesbar: Das Warnzeichen in roten Hinweisen.** Das ⚠ in den roten Hinweiskästen (zum Beispiel bei Fehlern in Dialogen und in der Gefahrenzone) war im Farbthema „Retro 90s“ hell etwas zu blass. Es hat jetzt den kräftigeren Rotton der Fehlerschrift. Aufgefallen ist das beim Nachmessen im Browser",
    ],
  },
  {
    version: "1.10.6",
    date: "30.11.2026",
    changes: [
      "**Besser lesbar: Die Zustands-Schilder der Sammlung.** Mint, Sehr gut, Gut, Gebraucht und Schlecht standen in den hellen Farbthemen in zu blasser Schrift, auf dem Titelbild einer Karte hing die Lesbarkeit vom Bild ab. Die Schilder sind jetzt kleine ausgefüllte Farbflächen mit dunkler Schrift, in allen Farbthemen gleich und auch auf dem Titelbild gut lesbar. Dabei fiel auf: Der Zustandsstreifen am Rand der Buchrücken-Ansicht war bisher gar nicht zu sehen. Er ist wieder da",
      "**Besser lesbar: Das Protokoll bei der Datenbank-Umstellung.** Es lag auf einem dunklen Feld, dessen Schrift in den hellen Farbthemen kaum zu lesen war. Jetzt liegt es auf der Fläche des gewählten Farbthemas, der Text hat die normale Schriftfarbe, und nur die Zeichen ✓, ✗ und ▶ tragen Farbe",
      "**Besser lesbar: Rote Fehlermeldungen.** Das Rot war in allen sechs Farbthemen zu blass für kleine Schrift. Kurze Fehlerzeilen unter Eingabefeldern, Knopfbeschriftungen und Überschriften haben jetzt einen eigenen, besser lesbaren Rotton. Hinweisboxen mit längerem Text zeigen das Rot an einer Kante und an einem Warnzeichen, die Schrift ist normal. Die kleinen ✕-Knöpfe zum Entfernen von Tags und Feldern sind jetzt grau und werden erst beim Darüberfahren rot, vorher waren sie kaum zu sehen. Die weiße Schrift auf den roten Bestätigungsknöpfen zum Löschen ist in den dunklen Farbthemen jetzt dunkel, damit sie lesbar bleibt",
      "**Handy: Alles zum Antippen ist mindestens 44 Pixel groß.** Eingabe- und Auswahlfelder, Links in Zeilen, die Zeilen der Seitenleiste und Kästchen samt Beschriftung sind auf dem Handy jetzt mindestens 44 Pixel hoch, Schalter haben eine größere Tippfläche, ohne dass sich ihr Aussehen ändert. In den Karten der Benutzerliste stehen die Knöpfe einzeln mit Abstand, und der Löschknopf steht allein am Rand auf rötlicher Fläche, damit man ihn nicht aus Versehen trifft. Lange E-Mail-Adressen und Servernamen brechen an Punkten um statt mitten im Wort. Am Computer mit Maus ändert sich nichts",
    ],
  },
  {
    version: "1.10.4",
    date: "28.11.2026",
    changes: [
      "**Neues Aussehen: Der aktive Reiter und die aktive Ansicht.** Der gewählte Reiter im Profil und der gewählte Knopf des Ansichts-Umschalters (Kacheln, Regal, Tabelle …) sind jetzt eine zart getönte Fläche mit feiner Kante in der Markenfarbe, so wie in den anderen Apps der Familie. Der Ansichts-Knopf war vorher eine volle Farbfläche. In „Retro 80s“ dunkel und „Retro 90s“ dunkel ist die Schrift dafür eine Spur heller, damit sie gut lesbar bleibt",
      "**Besser lesbar: Gelbe und grüne Hinweise.** Plaketten wie „Key fehlt“, „Aktiv“ oder „Nie angemeldet“ und Meldungen wie „Passwort geändert“ waren in den drei hellen Farbthemen kaum zu erkennen, in „Retro 90s“ hell fast unsichtbar. Kurze Zeilen und Plaketten behalten ihre Farbe, aber in einem Ton, der sich vom Hintergrund abhebt (in den hellen Themen dunkler, in den dunklen unverändert). Hinweiskästen mit längerem Text zeigen die Farbe an einer Kante und am Symbol, die Schrift ist normal. Orange und Gelb sind dabei zu einer Warnfarbe geworden. Zwei Stellen folgen noch: das Protokollfeld bei der Datenbank-Umstellung und die farbigen Zustands-Schilder der Sammlung",
      "**Kein Aufblitzen mehr beim Aussehen.** Beim Öffnen einer Seite erschien RetroMan zuerst kurz im dunklen Retro-80s-Look und sprang erst dann in das gewählte Aussehen. Jetzt steht das gewählte Aussehen (Farbthema und Hell/Dunkel) fest, bevor die Seite gezeichnet wird. Dabei fiel auf: Bei eingeklappter Seitenleiste am Computer und auf den Anmeldeseiten wurde das gewählte Aussehen bisher gar nicht angewendet. Das ist behoben, die Anmeldeseiten zeigen jetzt das zuletzt gewählte Aussehen dieses Browsers. Es wird weiterhin pro Browser gemerkt, nicht am Konto",
    ],
  },
  {
    version: "1.10.3",
    date: "27.11.2026",
    changes: [
      "**Sicherheit: Der zweite Schritt der Anmeldung ließ sich überspringen.** Wer das Passwort eines Kontos mit Zwei-Faktor-Anmeldung kannte, konnte den Code vom Handy umgehen. Das ist behoben: Der Server stellt erst nach einem richtigen Code einen Nachweis aus, und nur mit diesem Nachweis gilt die Anmeldung als abgeschlossen",
      "**Sicherheit: Falsche Codes werden gezählt und führen zur Sperre.** Bisher konnte man den sechsstelligen Code beliebig oft probieren. Jetzt zählt jeder falsche Code auf dem Konto, so wie ein falsches Passwort: Nach fünf Fehlversuchen ist das Konto 15 Minuten gesperrt, jede weitere Sperre dauert doppelt so lange, höchstens 24 Stunden. Das gilt für die Anmeldung, für das Ausschalten und für das Einrichten der Zwei-Faktor-Anmeldung. Während der Sperre wird gar nicht geprüft, ob ein Code gestimmt hätte",
      "**Hinweis:** Ein Konto mit Zwei-Faktor-Anmeldung wird beim Passwort-Login nicht mehr entsperrt, sondern erst nach einem richtigen Code. Sonst hätte jeder, der das Passwort kennt, bei jeder Anmeldung neue Versuche gehabt. Wer sich beim Einrichten fünfmal vertippt, wartet also 15 Minuten",
    ],
  },
  {
    version: "1.10.2",
    date: "13.11.2026",
    changes: [
      "**Besser lesbar: Ausgewählte Knöpfe.** Die gewählte Sprache, Schriftgröße, Hell/Dunkel, das Videoformat und das Schild „Admin“ standen in drei Farbthemen in zu blasser Schrift. Sie verwenden jetzt denselben kräftigeren Farbton wie der aktive Menüpunkt; in „Retro 90s“ dunkel und „Modern“ dunkel ist dieser Ton dafür eine Spur heller geworden. Damit erfüllen alle sechs Farbthemen die Lesbarkeitsnorm für Menschen mit eingeschränktem Sehen",
      "**Ehrlicher Hinweis: Der Schalter „MFA für alle Benutzer erzwingen“ wirkt noch nicht.** Er wird gespeichert, aber erst ab Version 1.11 durchgesetzt. Bis dahin steht das in einem Hinweis direkt darunter, damit sich niemand auf einen Schutz verlässt, den es noch nicht gibt",
      "**Sicherheit: Die Einstellungen werden vor dem Speichern geprüft.** Angenommen werden nur bekannte Angaben in der richtigen Form; ein falscher Wert wird mit einer verständlichen Meldung abgelehnt, und Links müssen echte Webadressen sein. Vorher konnte ein falscher Wert einen Serverfehler auslösen. Diese Seite erreichen nur Administratoren",
      "**Rückmeldung beim Speichern:** Scheitert das Speichern von Sprache, Schriftgröße oder MFA-Schalter, springt die Auswahl auf den gespeicherten Wert zurück, und darunter steht der Grund. Vorher blieb so ein Fehler unbemerkt, und die Seite zeigte einen Wert, der nie gespeichert war",
    ],
  },
  {
    version: "1.10.1",
    date: "12.11.2026",
    changes: [
      "**Besser lesbar: Der aktive Menüpunkt in der Seitenleiste.** In zwei Farbthemen war seine Schrift zu blass für ihren Hintergrund — in „Retro 80s“ hell und „Modern“ dunkel. Dort steht sie jetzt in einem kräftigeren Pink bzw. helleren Indigo und erfüllt damit die Lesbarkeitsnorm für Menschen mit eingeschränktem Sehen. Die Markenkante am Rand bleibt, wie sie war",
      "**Neues Aussehen: Die Reiter im Profil** (Profil · Sicherheit · Meine Tags) laufen jetzt als Leiste über die ganze Breite. Der gewählte Reiter ist eine hervorgehobene Fläche mit farbiger Schrift statt einer gefüllten Farbpille — so wie in den anderen Apps der Familie. Die Schrift ist etwas größer, und auf schmalen Bildschirmen lässt sich die Leiste seitlich schieben, statt umzubrechen",
      "**Feinschliff:** Die gedämpfte Schrift ist in „Retro 90s“ dunkel und „Modern“ hell einen Hauch kräftiger, damit sie überall die Lesbarkeitsnorm erreicht",
      "**Aufgeräumt:** Fünf ungenutzte Bilddateien aus der Projektvorlage sind entfernt, und das Abbild ist beim Einspielen der Sicherheitsupdates noch etwas robuster gebaut. Für Nutzer ändert sich dadurch nichts",
    ],
  },
  {
    version: "1.10.0",
    date: "09.11.2026",
    changes: [
      "**Sicherheit: RetroMan läuft jetzt auf Node.js 26.** Die bisherige Version 20 bekam seit Ende April keine Sicherheitsupdates mehr, und das Grundsystem des Containers wurde seitdem nicht mehr erneuert. Eine Prüfung des Abbilds fand dort 7 kritische Lücken — mit Node 26 sind es keine mehr, und für die verbleibenden gibt es noch keine Reparatur, die man einspielen könnte. Node 26 wird bis April 2029 gepflegt",
      "**Das Abbild holt sich beim Bauen die neuesten Sicherheitsupdates seines Grundsystems** und enthält kein npm mehr, das im Betrieb ohnehin nie gebraucht wurde",
      "**Für Nutzer ändert sich nichts.** Geprüft wurde ausdrücklich das Update aus 1.10.0: Bestehende Daten bleiben unverändert, und alle gespeicherten Passwörter funktionieren weiter",
    ],
  },
  {
    version: "1.9.5",
    date: "09.11.2026",
    changes: [
      "**Wartung: Der monatliche Versions-Check ist eingerichtet.** Alle verwendeten Bausteine wurden geprüft und, wo es kleine Updates gab, aktualisiert — darunter React, die Diagramme der Statistik-Seite, die Passwort-Verschlüsselung und die Datenbank-Anbindung. Für Nutzer ändert sich nichts",
      "**Ab jetzt erinnert RetroMan sich selbst:** Ist der nächste Check fällig, legt GitHub automatisch eine Aufgabe dafür an. So bleibt keine Sicherheitslücke liegen, nur weil niemand nachgesehen hat",
    ],
  },
  {
    version: "1.9.4",
    date: "09.11.2026",
    changes: [
      "**Technik: Die Datenbank-Bausteine (Prisma) stehen wieder auf einer gemeinsamen Version.** Beim Sicherheitsupdate in 1.9.4 war das Werkzeug, das beim Bauen den Datenbank-Code erzeugt, schon auf 7.10.1 gesprungen, die Bibliothek, die ihn ausführt, aber noch auf 7.8.0. Das lief nachweislich, ist aber genau die Art Mischung, die beim nächsten Update unerwartet bricht. Für Nutzer ändert sich nichts",
    ],
  },
  {
    version: "1.9.3",
    date: "09.11.2026",
    changes: [
      "**Sicherheit: Das Web-Gerüst Next.js ist auf 16.4.5 aktualisiert.** Die bisherige Fassung hatte eine kritische Lücke, mit der sich unter bestimmten Bedingungen die Anmeldesperre umgehen ließ — genau die Stelle, an der RetroMan prüft, ob jemand angemeldet ist und Admin-Seiten sehen darf",
      "**Sicherheit: Die Anmeldung (Auth.js) ist auf den reparierten Stand gebracht.** Behoben ist unter anderem ein Fall, in dem eine Anmeldeprüfung bei einem Konfigurationsfehler durchlässig statt gesperrt ausfiel",
      "**Sicherheit: Der Mailversand nutzt nodemailer 10.** Ältere Fassungen konnten bei ungewöhnlich geschriebenen Adressen Text aus der Adresse als zusätzlichen Empfänger behandeln. Einladungen und Passwort-Mails gehen jetzt nachweislich genau an die eingetragene Adresse",
      "**Im Betrieb sind damit keine bekannten Sicherheitslücken in den verwendeten Paketen mehr offen** (vorher 33, davon 4 kritisch). Für Nutzer ändert sich nichts an der Bedienung",
    ],
  },
  {
    version: "1.9.2",
    date: "09.11.2026",
    changes: [
      "**Aufgeräumt: Vier Programmpakete, die RetroMan gar nicht benutzt, sind entfernt** — eines für Mehrsprachigkeit (RetroMan übersetzt selbst), zwei für Bedienelemente und Symbole (die sind selbst gebaut) und eines zum Speichern von Anmeldungen in der Datenbank (Anmeldungen laufen über Tokens). Für Nutzer ändert sich nichts; das Abbild wird kleiner, und es gibt weniger fremden Code, der auf Sicherheitslücken beobachtet werden muss — eine als kritisch gemeldete fällt damit schon weg",
    ],
  },
  {
    version: "1.9.1",
    date: "07.11.2026",
    changes: [
      "**Sammlungen verwaltet jetzt jeder an einer Stelle: unter Einstellungen → Sammlungen.** Bisher gab es dieselbe Verwaltung zweimal — als Reiter im Profil für alle und unter Einstellungen nur für Administratoren. Der Profil-Reiter ist weg, dafür steht „Sammlungen“ jetzt für jeden Nutzer in der Seitenleiste. Wer die alte Adresse als Lesezeichen hat, landet automatisch auf der neuen",
      "**Sicherheit: Ein Administrator konnte fremde Sammlungen umbenennen oder löschen** — samt allen Objekten darin, über die Kennung der Sammlung. Die Oberfläche bot das nie an, die Schnittstelle dahinter prüfte aber nicht, wem die Sammlung gehört. Diese zweite Schnittstelle ist entfernt; die verbleibende prüft bei jedem Zugriff den Besitzer",
      "**Behoben: Ein normaler Nutzer ohne Sammlungen wurde mit „Sammlung anlegen“ in den Admin-Bereich geschickt** und dort abgewiesen. Der Link führt jetzt auf die eigene Verwaltung",
    ],
  },
  {
    version: "1.9.0",
    date: "07.11.2026",
    changes: [
      "**Neu: Status „CIB“.** Zwischen „Geöffnet“ und „Versiegelt“ steht jetzt CIB — geöffnet, aber vollständig mit Verpackung und Anleitung. Wählbar auf der Objektseite, beim Anlegen und im Import",
      "**Neu: Die Karten der Sammlungsübersicht lassen sich in der Größe verstellen.** Derselbe Schieberegler wie in einer Sammlung, fünf Stufen von sieben bis zwei Karten je Reihe. Stufe 3 ist die bisherige Größe, und der Browser merkt sich die Wahl",
      "**Das €-Zeichen steht direkt am Kaufpreis:** „12,99 €“, wie man es schreibt, statt mit der ganzen Feldbreite dazwischen. Es rückt beim Tippen mit und kommt jetzt aus derselben Schrift wie die Ziffern — der alte Umweg über eine Systemschrift war seit den selbst ausgelieferten Schriften überflüssig",
      "**Tags haben jetzt je einen Ort.** Unter Profil → „Meine Tags“ stehen nur noch die eigenen Gruppen, unter Einstellungen → Tags nur die gemeinsamen für alle. Bisher erschienen die gemeinsamen an beiden Stellen. Eine Gruppe, die ein Administrator dort anlegt, taucht jetzt auch in den Formularen auf — bisher blieb sie unsichtbar",
      "**Sicherheit: Der Admin-Bereich sieht keine privaten Tag-Gruppen anderer Nutzer mehr.** Er zeigte sie bisher an und ließ sie umbenennen, ändern und löschen. Jetzt kennt er nur die gemeinsamen Gruppen; eine private antwortet ihm mit „nicht gefunden“. Und das Sortieren der eigenen Gruppen im Profil schreibt nicht mehr in die gemeinsamen hinein",
      "**„Benutzer anlegen“ fragt nach, bevor Eingaben verloren gehen.** Abbrechen und Erstellen stehen oben im Dialog; wer etwas eingetippt hat und per Escape, Klick daneben oder Abbrechen schließt, bekommt die Rückfrage „Ungespeicherte Änderungen“. Eine Ablehnung wie „Benutzername bereits vergeben“ erscheint im Dialog, die Eingaben bleiben stehen. Das Einmal-Passwort danach schließt nur über seinen Knopf, damit es kein versehentlicher Klick verschwinden lässt",
      "**Der Zustand „Neuwertig“ heißt jetzt „Neu“**, und der Abmelden-Block im Profil ist weg — der Knopf sitzt ohnehin unten in der Seitenleiste",
    ],
  },
  {
    version: "1.8.1",
    date: "04.11.2026",
    changes: [
      "**Behoben: Die erste Anmeldung nach einem Neustart oder Update konnte zurück auf die Anmeldeseite springen.** Ein Neustart beendet absichtlich alle bestehenden Sitzungen. Den Startzeitpunkt dafür legte aber jeder Teil der App einzeln fest, und der Teil für die Seiten tat das erst beim ersten Seitenaufruf nach der Anmeldung — die gerade ausgestellte Anmeldung galt ihm dann als „von vor dem Neustart“. Je nach Sekundentakt ging es mal gut, mal nicht; die zweite Anmeldung klappte immer. Jetzt gilt ein Startzeitpunkt für die ganze App, und Sitzungen von vor dem Neustart enden weiterhin",
    ],
  },
  {
    version: "1.8.0",
    date: "04.11.2026",
    changes: [
      "**Behoben: Nach dem Umsortieren zog die Seitenleiste nicht mit.** Wer unter Einstellungen → Sammlungen eine Sammlung verschob, sah links weiter die alte Reihenfolge, bis die Seite neu geladen wurde — gespeichert war die neue längst, nur die Leiste wusste nichts davon. Jetzt folgt sie sofort, ebenso beim Anlegen, Umbenennen und Löschen. Lehnt der Server eine Umsortierung ab, springt die Liste zurück und sagt, warum, statt eine Reihenfolge zu zeigen, die es nicht gibt",
      "**„Sammlungen“ ist jetzt ein Menüpunkt wie jeder andere** — mit Symbol und in derselben Größe wie „Favoriten“ und „Statistiken“, statt als kleine Überschrift in Pixelschrift. Ein Klick darauf führt wie bisher zur Übersicht. Die einzelnen Sammlungen stehen eingerückt darunter, genau wie die Unterpunkte von „Einstellungen“",
      "**Zugeklappte Menügruppen bleiben zugeklappt.** Wer „Einstellungen“ zuklappt, findet die Gruppe nach dem Neuladen und auf jeder anderen Seite wieder so vor; gemerkt wird das pro Browser. Steht die gerade geöffnete Seite in der zugeklappten Gruppe, trägt deren Überschrift die Markierung, damit immer sichtbar bleibt, wo man ist. Die senkrechte Linie neben den Unterpunkten ist weg — sie ließ sie aussehen wie eine eigene Spalte",
      "**Sicherheit: Das Umsortieren nimmt nur noch die eigenen Sammlungen an.** Bisher schrieb der Server die neue Position auf jede Sammlung, deren Kennung ein Administrator ihm schickte, auch auf die eines anderen Kontos. Jetzt muss die Liste genau die eigenen Sammlungen enthalten, vollständig und ohne Doppelte; eine veraltete Liste aus einem zweiten Tab wird mit dem Hinweis abgelehnt, die Seite neu zu laden",
    ],
  },
  {
    version: "1.7.0",
    date: "04.11.2026",
    changes: [
      "**Neu: Jeder hinterlegte Schlüssel für einen Fremddienst lässt sich jetzt prüfen.** Neben dem Feld steht ein Knopf „Prüfen“, der eine Probe-Anfrage an den Dienst schickt — mit genau derselben Anmeldung, die die App später auch benutzt — und dessen **Originalmeldung** anzeigt. Ein falscher Schlüssel sagt jetzt „Invalid API key“, statt sich Wochen später als „kein Cover gefunden“ zu tarnen, wo niemand nach der Ursache sucht. Gilt für Discogs, TheGamesDB, TMDB, OMDb, ComicVine und Google Books",
      "**Der Schlüssel verlässt dabei den Server nicht** — nur das Urteil über ihn kommt zurück. Ist kein Schlüssel hinterlegt, wird gar nichts angefragt, und mehr als zehn Prüfungen pro Minute sind nicht möglich, damit der Knopf nicht zum Dauerfeuer auf fremde Server wird",
    ],
  },
  {
    version: "1.6.3",
    date: "04.11.2026",
    changes: [
      "**Behoben: Die Reihenfolge der Sammlungen wurde bei jedem Neustart zurückgesetzt.** Wer eine Sammlung nach vorn zog, fand sie nach dem nächsten Update wieder an ihrem alten Platz. Schuld war die Einrichtungsroutine, die bei jedem Start läuft und die Vorgabe-Reihenfolge zurückschrieb — bei „PC-Spiele“ also zuverlässig ans Ende. Sie legt jetzt nur noch an, was fehlt, und fasst Vorhandenes nicht mehr an",
      "**Behoben: Dasselbe galt für Symbol und Medientyp einer Sammlung** sowie für die Reihenfolge der Tag-Gruppen und der Werte darin. Wer ein Symbol änderte oder Werte sortierte, hatte nach dem nächsten Start die Vorgabe zurück",
      "**Behoben: Zwei Listeneinträge konnten dieselbe Sortiernummer bekommen** — dann entschied die Datenbank, welcher zuerst kommt, und das konnte von Aufruf zu Aufruf wechseln. Neue Tag-Gruppen bekommen jetzt eine garantiert freie Nummer, und die Listen haben ein zweites, festes Sortierkriterium",
    ],
  },
  {
    version: "1.6.2",
    date: "04.11.2026",
    changes: [
      "**Hinter der Anmeldekarte liegt jetzt eine Schallplatte.** Sieben Rillen umkreisen die Karte und pulsieren im Dreisekundentakt nach außen — von Pink innen nach Cyan außen, dieselbe Bewegung, die das Kopfband der App schon macht. Die Karte liegt dabei mitten auf der Platte, und rundherum laufen die Rillen weiter. Wer im Betriebssystem „Bewegung reduzieren“ eingestellt hat, sieht sie still stehen",
    ],
  },
  {
    version: "1.6.1",
    date: "04.11.2026",
    changes: [
      "**Das Zeichen über der Anmeldekarte ist wieder weg.** Es saß angeschnitten über der oberen Kante — in RetroMan sah das nicht gut aus. Die Karte bleibt, und oben darin steht der Name jetzt als Schrift statt als Bild: „Retro“ in der Markenfarbe, „Man“ daneben. Der Platz, der nur für den Überstand da war, ist mit zurückgenommen, damit über dem Namen kein leerer Streifen stehen bleibt",
    ],
  },
  {
    version: "1.6.0",
    date: "04.11.2026",
    changes: [
      "**Behoben: Der Weg „Passwort vergessen“ war im Browser noch nie benutzbar.** Beide Seiten lagen versehentlich hinter der Anmeldung — und wer sein Passwort vergessen hat, ist ja gerade nicht angemeldet. Der Link aus der Mail landete deshalb auf der Anmeldeseite. Aufgefallen ist das erst, weil der neue Einladungslink denselben Weg nimmt",
      "**Neue Konten werden per Mail eingeladen, sobald ein Mailserver eingerichtet ist.** Der Administrator sieht dann überhaupt kein Passwort mehr; die eingeladene Person setzt ihr eigenes über einen Link, der sieben Tage gilt und genau einmal funktioniert. Ohne Mailserver bleibt alles wie bisher beim Einmal-Passwort — und wenn der Versand scheitert, bekommt der Administrator es samt Begründung zu sehen, statt mit einem unbenutzbaren Konto dazustehen",
      "**Die Mails sehen jetzt aus wie die App.** Als HTML, mit der Textfassung in derselben Nachricht, damit auch lesbar bleibt, wer HTML abgeschaltet hat. Nachgeladen wird nichts: keine Bilder, keine Schriften, kein Zählpixel — das Zeichen ist aus Tabellenzellen gebaut und erscheint auch dort, wo Bilder blockiert sind",
      "**Behoben: Die eigene Rolle und der eigene Aktiv-Status ließen sich selbst ändern.** Wer sich aus Versehen die eigenen Rechte entzog, kam nicht mehr an sie heran. Das geht jetzt nur noch über einen anderen Administrator. Umgekehrt **darf** ein anderer Administrator ein Admin-Konto jetzt abschalten oder löschen — vorher war das gar nicht möglich, ein ausscheidender Administrator blieb für immer aktiv. Mindestens ein aktiver Administrator muss übrig bleiben",
      "**Neu: Eine Kontosperre nach Fehlversuchen lässt sich vorzeitig aufheben**, statt bis zu 24 Stunden zu warten. Der Knopf erscheint nur bei einem Konto, das wirklich gesperrt ist",
      "**Neu: „Überall abmelden“** beendet alle Sitzungen eines Kontos, ohne sonst etwas daran zu ändern. Bisher ging das nur als Nebenwirkung von Deaktivieren oder Passwort-Zurücksetzen",
      "**Behoben: Einen Listenwert auf einen vorhandenen umzubenennen endete in einem Fehler.** Jetzt wird gefragt, wie viele Einträge betroffen sind, und auf Wunsch werden beide Werte zusammengeführt — der einzige Weg, bereits entstandene Dubletten wieder zu einem Wert zu machen",
      "**Neu: Die Tag-Verwaltung zeigt, wie oft jeder Wert verwendet wird.** Ohne diese Zahl ist nicht zu erkennen, welcher Wert gefahrlos gelöscht werden kann",
      "**Geändert: Shop und Lagerort müssen jetzt aus der Liste kommen.** Ein frei eingetippter Wert wird abgelehnt — damit nicht mehr „Medimops“, „MEDIMOPS“ und „Medi mops“ nebeneinander entstehen, die jede Suche und jede Auswertung zerlegen. Bestehende Einträge bleiben unberührt, und an einem alten Eintrag lassen sich andere Felder weiter ändern. Der Import ist ausgenommen: er legt unbekannte Werte in der Liste an, wo sie sichtbar und aufräumbar sind",
      "**Die Anmeldeseiten haben einen neuen Kopf:** das Zeichen groß und mittig auf der oberen Kante einer Karte, darunter die Wortmarke. Gilt für alle Seiten vor der Anmeldung, von der Ersteinrichtung bis zum Passwortwechsel",
      "**Knöpfe und Felder sind überall gleich hoch** — 36 Pixel am Schreibtisch, 44 am Finger. **Dabei behoben:** die Feldhöhe aus dem letzten Release richtete sich versehentlich nach der gewählten Schriftgröße und lag je nach Einstellung bei 29, 34 oder 38 Pixeln statt bei 36",
      "**Behoben: Eine Adresse wie `/administration` war für normale Benutzer gesperrt.** Sie hat mit der Verwaltung nichts zu tun — der Vergleich lief auf Wortanfänge statt auf Abschnittsgrenzen",
    ],
  },
  {
    version: "1.5.1",
    date: "04.11.2026",
    changes: [
      "**Richtigstellung zum Eintrag für 1.5.0.** Dort stand, ein Fehler sei behoben worden: wer eine Verwaltungs-Adresse eintippte, ohne Administrator zu sein, habe eine Seite voller Fehler bekommen. Das war falsch — die Prüfung sitzt seit Langem vor allen Anfragen und hat solche Aufrufe immer schon zur Übersicht geschickt. Hinzugekommen ist nur ein zweites Schloss an den Seiten selbst, als Absicherung gegen einen Eintragungsfehler am ersten. Der Punkt ist entsprechend umgeschrieben. Alle übrigen Punkte von 1.5.0 bleiben wie sie sind",
    ],
  },
  {
    version: "1.5.0",
    date: "04.11.2026",
    changes: [
      "**Alles, was man einstellt, steht jetzt an einer Stelle.** Der eigene Admin-Bereich mit seiner zweiten Seitenleiste ist aufgelöst: „Einstellungen“ ist ein aufklappbarer Block in der Hauptleiste, und darin stehen das eigene Profil sowie — für Administratoren — Benutzer, Sammlungen, Tags und System. Nebenbei sind damit zwei Seiten überhaupt erst erreichbar geworden: die Tag-Verwaltung war über die Navigation von nirgends zu finden, die Sammlungs-Verwaltung nur über einen Link im leeren Dashboard",
      "**Der Verwaltungsbereich hat ein zweites, unabhängiges Schloss bekommen.** Das erste sitzt vor allen Anfragen und hat immer gehalten; das zweite sitzt an den Seiten selbst und greift auch dann, wenn am ersten einmal etwas falsch eingetragen wird. Nichts, was man als Nutzer merkt — genau das ist der Zweck",
      "**Behoben: Eine Auswahlliste umzubenennen ließ die Einträge beim alten Namen stehen.** Bei „Shops“ und „Lagerort“ steht der Wert zusätzlich als Text am Eintrag selbst. Wer den Listenwert änderte, hatte danach beide Schreibweisen gleichzeitig in der Ansicht. Liste und Einträge wandern jetzt zusammen",
      "**Behoben: Eine Listengruppe ließ sich mit jedem beliebigen Datenbankfeld verknüpfen** — auch mit dem, in dem das Passwort liegt. Der Feldname kam ungeprüft von außen; jetzt läuft er gegen eine feste Liste erlaubter Felder",
      "**Die Bremse gegen Anmelde-Fluten zählt die Adresse jetzt richtig.** Hinter einem Reverse-Proxy stand sie an einer Stelle, die jeder Aufrufer selbst mitschicken kann — mit einer erfundenen Adresse pro Versuch griff sie nie. Gezählt wird jetzt von hinten, wo die Angabe vom Proxy selbst kommt. Die Anzahl der vorgeschalteten Proxys steht in `TRUSTED_PROXY_COUNT`, Vorgabe 1",
      "**Die Schriften liefert die App selbst aus, statt sie von Google zu holen.** Damit geht keine Adresse eines Besuchers mehr an einen Dritten, und die Oberfläche sieht auch ohne Internetverbindung richtig aus",
      "**Der Zeitpunkt der letzten Anmeldung ist auch dann zu sehen, wenn ein Konto sein Passwort wechseln muss.** Vorher stand dort nur der Hinweis-Chip, und der Zeitpunkt versteckte sich in einem Tooltip — auf dem Handy also nirgends",
      "**Eingabefelder sind überall 36 Pixel hoch.** Vorher waren es 35, was man einzeln nicht sieht, untereinander aber schon",
    ],
  },
  {
    version: "1.4.1",
    date: "30.10.2026",
    changes: [
      "**Die Abbruchmeldung beim Start nennt jetzt auch den Zugriffsmodus und den passenden Befehl.** Lag es nicht am Eigentümer des Bildverzeichnisses, sondern an einem fehlenden Schreibrecht, riet sie trotzdem zu einem `chown` — der dort nichts ausrichtet. Eine Anleitung, die den falschen Befehl nennt, kostet mehr Zeit als gar keine",
    ],
  },
  {
    version: "1.4.0",
    date: "30.10.2026",
    changes: [
      "**Behoben: Bilder ließen sich ohne Anmeldung hochladen, löschen und ansehen.** Der Pfad `/api/upload` stand ausdrücklich in der Liste der öffentlich erreichbaren Adressen, und weil dort auf Wortanfänge verglichen wurde, öffnete dieser eine Eintrag zugleich `/api/uploads/<name>` — eine Adresse, die niemand freigegeben hatte. Wer die Instanz erreichte, konnte Dateien ablegen und fremde Bilder abrufen. Beide verlangen jetzt eine Sitzung, und der Vergleich läuft auf Abschnittsgrenzen, damit ein Eintrag nicht mehr seine Nachbarn mitöffnet",
      "**Behoben: Auf einem NAS schlug jeder Bild-Upload fehl, ohne dass es irgendwo stand.** Das Bildverzeichnis liegt auf dem Wirtssystem und kommt dort mit dessen Rechten an — der Dienst durfte nur lesen. Der Start richtet das jetzt selbst ein. Geht das nicht, **bricht der Start ab** und nennt den genauen Befehl, statt mit einer Funktion weiterzulaufen, die dauerhaft kaputt ist",
      "**Behoben: Ein fehlgeschlagener Upload sah aus wie gar nichts.** Das Formular behandelte nur den Erfolgsfall; ging es schief, hörte das Rädchen auf und sonst geschah nichts — kein Bild, kein Hinweis, kein Grund. Jetzt steht dort, woran es lag",
      "**Bilder werden nicht mehr als öffentlich zwischenspeicherbar ausgeliefert.** Die Antwort hängt jetzt davon ab, wer fragt, und ein geteilter Zwischenspeicher darf das Bild des einen nicht dem nächsten reichen",
    ],
  },
  {
    version: "1.3.0",
    date: "29.10.2026",
    changes: [
      "**Das Gerüst hat ein neues Gesicht.** Das Zeichen sitzt jetzt groß und angeschnitten über der ganzen Breite, und die Rillen laufen pulsierend nach außen weiter — von Pink an der Platte bis ins Cyan der Kassette am Rand. Die Suche ist dabei in die Seitenleiste gezogen, die etwas breiter geworden ist und ihren Einträgen mehr Luft zum Rand lässt",
      "**Behoben: Ein Administrator konnte überhaupt keinen Benutzer anlegen.** Dem Formular fehlte das Feld für den Benutzernamen, den die App zwingend verlangt — jeder Versuch endete mit ‚Benutzername, Name und E-Mail erforderlich‘, ohne zu sagen, wo man ihn hätte eintragen sollen",
      "**Behoben: Ein Leerzeichen hinter dem Benutzernamen sperrte aus.** Beim Anlegen des Kontos wurde es entfernt, beim Anmelden nicht. Handy-Tastaturen hängen nach einer Autovervollständigung gern eines an, und das sah dann aus wie ein falsches Passwort",
      "**Der Kaufpreis zeigt das €-Zeichen jetzt auch auf der Detailseite.** Im Eintrags-Dialog stand es schon, auf der Seite selbst nie — eine blanke 24,55 ist eine Zahl, kein Preis",
      "**Die Anmeldung arbeitet jetzt mit dem Schlüsselbund zusammen.** Der Benutzername wird auf dem iPhone nicht mehr großgeschrieben oder rot unterringelt, und beim Passwortwechsel im Profil schlägt das Gerät endlich ein starkes Passwort vor und merkt es sich danach",
      "**Die Installation bricht jetzt ab, wenn ein Pflichtwert fehlt**, statt einen Container zu starten, der gleich wieder abstürzt. Das Datenbank-Passwort steht nur noch an einer Stelle statt an zweien, der Port ist in der Voreinstellung nur vom Gerät selbst erreichbar, und der Stack trägt seinen Namen in der Datei — ohne den legt ein Umzug stillschweigend eine leere Datenbank daneben",
      "**Behoben: Ein leer eingetragener Mail-Port landete auf Port 0.** Eine leere Variable ist nicht dasselbe wie eine fehlende, und die Anwendung behandelte sie als Wert",
    ],
  },
  {
    version: "1.2.3",
    date: "27.10.2026",
    changes: [
      "Behoben: Die Zwei-Faktor-Anmeldung ließ sich nicht ausschalten. Der Knopf dafür war nie zu sehen, weil die Profilseite nie erfuhr, dass sie aktiv ist — sie bot stattdessen immer das Einrichten an",
      "Behoben: Ein Klick auf ‚MFA einrichten‘ ersetzte bei einem Konto mit aktiver Zwei-Faktor-Anmeldung sofort das hinterlegte Geheimnis, noch bevor irgendetwas geprüft war. Die Codes der Authenticator-App waren damit wertlos, und weil der Ausschalten-Knopf fehlte, kam man nicht mehr hinein. Das Einrichten verweigert sich jetzt, solange die Zwei-Faktor-Anmeldung aktiv ist",
      "Behoben: Ließ sich das hinterlegte Geheimnis nicht entschlüsseln, stand auf der Anmeldeseite trotzdem ‚Ungültiger Code‘. Jetzt steht dort, dass der Schlüssel nicht zu den gespeicherten Daten passt und ein Administrator die Zwei-Faktor-Anmeldung zurücksetzen muss",
      "Bricht die Verbindung während der Prüfung ab, hängt der Knopf nicht mehr auf ‚wird geprüft‘",
    ],
  },
  {
    version: "1.2.2",
    date: "27.10.2026",
    changes: [
      "Das Symbol im Browser-Tab war ein dunkler Klecks. Bei 16 Pixeln — so breit ist ein Tab-Symbol — teilten sich drei Rillen fünf Pixel und verschmolzen zu einer Fläche",
      "Neu im Tab: eine freigestellte Scheibe mit einer Rille und sichtbarem Mittelloch, ohne Hintergrundquadrat. Drei Formen statt fünf, und der Browser liefert den Grund",
      "Die Symbole auf dem Startbildschirm von iPhone und Android bleiben unverändert — dort ist Platz genug für die volle Platte",
    ],
  },
  {
    version: "1.2.1",
    date: "27.10.2026",
    changes: [
      "Behoben: Eine frische Installation ohne Internetzugang konnte überhaupt nicht starten. Das Abbild brachte den falschen Datenbank-Treiber mit und lud sich den passenden beim ersten Start aus dem Netz nach — war keins da, blieb RetroMan stehen, mit einer Meldung, die nach einem fremden Programm klang",
      "Der richtige Treiber steckt jetzt im Abbild. Es ist dadurch sogar kleiner, weil der unbrauchbare zweite nicht mehr mitfährt",
    ],
  },
  {
    version: "1.2.0",
    date: "27.10.2026",
    changes: [
      "Behoben: Wer RetroMan über die interne Adresse mit Port aufrief statt über die verschlüsselte Adresse, kam nicht herein — richtige Zugangsdaten, keine Fehlermeldung, und trotzdem wieder die Anmeldemaske. Ursache war, dass die Sitzung an die eingetragene Adresse gebunden war statt an die tatsächlich benutzte Verbindung",
      "Beide Zugangswege funktionieren jetzt gleichzeitig, jeder mit dem Schutz, den seine Verbindung hergibt. Angemeldet bleibt, wer angemeldet war",
      "Neu: Eine Installationsanleitung. Bisher lag im Projekt nur die unveränderte Vorlage von Next.js — ohne ein Wort zu Installation, Einstellungen, Reverse Proxy, Sicherung oder Update",
      "Drei Angaben in den Beispiel-Einstellungen waren falsch oder tot und sind berichtigt",
    ],
  },
  {
    version: "1.1.0",
    date: "26.10.2026",
    changes: [
      "Behoben: Ein Eintrag mit Kaufdatum ließ sich überhaupt nicht speichern — es kam nur „Datenbankfehler beim Erstellen des Eintrags“. Deshalb trägt bisher kein einziger Eintrag ein Kaufdatum",
      "Das Kaufdatum lässt sich ohne Punkte eintippen: aus 19102026 wird 19.10.2026",
      "Der Datumswähler funktioniert jetzt auch auf iPhone und iPad. Bisher passierte beim Tippen auf das Kalendersymbol dort nichts",
      "Der Kaufpreis zeigt das €-Zeichen",
      "Neu: Ein eingetippter Barcode löst die Suche jetzt selbst aus — bisher ging das nur über die Kamera. Und wenn zu einem Barcode nichts hinterlegt ist, steht das jetzt da, statt dass scheinbar nichts passiert",
      "Neu: Läuft die Sitzung ab, führt die App sofort zur Anmeldung und danach zurück auf die Seite, auf der man war. Bisher wirkte die Seite einfach kaputt",
      "Neu: Wer den Eintrags-Dialog mit ungespeicherten Eingaben schließt, wird gefragt. Bisher war mit Escape alles weg",
      "Der Speichern-Knopf sitzt jetzt oben im Dialog und wandert bei langen Formularen nicht mehr aus dem Bild",
      "Behoben: Das Symbol im Browser-Tab zeigte noch das alte Zeichen vom Juli oder gar keines",
      "Behoben: Auf dem iPhone waren die Auswahlfelder im dunklen Formular weiß",
      "Behoben: Schriftgröße und Sprache aus den Einstellungen galten nur für Administratoren — alle anderen bekamen immer die Vorgabewerte, und auf der Anmeldeseite griffen sie nie",
      "Sicherheit: Beim Anlegen und Ändern eines Eintrags wird jetzt geprüft, was geschickt wird. Bisher wurde der Inhalt der Anfrage ungefiltert an die Datenbank gereicht — darüber ließ sich ein Eintrag unter fremdem Konto anlegen",
      "Die Aktionen in der Benutzerliste sind Symbole statt Textknöpfe und brechen auf dem Handy nicht mehr um",
      "Der Import nennt jetzt sein Dateiformat und zeigt ein Beispiel",
    ],
  },
  {
    version: "1.0.2",
    date: "20.10.2026",
    changes: [
      "Behoben: Beim Start meldete die Datenbankschicht jedes Mal, sie könne die OpenSSL-Version nicht erkennen, und arbeitete mit einer geratenen weiter. Das Abbild bringt OpenSSL jetzt mit",
    ],
  },
  {
    version: "1.0.1",
    date: "20.10.2026",
    changes: [
      "Behoben: Eine frische Installation startete gar nicht. Beim ersten Hochfahren legt RetroMan Standard-Sammlungen an — die brauchen seit Juli einen Besitzer, bekamen aber keinen, und der Container brach mit einem Datenbankfehler ab. Bestehende Installationen waren nicht betroffen, weil ihre Sammlungen älter sind als diese Änderung",
      "Die Standard-Sammlungen gehören jetzt dem ersten Konto und werden beim Einrichten angelegt",
    ],
  },
  {
    version: "1.0.0",
    date: "20.10.2026",
    changes: [
      "Erstes stabiles Release",
      "Neu: Der Mailversand lässt sich prüfen. Unter Einstellungen steht, mit welchem Server die App es versucht, ein Testversand geht an eine beliebige Adresse, und ein Verlauf zeigt die letzten Versuche samt der Antwort des Servers im Wortlaut. Ohne eingerichteten Mailserver steht dort kein Knopf, sondern was fehlt",
      "Behoben: Eine Sammlung mit Einträgen ließ sich gar nicht löschen — der Dialog versprach, die Einträge mitzulöschen, der Vorgang brach aber kommentarlos ab. Dasselbe beim Löschen eines Benutzers, der eine Sammlung angelegt hatte",
      "Jede Löschung fragt jetzt nach und nennt vorher die Folgen mit Zahlen: wie viele Einträge, Bilder, Felder oder Tag-Zuordnungen mitgehen. Bestätigt wird durch Tippen von del",
      "Behoben: Ein Klick auf das Kreuz neben einem Feld löschte es samt aller gespeicherten Werte, ohne zu fragen. Dasselbe galt für Bilder und für die Bewertung eines Eintrags",
      "Behoben: An fünf Stellen verschwand eine Zeile aus der Liste, obwohl der Server die Löschung abgelehnt hatte — beim nächsten Laden war sie wieder da",
      "Fehlermeldungen des Servers stehen jetzt im Dialog, der dabei offen bleibt, statt in einem Hinweisfenster dahinter",
      "Der Admin-Bereich ist auf dem Handy bedienbar: Die Seitenleiste wird zur Schublade, die Benutzerliste zu Karten. Bisher nahm die feste Seitenleiste über die Hälfte des Bildschirms ein und die Tabelle ließ sich nur durch seitliches Wischen lesen",
      "Die Sammlung zeigt auf dem Handy zwei Kacheln pro Reihe statt einer",
      "Knöpfe und Symbole sind auf Berührungsgeräten groß genug zum Treffen",
      "Behoben: Das Menü auf dem Handy öffnete sich unter der Kopfzeile, sein Schließen-Kreuz war verdeckt",
      "Behoben: Der Changelog klappte manchmal ungefragt vollständig auf, obwohl es nichts Neues gab",
      "Der Changelog hat nur noch einen Knopf, oben in der Kopfzeile. Wer absichtlich nachschlägt, liest dort Schließen statt Verstanden — und stellt damit nichts still, was er nie gelesen hat",
      "Speichern quittiert jetzt am Knopf selbst statt mit einer Meldung daneben",
      "Behoben: Im Profil wurde ein fehlgeschlagenes Speichern verschluckt — es sah genauso aus wie ein erfolgreiches",
      "Die Sitzungsdauer lässt sich einstellen: eine Grenze für Untätigkeit und eine absolute, die früher erreichte gewinnt",
      "Unten in der Seitenleiste stehen jetzt Person und Ansicht getrennt: Name und Abmelden in einer Zeile, Hell/Dunkel und Version darunter",
      "Aufklappbare Karten lassen sich mit der Tastatur bedienen und sagen Vorlesegeräten, ob sie offen sind",
    ],
  },
  {
    version: "0.10.1",
    date: "21.09.2026",
    changes: [
      "Behoben: v0.10.0 startete im Docker-Container nicht. Die App meldete zwar Bereit, stürzte im selben Moment ab und wurde endlos neu gestartet — Ursache war die neue Passwort-Verschlüsselung, deren Programmteil im fertigen Abbild fehlte",
    ],
  },
  {
    version: "0.10.0",
    date: "21.09.2026",
    changes: [
      "Passwörter werden jetzt mit Argon2id geschützt statt mit bcrypt. Die Umstellung passiert beim nächsten Anmelden von selbst — niemand muss sein Passwort ändern",
      "Neu: Nach fünf Fehlversuchen wird ein Konto vorübergehend gesperrt, bei wiederholten Versuchen jeweils länger. Ein richtiges Passwort setzt den Zähler sofort zurück",
      "Behoben: Bisher konnte zehnmaliges richtiges Anmelden das eigene Konto aussperren, weil auch erfolgreiche Versuche mitgezählt wurden",
      "Behoben: Die Meldung bei zu vielen Anmeldeversuchen erschien nie — stattdessen stand immer Falsches Passwort da. Gesperrte Konten sagen das jetzt auch",
      "Behoben: Der Passwortwechsel im Profil funktionierte überhaupt nicht und meldete immer Passwort zu kurz",
      "Sicherheit: Beim Passwortwechsel wird jetzt das aktuelle Passwort abgefragt. Wer an ein offenes Gerät kommt, kann den Besitzer nicht mehr aussperren",
      "Sicherheit: Jeder Passwortwechsel beendet alle offenen Sitzungen des Kontos — danach ist eine Neuanmeldung nötig",
      "Sicherheit: Ohne gesetzte Umgebungsvariable ist die App jetzt geschlossen statt offen. Bisher genügte eine fehlende Einstellung, damit Sammlung und Benutzerverwaltung ohne Anmeldung erreichbar waren",
      "Das Startbildschirm-Symbol war bisher hinter der Anmeldung versteckt und erschien deshalb gar nicht. Jetzt gibt es Symbole für iPhone und Android, samt Installation als App",
      "Tabellen auf dem Handy: statt seitlich zu scrollen wird jede Zeile zu einer Karte mit Beschriftungen",
      "Beim Bearbeiten einzelner Felder zeigt ein farbiger Streifen jetzt an, ob gerade gespeichert wird, ob es geklappt hat oder fehlgeschlagen ist. Fehler blieben bisher unbemerkt",
      "Die Anleitungen bei den API-Schlüsseln stehen offen, solange ein Dienst noch nicht eingerichtet ist",
    ],
  },
  {
    version: "0.9.0",
    date: "21.09.2026",
    changes: [
      "Passwort vergessen: Auf der Anmeldeseite lässt sich jetzt ein Link per E-Mail anfordern, mit dem ein neues Passwort vergeben werden kann. Der Link gilt eine Stunde und funktioniert nur einmal. Erscheint nur, wenn ein Mailserver eingerichtet ist",
      "Sicherheit: Nach dem Zurücksetzen werden alle offenen Sitzungen des Kontos beendet — wer noch angemeldet war, fliegt raus",
      "Das Symbol für den Startbildschirm wird auf dem iPhone jetzt wirklich angezeigt. Bisher lag es zwar bereit, wurde aber nie ausgeliefert",
      "Kein ungewolltes Heranzoomen mehr auf dem Handy: Beim Tippen in ein Eingabefeld bleibt die Ansicht, wo sie ist",
      "Das Update-Banner in der Seitenleiste trägt jetzt die Markenfarbe statt eines Warntons, mit wanderndem Lichtstreifen und einer Schaltfläche über die volle Breite",
    ],
  },
  {
    version: "0.8.2",
    date: "16.09.2026",
    changes: [
      "Zu viele fehlgeschlagene Anmeldeversuche zeigen jetzt eine eigene Meldung statt des generischen Falsches-Passwort-Hinweises",
      "Neues Update-Banner in der Seitenleiste: Ist eine neue Version verfügbar, erscheint ein Hinweis mit Neu-laden-Schaltfläche — kein stilles Weiterarbeiten mit altem Code mehr",
      "iOS-Startbildschirm-Icon: schwarze Vinyl-Scheibe auf Neon-Pink-Hintergrund",
    ],
  },
  {
    version: "0.8.1",
    date: "27.08.2026",
    changes: [
      "In den Docker-Compose-Dateien sind jetzt alle Secrets (Datenbank-Passwort, Sitzungs-Schlüssel, Verschlüsselungs-Schlüssel) direkt mit Erzeugungsbefehl erklärt, statt nur in .env.example nachschlagen zu müssen",
    ],
  },
  {
    version: "0.8.0",
    date: "11.08.2026",
    changes: [
      "Login läuft jetzt über Benutzername + Passwort statt E-Mail-Adresse (Man-Suite-weite Standardumstellung) — E-Mail bleibt als Zusatzfeld für das Nutzerkonto erhalten",
      "Bestehende Accounts haben automatisch einen Benutzernamen aus dem bisherigen E-Mail-Namen erhalten",
    ],
  },
  {
    version: "0.7.8",
    date: "10.08.2026",
    changes: [
      "Design-/Theme-Umschalter und Profilmenü aus der Kopfzeile in die Seitenleiste verschoben — sitzen jetzt zusammen mit der Versionsnummer/dem Changelog unten in der Sidebar",
      "„Profil & Einstellungen“ und „Admin-Bereich“ sind jetzt feste Menüpunkte in der Seitenleiste statt Einträgen in einem Dropdown-Menü",
    ],
  },
  {
    version: "0.7.7",
    date: "13.07.2026",
    changes: [
      "Favicon: RetroMan-Logo wird jetzt korrekt im Browser-Tab angezeigt — ersetzt den Next.js-Platzhalter",
      "Favicon: 32×32 ICO für Browser-Tab, 64×64 PNG für moderne Browser, 192×192 PNG für Apple Touch Icon",
    ],
  },
  {
    version: "0.7.6",
    date: "13.07.2026",
    changes: [
      "Ansichtsgrößen: Kacheln, CD-Wand und Regal — Stufen neu kalibriert, frühere Mittelgröße ist jetzt die kleinste Stufe",
      "Ansichtsgrößen: Zwei neue größere Stufen hinzugefügt — bei 1100–1200px Inhaltsbreite alle 5 Stufen klar unterscheidbar",
      "Regal-Ansicht: Thumbnail wächst sichtbar zwischen benachbarten Stufen für klare visuelle Differenzierung",
    ],
  },
  {
    version: "0.7.5",
    date: "13.07.2026",
    changes: [
      "Musik-Suche: Discogs-Varianten werden jetzt von spezifischster zu allgemeinster geprüft — 'Depeche Mode M' findet zuerst artist=Depeche Mode / title=M statt falsch aufgeteilt",
      "Musik-Suche: Breiter Fallback-Query läuft immer zuerst — fängt reine Interpreten-Suchen wie 'Depeche Mode' korrekt ab",
      "Suche allgemein: Kurzsuchen ab 2 Zeichen möglich — Album-Titel wie 'M' oder 'OK' werden nicht mehr blockiert",
      "Suche allgemein: AbortController verhindert Race Conditions — veraltete Requests überschreiben keine neuen Ergebnisse mehr",
    ],
  },
  {
    version: "0.7.4",
    date: "13.07.2026",
    changes: [
      "Sidebar: Anzahl der Einheiten je Sammlung als Badge rechtsbündig im Menüeintrag",
      "Sidebar: Favoriten-Zähler ebenfalls als Badge",
    ],
  },
  {
    version: "0.7.3",
    date: "13.07.2026",
    changes: [
      "Google Books: funktioniert jetzt ohne API-Key (1.000 Anfragen/Tag kostenlos) — Key ist nur für höhere Rate Limits nötig",
      "Manga-Suche: Google Books + Open Library jetzt immer aktiv, kein Key erforderlich",
      "Admin-Einstellungen: Google Books zeigt 'Aktiv (kein Key)' wenn kein Key hinterlegt ist",
    ],
  },
  {
    version: "0.7.2",
    date: "13.07.2026",
    changes: [
      "Manga-Suche: AniList und MangaDex entfernt — die App sammelt physische Medien, keine Streaming-Serien",
      "Manga-Suche: nutzt jetzt Google Books + Open Library für gedruckte Bände und Deluxe-Editionen mit ISBN",
    ],
  },
  {
    version: "0.7.1",
    date: "13.07.2026",
    changes: [
      "Neue Sammlung: Formular als Karte — gleiche Breite wie die anderen Sammlungen",
      "Neue Sammlung: Name-Eingabe in eigener Zeile — volle Breite, Text immer sichtbar",
      "Neue Sammlung: Icon-Auswahl wieder verfügbar — wechselt automatisch mit dem Medientyp, manuell überschreibbar",
    ],
  },
  {
    version: "0.7.0",
    date: "13.07.2026",
    changes: [
      "Neue Sammlung: Inline-Formular direkt auf der Seite — kein Modal mehr, Speichern-Button direkt daneben",
      "Neue Sammlung: Icon wird automatisch passend zum Medientyp gewählt",
      "Sidebar: Aktualisiert sich sofort wenn eine Sammlung hinzugefügt, umbenannt, gelöscht oder neu sortiert wird",
    ],
  },
  {
    version: "0.6.6",
    date: "13.07.2026",
    changes: [
      "Sicherheit: Nach App-Neustart wird die Session sofort ungültig — Neuanmeldung erforderlich",
    ],
  },
  {
    version: "0.6.5",
    date: "12.07.2026",
    changes: [
      "Admin-Einstellungen: Quellen-Übersicht zeigt alle Datenquellen — kostenlose immer aktiv, API-Key-Quellen mit Status",
      "Admin-Einstellungen: Jede Quelle zeigt ihre Kategorie (Musik, Bücher, Filme, …)",
      "Navigation: Menüeinträge sind jetzt größer und besser lesbar",
      "Sicherheit: Automatischer Logout nach 30 Minuten Inaktivität",
      "Sicherheit: Session läuft nach 30 Minuten ab — kein dauerhafter Login nach App-Neustart",
    ],
  },
  {
    version: "0.6.4",
    date: "12.07.2026",
    changes: [
      "Google Books: neue Suchquelle für Bücher, Comics und Graphic Novels (API-Key in den Admin-Einstellungen)",
      "AniList: neue Suchquelle für Manga — kein API-Key nötig, automatisch aktiv",
      "Bücher-Suche: Google Books und Open Library laufen parallel, Ergebnisse werden zusammengeführt",
      "Manga-Suche: AniList und MangaDex laufen parallel für maximale Trefferquote",
    ],
  },
  {
    version: "0.6.3",
    date: "12.07.2026",
    changes: [
      "Discogs-Suche: Interpret und Albumtitel werden automatisch erkannt — kein Trennzeichen (: oder -) mehr nötig",
      "Discogs-Suche: Ergebnisse werden nach Relevanz sortiert — passendste Treffer erscheinen zuerst",
    ],
  },
  {
    version: "0.6.2",
    date: "12.07.2026",
    changes: [
      "2FA: Zeittoleranz auf ±30 Sekunden erhöht — Codes funktionieren auch bei kleiner Uhrzeitabweichung",
      "Admin: 2FA für Benutzer per Knopfdruck deaktivieren",
    ],
  },
  {
    version: "0.6.1",
    date: "12.07.2026",
    changes: [
      "Changelog zeigt jetzt alle Versionen seit dem letzten Login — nicht nur die neueste",
      "Cover-Wiederherstellung: Button erscheint wenn Cover gelöscht wurde und eine Originalquelle vorhanden ist",
      "Mobile: Mehr Abstand am unteren Seitenrand — Add-Button nicht mehr vom Browser verdeckt",
      "Suchleiste und Login-Felder ohne Platzhaltertext",
    ],
  },
  {
    version: "0.6.0",
    date: "12.07.2026",
    changes: [
      "Benutzerverwaltung: Nur der Admin kann neue Benutzer anlegen",
      "Benutzerverwaltung: Admin kann Passwörter zurücksetzen — temporäres Passwort wird einmalig angezeigt",
      "Benutzerverwaltung: Neue Benutzer müssen das temporäre Passwort beim ersten Login ändern",
      "Benutzerverwaltung: Admin-Account ist geschützt und kann nicht gelöscht oder deaktiviert werden",
      "Benutzerverwaltung: Übersicht zeigt wer sich noch nie angemeldet hat (Erstanmeldung ausstehend)",
      "Profil & Einstellungen: Sammlungen und Tags direkt im Profil-Bereich verwalten (4 Tabs)",
      "Navigation: Einstellungen nur noch über den Avatar-Button rechts oben erreichbar",
    ],
  },
  {
    version: "0.5.0",
    date: "12.07.2026",
    changes: [
      "Per-User Sammlungen: Jeder Benutzer verwaltet seine eigenen Sammlungen unabhängig",
      "Per-User Tags: Eigene Tag-Gruppen und Werte pro Benutzer (System-Tags bleiben global)",
      "Einstellungsbereich (/settings): Sammlungen und Tags erstellen, umbenennen, löschen und sortieren",
      "Drag & Drop: Reihenfolge von Sammlungen und Tags per Drag & Drop anpassen",
      "Changelog-System: Neuerungen werden nach Login einmalig angezeigt und sind über die Versionsnummer erneut aufrufbar",
    ],
  },
];

export const CURRENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "0.0.0";
