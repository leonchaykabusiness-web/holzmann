// @ts-check
import { defineConfig, envField } from 'astro/config';
import vercel from '@astrojs/vercel';
import securityHeaders from './security-headers.mjs';

// https://astro.build/config
export default defineConfig({
  // Feste Adresse der Website: Daraus entstehen die Links für Suchmaschinen (canonical)
  // und für das Vorschaubild in Mail und Chat (siehe BaseLayout.astro).
  site: 'https://holzmann.leonchayka.de',
  // Standard: Alle Seiten werden beim Bauen als fertiges HTML erzeugt (schnell, sicher).
  // Nur Seiten mit `export const prerender = false` (z. B. das Kontaktformular)
  // laufen auf dem Server, über den Vercel-Adapter.
  output: 'static',
  adapter: vercel(),
  // Sicherheits-Header (CSP usw.) für alle Seiten, siehe security-headers.mjs.
  integrations: [securityHeaders()],
  build: {
    // CSS immer als eigene Datei ausliefern statt als <style> im HTML.
    // So kann die Content-Security-Policy (security-headers.mjs) mit `style-src 'self'`
    // eingeschleuste Inline-Styles komplett verbieten.
    inlineStylesheets: 'never',
  },
  vite: {
    build: {
      // Auch kleine Skripte und Schriften als eigene Datei ausliefern. Sonst baut
      // Vite sie direkt ins HTML/CSS ein, und die strenge CSP würde sie blockieren.
      assetsInlineLimit: 0,
      // Ein gemeinsames Stylesheet statt vier kleiner: weniger Anfragen, bevor der Browser
      // zeichnen darf, und auf der nächsten Seite liegt es schon im Zwischenspeicher.
      cssCodeSplit: false,
    },
  },
  // Umgebungsvariablen für den E-Mail-Versand. Astro prüft beim Start, dass
  // sie das richtige Format haben. `access: 'secret'` heißt: Die Werte landen
  // nie im Code, der an den Browser geht, und werden erst zur Laufzeit gelesen.
  // Gesetzt werden sie in Vercel (Settings → Environment Variables).
  env: {
    schema: {
      RESEND_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Empfänger der Anfragen (bewusst nicht im Code: privat).
      CONTACT_TO_EMAIL: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Schlüssel für den KI-Assistenten (Anthropic Claude API).
      ANTHROPIC_API_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Spam-Schutz Cloudflare Turnstile (siehe src/lib/turnstile.ts).
      // Der Sitekey ist absichtlich öffentlich: Er steht ohnehin im HTML, damit
      // das Widget im Browser weiß, zu welcher Website es gehört.
      TURNSTILE_SITE_KEY: envField.string({ context: 'server', access: 'public', optional: true }),
      // Der geheime Schlüssel prüft die Tokens auf dem Server und darf nie in
      // den Browser. Turnstile ist nur aktiv, wenn BEIDE Schlüssel gesetzt sind.
      TURNSTILE_SECRET_KEY: envField.string({ context: 'server', access: 'secret', optional: true }),
      // Absender. Ohne eigene Domain bei Resend nur diese Test-Adresse möglich.
      CONTACT_FROM_EMAIL: envField.string({
        context: 'server',
        access: 'secret',
        default: 'Tischlerei Holzmann <onboarding@resend.dev>',
      }),
    },
  },
  security: {
    // Schutz vor CSRF: Formulare werden nur angenommen, wenn sie von unserer
    // eigenen Domain abgeschickt wurden. Ist in Astro Standard, hier bewusst
    // ausgeschrieben, damit die Entscheidung im Code sichtbar ist.
    checkOrigin: true,
  },
});
