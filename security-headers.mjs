// Sicherheits-Header für jede Antwort der Website.
//
// Warum nicht einfach in vercel.json? Der Astro-Vercel-Adapter erzeugt beim
// Bauen eine eigene Vercel-Konfiguration (.vercel/output/config.json) und
// übernimmt `headers` aus vercel.json dabei nicht. Diese kleine Integration
// trägt die Header deshalb direkt in die erzeugte Konfiguration ein – so gelten
// sie für statische Seiten UND für das serverseitige Kontaktformular.

import { readFile, writeFile } from 'node:fs/promises';

export const securityHeaders = {
  // Content-Security-Policy: Der Browser lädt Skripte, Styles, Bilder usw. nur
  // von unserer eigenen Domain. Eingeschleuster Code (XSS) wird blockiert.
  'Content-Security-Policy': [
    "default-src 'self'",
    // Ausnahme: das Spam-Schutz-Skript von Cloudflare Turnstile (nur auf den
    // Formularseiten eingebunden). Laut Cloudflare-Doku ist das die nötige Freigabe.
    "script-src 'self' https://challenges.cloudflare.com",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    // Das Turnstile-Widget läuft in einem iframe von Cloudflare. Ohne diese
    // Zeile gälte default-src 'self' und der Browser würde es blockieren.
    'frame-src https://challenges.cloudflare.com',
    "form-action 'self'", // Formulare dürfen nur an uns selbst gehen
    "frame-ancestors 'none'", // Seite darf nicht in fremde Seiten eingebettet werden
    "base-uri 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; '),
  // Browser soll den Dateityp nicht "erraten" (verhindert z. B. Text als Skript).
  'X-Content-Type-Options': 'nosniff',
  // Älterer Schutz vor Einbettung (Clickjacking), für ältere Browser.
  'X-Frame-Options': 'DENY',
  // Beim Klick auf fremde Links nur die Domain weitergeben, nicht die ganze URL.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Kamera, Mikrofon, Standort und Zahlungen braucht die Seite nicht.
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  // Kein Schutz vor Angriffen, sondern vor Verwechslung: Der Betrieb ist erfunden und soll
  // nicht in Suchmaschinen stehen. Der Header gilt auch für Bilder, das <meta> im HTML nicht.
  'X-Robots-Tag': 'noindex',
};

export default function securityHeadersIntegration() {
  return {
    name: 'holzmann-security-headers',
    hooks: {
      // Läuft nach dem Vercel-Adapter (Astro führt den Adapter zuerst aus).
      'astro:build:done': async ({ logger }) => {
        const configUrl = new URL('./.vercel/output/config.json', import.meta.url);
        const config = JSON.parse(await readFile(configUrl, 'utf8'));
        config.routes ??= [];
        // Ganz vorne einfügen; `continue: true` heißt: Header setzen und dann
        // ganz normal weiter zur passenden Seite.
        config.routes.unshift({ src: '/(.*)', headers: securityHeaders, continue: true });
        await writeFile(configUrl, JSON.stringify(config, null, 2));
        logger.info('Sicherheits-Header in .vercel/output/config.json eingetragen.');
      },
    },
  };
}
