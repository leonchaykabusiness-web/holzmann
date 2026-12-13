// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import securityHeaders from './security-headers.mjs';

// https://astro.build/config
export default defineConfig({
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
  security: {
    // Schutz vor CSRF: Formulare werden nur angenommen, wenn sie von unserer
    // eigenen Domain abgeschickt wurden. Ist in Astro Standard, hier bewusst
    // ausgeschrieben, damit die Entscheidung im Code sichtbar ist.
    checkOrigin: true,
  },
});
