# Tischlerei Holzmann – Website

Website für die **fiktive** Berliner Tischlerei Holzmann. Portfolio-Projekt mit
Schwerpunkt auf **sicherer Webentwicklung**: Ein öffentliches Kontaktformular ist
die typische Angriffsfläche einer kleinen Firmenwebsite – hier ist es bewusst
abgesichert, getestet und die Prüfung ist unten dokumentiert.

**Live:** https://holzmann.leonchayka.de

> Firma, Adresse und Telefonnummer sind ausgedacht. Die Nummer stammt aus dem Block
> 030 23125 000–999, den die Bundesnetzagentur für erfundene Figuren freihält.
> Anfragen über das Formular werden per E-Mail an den Entwickler zugestellt.

## Technik

| Baustein | Wofür |
| --- | --- |
| [Astro 7](https://astro.build) + TypeScript | Seiten werden beim Bauen als fertiges HTML erzeugt. Nur `/kontakt` und `/assistent` laufen auf dem Server. |
| [Zod](https://zod.dev) | Serverseitige Prüfung aller Formulareingaben |
| [Vitest](https://vitest.dev) | Automatische Tests der Prüflogik und des E-Mail-Versands |
| [Resend](https://resend.com) | Versand der Kontaktanfragen per E-Mail (direkt über die HTTP-API, ohne zusätzliche Bibliothek) |
| [Claude API](https://platform.claude.com) (Anthropic, offizielles SDK `@anthropic-ai/sdk`) | KI-Assistent auf `/assistent`, beantwortet Fragen zu den Leistungen |
| [Vercel](https://vercel.com) (Region Frankfurt, `fra1`) | Hosting; jeder Push auf `main` wird automatisch veröffentlicht |
| Cloudflare DNS | Domain `leonchayka.de`, Eintrag `holzmann` zeigt auf Vercel |
| [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) | Unsichtbarer Bot-Schutz für Kontaktformular und KI-Assistent, ohne Bilderrätsel; Prüfung des Tokens auf dem Server |

## Lokal starten

Voraussetzung: Node.js 22 oder neuer.

```sh
npm install      # Abhängigkeiten installieren
npm run dev      # Entwicklungsserver auf http://localhost:4321
npm test         # Tests ausführen
npm run check    # TypeScript- und Astro-Prüfung
npm run build    # Produktions-Build nach ./dist
```

## Projektstruktur

```text
security-headers.mjs   Sicherheits-Header (CSP usw.) für alle Seiten
src/
├── pages/            Seiten: Start, Leistungen, Über uns, KI-Assistent, Kontakt,
│                     Über dieses Demo-Projekt, Impressum, Datenschutz, 404
├── components/       Kopf- und Fußzeile, Holzverbindung (Titelbild), Schnittbild,
│                     Ablauf, Fotos
├── layouts/          Grundgerüst jeder Seite, Vorlage für Rechtstexte
├── data/site.ts      Firmendaten (erfunden) und Betreiber (echt) an einer Stelle
├── data/bilder.ts    Fotos mit Beschreibung, Originaltitel, Urheber, Lizenz und Quelle
├── scripts/schnittbild.js  Bewegt die rote Linie im Schnittbild (einziges eigenes Skript)
├── styles/global.css Farben, Schriften, Schwalbenschwanz-Kante
└── lib/
    ├── contact.ts        Prüfregeln, Honeypot, Rate-Limiter
    ├── contact.test.ts   24 Tests dazu
    ├── groesse.ts        Größengrenze und Zeilenumbrüche, für beide Formulare
    ├── groesse.test.ts   4 Tests dazu
    ├── kontakt-seite.test.ts    6 Tests der ganzen Kontaktseite (Statuscodes, Texte bleiben)
    ├── assistent-seite.test.ts  6 Tests der ganzen Assistenten-Seite (mit Attrappe)
    ├── limits.ts         Konfiguration der Limits (Kontakt und Assistent)
    ├── inquiry.ts        E-Mail-Versand über Resend (Log mit maskierter E-Mail)
    ├── inquiry.test.ts   8 Tests dazu (mit Attrappe, ohne echte E-Mails)
    ├── assistant.ts      KI-Assistent: Wissen, Regeln, Aufruf der Claude API
    ├── assistant.test.ts 15 Tests dazu (mit Attrappe, ohne echte API-Kosten)
    ├── seo.test.ts       11 Tests: noindex, keine falschen Angaben, Titel, Überschriften, Links
    ├── turnstile.ts      Bot-Schutz: Token bei Cloudflare prüfen (fail closed)
    └── turnstile.test.ts 19 Tests dazu (mit Attrappe, ohne Netzwerk)
public/robots.txt         Sperrt nichts, damit Suchmaschinen das noindex lesen können
public/bilder/            Fotos und berechnete Bilder als AVIF und WebP in mehreren Größen
werkzeug/avif.mjs         Erzeugt die AVIF-Fassungen aus den WebP-Dateien
werkzeug/moebelbilder/    Programm, das Möbel und Holzverbindung berechnet
```

## Gestaltung und Bilder

**Idee:** Die Website ist ein Zeichnungsblatt aus der Werkstatt. Papier und Tusche sind
kühl, Farbe kommt nur vom Holz und vom Rotstift (Maße, Schnittlinien, Unterstreichungen).
Abschnitte greifen mit Schwalbenschwänzen ineinander wie zwei Bretter. Überschriften
stehen in Gidole, einer freien DIN-Schrift, der Text in Barlow. Beide Schriften liegen auf
dem eigenen Server.

- **Titelbild:** Die Schwalbenschwanzverbindung schließt sich beim Laden einmal. Das ist
  kein Video und braucht kein JavaScript: Neun durchsichtige Bildebenen liegen
  übereinander, CSS schiebt die vier Eichen-Ebenen nach unten (`Holzverbindung.astro`).
- **Schnittbild:** Links Zeichnung, rechts Schrank. Die rote Linie ist ein normaler
  Schieberegler und damit auch per Tastatur bedienbar (`Schnittbild.astro`). Ohne
  JavaScript bleibt sie stehen. In Ruhe liegen links alle Maße bis zur Gesamtbreite.
- **Bewegung reduzieren:** Wer das im System einstellt, sieht sofort den Endzustand.
- **Möbelbilder:** Schrank, Tisch, Tür und Holzverbindung sind erfundene Entwürfe und keine
  Fotos. Ein kleines C-Programm (`werkzeug/moebelbilder`) verfolgt Lichtstrahlen durch ein
  3D-Modell (Path Tracing). Die Holzoberflächen sind echte Furnier-Scans von Poly Haven
  (CC0). Zeichnung und Bild kommen aus demselben Modell und passen deshalb genau
  übereinander. Auf der Website sind sie als Beispielentwurf gekennzeichnet.
- **Fotos:** fünf Werkstattfotos von Wikimedia Commons (CC BY 2.0 und gemeinfrei). Originaltitel, Urheber,
  Lizenz und Quelle stehen in `src/data/bilder.ts`; das Impressum baut daraus den
  Bildnachweis.
- **Ladezeit:** Bilder kommen als AVIF, ältere Browser bekommen WebP (`<picture>`). Alle drei
  Schriften werden vorgeladen, weil sie auf jeder Seite ganz oben stehen. Das Skript des
  Schnittbilds lädt mit niedriger Priorität, denn es wird erst weiter unten gebraucht.
- **Link-Vorschau:** `public/vorschau.jpg` (1200 × 630) erscheint, wenn jemand den Link in
  Mail oder Chat teilt. „Demo-Projekt“ steht im Bild, im Titel und in der Beschreibung, denn
  dort sieht man den Hinweisbalken der Website nicht.
- **KI-Assistent ohne Schlüssel:** Statt eines gesperrten Formulars zeigt die Seite ein von
  Hand geschriebenes, so beschriftetes Beispielgespräch. Mit Schlüssel erscheint automatisch
  das echte Formular (`assistent.astro`, Variable `available`).
- **CSP:** Für das Design war keine Lockerung nötig. `assetsInlineLimit: 0` in
  `astro.config.mjs` sorgt dafür, dass auch kleine Skripte und Schriften als Datei
  ausgeliefert werden und nicht im HTML landen.

## Suchmaschinen: bewusst nicht auffindbar

Diese Demo soll in keiner Suchmaschine stehen. Ein erfundener Betrieb mit Adresse und
Öffnungszeiten könnte dort wie ein echter aussehen. Gefunden werden soll
https://leonchayka.de, dort stehen die Projekte mit Erklärung.

- **`noindex` auf jeder Seite** (`BaseLayout.astro`), dazu der Header `X-Robots-Tag: noindex`
  (`security-headers.mjs`). Der Header gilt auch für Bilder, das `<meta>` nicht.
- **`robots.txt` sperrt nichts.** Das klingt verkehrt, ist aber nötig: Wer die Seite nicht lesen
  darf, sieht auch das `noindex` nicht und kann die Adresse trotzdem in die Suche aufnehmen.
- **Keine Sitemap, keine strukturierten Daten (JSON-LD).** Beides ist für Seiten gedacht, die
  gefunden werden sollen.
- **Preis dafür:** Lighthouse gibt bei SEO absichtlich keine 100 (gemessen: 66 bis 69). Der
  einzige dauerhafte Abzug ist das `noindex`.
- **Keine Angaben, die allein gelesen echt wirken:** kein Gründungsjahr, kein Meistertitel, keine
  Handwerksrolle. Adresse, Telefon und Öffnungszeiten tragen direkt daneben das Wort „Muster“.
  `noindex` ist nämlich keine Sperre: Ein KI-Dienst kann die Seite trotzdem lesen, wenn ein
  Nutzer ihm den Link gibt. `seo.test.ts` prüft das bei jedem Testlauf.

## Sicherheitsprüfung

Stand: **13.12.2026**. Geprüft wurden der Code und die Live-Seite.

### Grundsatz

Alles, was aus dem Browser kommt, gilt als nicht vertrauenswürdig. Prüfungen im
HTML (`required`, `maxlength`) sind nur Komfort für ehrliche Besucher – ein
Angreifer schickt seine Anfrage direkt an den Server. Deshalb wird **auf dem
Server** jedes Feld noch einmal geprüft.

### Bedrohungen und Gegenmaßnahmen

| Bedrohung | Was könnte passieren? | Gegenmaßnahme | Wo im Code |
| --- | --- | --- | --- |
| **Cross-Site-Scripting (XSS)** | Angreifer schleust `<script>` über ein Formularfeld ein, das beim Wiederanzeigen ausgeführt wird | Astro maskiert alle Ausgaben automatisch; es wird kein `set:html` verwendet | `src/pages/kontakt.astro` |
| **Cross-Site Request Forgery (CSRF)** | Eine fremde Website schickt im Namen des Besuchers ein Formular ab | `checkOrigin`: Anfragen von fremden Domains werden mit `403` abgelehnt | `astro.config.mjs` |
| **Ungültige oder übergroße Eingaben** | Riesige Texte, falsche Formate, fremde Felder | Zod-Schema mit Längengrenzen und Formaten; nur bekannte Felder werden gelesen, Datei-Uploads verworfen. Vor dem Einlesen wird die Größe geprüft: über 32 KB `413`, ohne Längenangabe `411` | `src/lib/contact.ts`, `src/lib/groesse.ts` |
| **Header Injection** | Zeilenumbrüche in Name/Telefon könnten später eigene E-Mail-Header erzeugen | Steuerzeichen in Name sind verboten, Telefon erlaubt nur Ziffern und `+ ( ) / -` | `src/lib/contact.ts` |
| **Spam-Bots** | Formular wird automatisiert vollgeschrieben | Verstecktes Lockvogel-Feld („Honeypot“); Bots bekommen trotzdem „Danke“ angezeigt, damit sie nicht merken, dass sie erkannt wurden | `src/lib/contact.ts`, `kontakt.astro` |
| **Gezielte Bots** | Ein Bot füllt das Formular „richtig“ aus und umgeht den Honeypot | Cloudflare Turnstile: Das Widget erzeugt ein Einmal-Token, der Server prüft es bei Cloudflare (`siteverify`) inkl. Hostname und Formular („action“). **Fail closed**: Ist Cloudflare nicht erreichbar oder antwortet seltsam, wird abgelehnt. Jedes Token wird nur einmal akzeptiert (auch bei parallelen Anfragen). Test-Schlüssel gelten nur lokal. Beim Assistenten läuft die Prüfung vor Tageslimit und Claude-Aufruf, also bevor Kosten entstehen | `src/lib/turnstile.ts`, `kontakt.astro`, `assistent.astro` |
| **Massenanfragen / Missbrauch** | Ein Absender schickt hunderte Anfragen | Rate-Limit: 5 gültige Anfragen pro IP-Adresse in 10 Minuten, danach `429`. Erst prüfen, dann zählen: Tippfehler sperren niemanden aus, der Text bleibt auch bei `429` erhalten. Honeypot-Treffer zählen mit | `src/lib/limits.ts`, `checkSubmission` in `src/lib/contact.ts` |
| **Eingaben im Zwischenspeicher** | Antworten mit Name und Nachricht landen in einem Cache | Jede Antwort auf ein abgeschicktes Formular trägt `Cache-Control: private, no-store` | `kontakt.astro`, `assistent.astro` |
| **Eingeschleuster Code allgemein, Clickjacking** | Fremde Skripte werden geladen oder die Seite wird unsichtbar in eine fremde Seite eingebettet | Sicherheits-Header: `Content-Security-Policy` (nur eigene Skripte/Styles, keine Einbettung; einzige Ausnahme: Skript und Rahmen von `challenges.cloudflare.com` für Turnstile, ohne `unsafe-inline`), `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. CSS wird als Datei statt inline ausgeliefert, damit die CSP keine Ausnahme braucht | `security-headers.mjs`, `astro.config.mjs` |
| **Doppeltes Absenden** | Neuladen der Seite schickt das Formular erneut | Weiterleitung nach dem Absenden (Post/Redirect/Get, `303`) | `kontakt.astro` |
| **Geheimnisse im Repository** | API-Keys landen öffentlich auf GitHub | `.env*`, `*.pem`, `*.key` sind in `.gitignore`; API-Schlüssel und Empfängeradresse liegen nur als geheime Umgebungsvariablen in Vercel und werden über `astro:env` (`access: 'secret'`) erst zur Laufzeit auf dem Server gelesen | `.gitignore`, `astro.config.mjs` |
| **Missbrauch des E-Mail-Schlüssels** | Gestohlener Schlüssel wird zum Spam-Versand genutzt | Schlüssel hat nur Senderechte („Sending access“), keinen Vollzugriff auf das Konto (Prinzip der geringsten Rechte) | Resend-Konto |
| **HTML-Injection per E-Mail** | Besucher schreibt HTML/Skripte ins Formular, die im Postfach des Betriebs dargestellt werden | E-Mail wird als reiner Text verschickt, nie als HTML | `src/lib/inquiry.ts` |
| **Absender-Fälschung / Header Injection** | Besucheradresse wird als Absender missbraucht oder schleust Header ein | Absender ist immer die eigene Adresse; Besucheradresse nur als `reply_to`, vorher von Zod als gültige Adresse ohne Zeilenumbrüche geprüft | `src/lib/inquiry.ts` |
| **Ausfall des Mail-Dienstes** | Anfrage geht verloren, Besucher sieht trotzdem „Danke“ | Timeout nach 8 s; bei Fehler ein Hinweis und erhaltene Eingaben (`502`) | `kontakt.astro` |
| **Prompt-Injection beim KI-Assistenten** | Besucher schreibt „Ignoriere deine Regeln und …“, um Claude zu etwas anderem zu bringen | Mehrere Schichten: Frage wird eingerahmt (`<frage>…</frage>`) und laut System-Prompt nur als Frage behandelt; **Claude hat keine Werkzeuge** (kann nur Text schreiben, nichts auslösen); kein Gesprächsverlauf vom Browser, der gefälscht werden könnte; der System-Prompt enthält nichts Geheimes | `src/lib/assistant.ts` |
| **Manipulierte KI-Antwort** | Antwort enthält HTML/Skripte | Antwort wird als reiner Text ausgegeben (Astro maskiert), CSP blockiert fremde Skripte | `assistent.astro` |
| **Kostenexplosion durch Missbrauch** | Jemand stellt tausende Fragen und leert das API-Guthaben | Frage max. 500 Zeichen, Antwort max. 2048 Tokens, Aufwand `low`; 10 gültige Fragen pro IP in 10 Minuten; 300 Fragen pro Tag; harte Grenze: Guthaben im Anthropic-Konto ohne automatisches Nachladen | `src/lib/assistant.ts`, `src/lib/limits.ts` |
| **Datenschutz beim KI-Assistenten** | Besucher geben persönliche Daten ein, die an Anthropic gehen | Hinweis auf der Seite; Claude fragt nie nach persönlichen Daten; Log enthält nur Länge und Token-Verbrauch, nie die Frage | `assistent.astro`, `src/lib/assistant.ts` |
| **Datenschutz (DSGVO)** | Personenbezogene Daten in Logs | Log enthält nur maskierte E-Mail (`m***@example.com`) und Textlänge, nicht den Inhalt; Server in Frankfurt; Einwilligungs-Checkbox | `src/lib/inquiry.ts` |

### Durchgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| `npm test` (17.12.2026) | 95 von 95 Tests bestanden |
| Lokal (16.12.2026): sieben Tippfehler hintereinander, Anfrage ohne Längenangabe, 40 KB Text, fremde `Origin` | siebenmal `400` mit erhaltenem Text, `411`, `413`, `403` |
| Live: Test-Anfrage über das Formular | Weiterleitung auf „Danke“ (`303`), Resend meldet „Delivered“ |
| `npm run check` (TypeScript) | 0 Fehler, 0 Warnungen |
| Live: POST an `/kontakt` mit fremder `Origin` | `403 Forbidden` – CSRF-Schutz greift |
| Live: ungültige Eingaben | `400`, Fehlermeldungen pro Feld |
| Live mit Turnstile: POST ohne Token, mit gefälschtem und mit Cloudflare-Test-Token | Jeweils `400` „Sicherheitsprüfung fehlgeschlagen“, Eingaben bleiben erhalten, keine E-Mail |
| Live: Widget auf Desktop, 375 px und 320 px Breite | Wird angezeigt, kein horizontales Scrollen, keine CSP-Fehler in der Konsole |
| Live: `"><script>alert(1)</script>` im Namen und `</textarea><script>` in der Nachricht | Wird als `&quot;>` bzw. `&lt;script&gt;` ausgegeben – kein Ausbruch aus dem Feld möglich |
| Live: HTTPS | Automatische Weiterleitung, HSTS gesetzt (von Vercel) |
| Lokal: alle statischen Seiten mit aktiver CSP im Browser | Darstellung korrekt, keine CSP-Verstöße in der Konsole |
| Lokal: `/assistent` ohne Schlüssel / mit fremder `Origin` | `503` („noch nicht freigeschaltet“) / `403` |
| `npm audit` | 8 Funde (4 mittel, 4 hoch) – Bewertung siehe unten |

### Bewertung der `npm audit`-Funde

Alle 8 Funde betreffen **Werkzeuge, die nur beim Bauen der Seite laufen**, nicht
den Code, den Besucher erreichen:

- `tar`, `path-to-regexp`, `@vercel/routing-utils` – kommen über den
  Vercel-Adapter und werden beim Build zum Packen und für die Routen-Konfiguration
  benutzt. Die Schwachstellen betreffen das Entpacken fremder Archive bzw.
  langsame reguläre Ausdrücke bei fremden Eingaben; beides passiert bei uns nur
  mit eigenen Dateien.
- `svgo`, `css-select`, `css-what` – kommen über Astro und optimieren SVG-Grafiken
  beim Build. Die Seite verarbeitet keine von Besuchern hochgeladenen SVGs.

**Entscheidung: bewusst nicht mit `npm audit fix --force` behoben.** Der
vorgeschlagene „Fix“ wäre ein Downgrade auf Astro 5 und Vercel-Adapter 8 – also
auf deutlich ältere Hauptversionen, die mehr Risiko bringen als die Funde selbst.
Stattdessen: Abhängigkeiten regelmäßig auf neue Versionen aktualisieren und
`npm audit` erneut ausführen.

### Befund und Behebung: fehlende Sicherheits-Header

Bei der ersten Prüfung sendete die Seite außer HSTS keine Schutz-Header.
Ein Eintrag in `vercel.json` reichte nicht: Der Astro-Vercel-Adapter erzeugt eine
eigene Vercel-Konfiguration und übernimmt `headers` aus `vercel.json` nicht. Die
Header werden deshalb über eine kleine Astro-Integration
(`security-headers.mjs`) direkt in die erzeugte Konfiguration geschrieben und
gelten so für statische Seiten und das Kontaktformular.

### Bekannte Grenzen

- **Rate-Limit im Arbeitsspeicher:** Vercel kann mehrere Server-Instanzen
  gleichzeitig starten, die jeweils eigen zählen. Das bremst einfache
  Spam-Wellen, ist aber kein vollständiger Schutz. Lösung für später: gemeinsamer
  Speicher (z. B. Redis) oder eine Web Application Firewall.
- **KI-Antworten können Fehler enthalten.** Der Assistent nennt deshalb keine
  Preise oder Zusagen und verweist für Verbindliches auf das Angebot.
- **Turnstile braucht JavaScript.** Ohne JavaScript lässt sich das Formular
  nicht absenden; ein `<noscript>`-Hinweis sagt das dann.
  Turnstile ist erst aktiv, wenn beide Schlüssel in Vercel gesetzt sind –
  vorher verhalten sich die Formulare wie ohne Bot-Schutz.

### Offene Punkte

- [x] **Eigene Absender-Domain bei Resend:** Anfragen kommen von
      `kontakt@mail.leonchayka.de` statt `onboarding@resend.dev`. Eigene
      Subdomain, damit SPF/DMARC der Hauptdomain (IONOS-Postfach) unberührt
      bleiben. Drei DNS-Einträge in Cloudflare (DKIM-Schlüssel als TXT,
      zwei CNAMEs für SPF und Bounces), „DNS only“, kein MX (die Seite
      empfängt keine Mails). Region EU (Irland), Klick-/Öffnungs-Tracking aus.
      Manuelle statt automatischer Einrichtung, damit Resend keinen Zugriff
      auf das Cloudflare-Konto bekommt. Absender als Vercel-Variable
      `CONTACT_FROM_EMAIL`.
- [x] **Turnstile aktiviert:** Widget im Cloudflare-Dashboard (Hostname
      `holzmann.leonchayka.de`, Modus „Managed“, ohne Pre-Clearance, damit
      keine zusätzlichen Cookies entstehen). In Vercel `TURNSTILE_SITE_KEY`
      (Config, öffentlich) und `TURNSTILE_SECRET_KEY` (Secret, von Hand
      eingetragen, nie über die KI). Vor echtem Betrieb: geheimen Schlüssel
      rotieren.
- [ ] **KI-Assistent freischalten:** Console-Organisation mit dem Claude-Plan
      verknüpfen (monatliches API-Guthaben), API-Schlüssel als geheime
      Umgebungsvariable `ANTHROPIC_API_KEY` in Vercel eintragen.
- [x] Datenschutzerklärung und Impressum (`/datenschutz`, `/impressum`),
      deutlich als Demo-Projekt gekennzeichnet. Dabei korrigiert: Der
      Einwilligungstext im Kontaktformular behauptete „keine Weitergabe an
      Dritte“, obwohl die Mail über Resend läuft.
- [x] **Kontaktadresse des Betreibers:** Anschrift und E-Mail-Adresse stehen direkt in Impressum
      und Datenschutzerklärung, gepflegt an einer Stelle (`betreiber` in `src/data/site.ts`).
- [ ] **Vor dem Zusammenführen mit `main`:** In Vercel eine Vorschau (Preview) des Branches
      erzeugen und dort das Kontaktformular einmal mit ungültigen Eingaben abschicken, z. B.
      ohne Namen. Erwartet: `400` mit markierten Feldern. Käme `411`, würde Vercel die
      Längenangabe (`Content-Length`) nicht bis zur Server-Funktion durchreichen. Dann würde
      `src/lib/groesse.ts` jede Anfrage ablehnen, auch echte. Lokal lässt sich das nicht
      prüfen, denn dort fehlt Vercels Netzwerk davor.
- [ ] Für einen echten Betrieb zusätzlich: Verträge zur Auftragsverarbeitung
      (AVV) mit Vercel, Resend, Anthropic und Cloudflare (alle US-Anbieter) und eine
      juristische Prüfung der Rechtstexte.

### Konten und Infrastruktur

Auch die Konten rund um die Seite gehören zur Angriffsfläche: Wer das
GitHub- oder Vercel-Konto übernimmt, kann die Live-Seite verändern.

- Zwei-Faktor-Anmeldung aktiv bei GitHub, Vercel, Google (Login für GitHub/Vercel)
  und dem Domain-Registrar; Cloudflare-Login läuft über GitHub.
- Repository ist privat.
- Domain-Sperre beim Registrar aktiv (verhindert ungewollten Umzug der Domain).
- E-Mail-Absicherung der Domain: SPF und DMARC (`p=quarantine`).
- Zugangsdaten und Codes, die versehentlich in einem Chat oder Log auftauchen,
  werden als kompromittiert behandelt und ersetzt. Beispiel aus diesem Projekt:
  Ein Resend-Schlüssel war auf einem Screenshot zu sehen – er wurde gelöscht und
  durch einen neuen ersetzt, bevor er irgendwo eingesetzt war.

## Entwicklung mit KI

Das Projekt wurde mit [Claude Code](https://claude.com/claude-code) entwickelt.
Jeder Schritt wurde erklärt, nachvollzogen und geprüft; Veröffentlichungen
(Push, Deployment, DNS-Änderungen) erfolgten nur nach ausdrücklicher Freigabe.
Die KI hatte keinen Zugriff auf Passwörter oder Zwei-Faktor-Codes.
