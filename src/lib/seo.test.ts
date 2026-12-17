// Prüft an den fertig erzeugten Seiten: Die Demo bleibt aus Suchmaschinen heraus, gibt den
// erfundenen Betrieb nie als echt aus, und das Handwerkliche (Titel, Überschriften, Links) stimmt.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { securityHeaders } from '../../security-headers.mjs';
import robots from '../../public/robots.txt?raw';
import { betreiber } from '../data/site';
import { buildSystemPrompt } from './assistant';

vi.mock('astro:env/server', () => ({
  ANTHROPIC_API_KEY: undefined,
  RESEND_API_KEY: undefined,
  CONTACT_TO_EMAIL: undefined,
  CONTACT_FROM_EMAIL: undefined,
  TURNSTILE_SITE_KEY: undefined,
  TURNSTILE_SECRET_KEY: undefined,
}));

// Alle Seiten im Ordner, nicht nur eine Liste: Eine neue Seite wird so automatisch mitgeprüft.
type Komponente = Parameters<AstroContainer['renderToString']>[0];
const module = import.meta.glob<{ default: Komponente }>('../pages/*.astro', { eager: true });
const pfadVon = (datei: string) => datei.replace('../pages', '').replace('.astro', '').replace('/index', '/');

const basis = new URL('https://holzmann.leonchayka.de');
const html = new Map<string, string>();

beforeAll(async () => {
  const container = await AstroContainer.create();
  for (const [datei, { default: seite }] of Object.entries(module)) {
    const pfad = pfadVon(datei);
    const request = new Request(new URL(pfad, basis));
    html.set(pfad, await container.renderToString(seite, { request, partial: false }));
  }
});

const text = (s: string) => s.replaceAll('&amp;', '&');
const titel = (s: string) => text(s.match(/<title>(.*?)<\/title>/)![1]);
const beschreibung = (s: string) => text(s.match(/<meta name="description" content="([^"]*)"/)![1]);

describe('Nicht in Suchmaschinen', () => {
  it('jede Seite trägt noindex, dazu der Header für Bilder und alles andere', () => {
    expect(html.size).toBeGreaterThanOrEqual(9);
    for (const [pfad, s] of html) expect(s, pfad).toContain('<meta name="robots" content="noindex">');
    expect(securityHeaders['X-Robots-Tag']).toBe('noindex');
  });

  it('robots.txt sperrt nichts, sonst sähe niemand das noindex', () => {
    const regeln = robots.split('\n').filter((z) => z && !z.startsWith('#'));
    expect(regeln).toEqual(['User-agent: *', 'Allow: /']);
  });
});

describe('Der erfundene Betrieb wirkt nie echt', () => {
  it('jede Seite nennt ihn sichtbar erfunden und verlinkt den Entwickler', () => {
    for (const [pfad, s] of html) {
      expect(s, pfad).toContain('Diese Tischlerei ist erfunden');
      expect(s, pfad).toContain(`href="${betreiber.website}"`);
    }
  });

  it('"Muster" steht direkt an Adresse, Kontakt und Zeiten im Fuß', () => {
    for (const [pfad, s] of html)
      for (const zusatz of ['(Musteradresse)', '(Musterkontakt)', '(Musterzeiten)'])
        expect(s, pfad).toContain(zusatz);
    expect(html.get('/kontakt')).toContain('Musterangaben');
  });

  it('Leistungen und Kontakt sagen auch im Hauptteil, dass man nichts bestellen kann', () => {
    for (const pfad of ['/leistungen', '/kontakt'])
      expect(html.get(pfad)!.match(/<main[\s\S]*<\/main>/)?.[0], pfad).toContain('Hier kann niemand Möbel bestellen');
  });

  it('keine Seite und keine Antwortvorgabe behauptet Meistertitel, Gründungsjahr oder Eintragung', () => {
    const verboten = /1987|Meisterbetrieb|Tischlermeister|Handwerksrolle|Werner Holzmann|\d+ (Tischler|Auszubildende)/;
    for (const [pfad, s] of html) expect(s, pfad).not.toMatch(verboten);
    expect(buildSystemPrompt()).not.toMatch(verboten);
  });

  it('keine Seite enthält strukturierte Daten, die nach einem echten Betrieb aussehen könnten', () => {
    for (const [pfad, s] of html) expect(s, pfad).not.toMatch(/ld\+json|itemtype=/);
  });

  it('Impressum und Datenschutzerklärung nennen den echten Betreiber mit Anschrift', () => {
    for (const pfad of ['/impressum', '/datenschutz'])
      for (const angabe of [betreiber.name, betreiber.strasse, betreiber.ort, `mailto:${betreiber.email}`])
        expect(html.get(pfad), pfad).toContain(angabe);
  });
});

describe('Jede Seite', () => {
  it('hat einen eigenen Titel, in dem "Demo" nicht abgeschnitten wird', () => {
    const alle = [...html.values()].map(titel);
    expect(new Set(alle).size).toBe(alle.length);
    // Auch Browser-Tabs und Link-Vorschauen kürzen. Das "(Demo)" am Ende muss sichtbar bleiben.
    for (const t of alle) {
      expect(t).toContain('Demo');
      expect(t.length, t).toBeLessThanOrEqual(60);
    }
  });

  it('hat eine eigene Beschreibung, die den Betrieb nicht als echt ausgibt', () => {
    const alle = [...html.values()].map(beschreibung);
    expect(new Set(alle).size).toBe(alle.length);
    for (const b of alle) {
      expect(b).toMatch(/Demo|erfunden/);
      expect(b.length, b).toBeLessThanOrEqual(160);
    }
  });

  it('hat genau eine h1 und überspringt keine Überschriftenebene', () => {
    for (const [pfad, s] of html) {
      const ebenen = [...s.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
      expect(ebenen.filter((e) => e === 1), pfad).toHaveLength(1);
      ebenen.forEach((e, i) => expect(e, pfad).toBeLessThanOrEqual((ebenen[i - 1] ?? 0) + 1));
    }
  });

  it('gibt jedem Bild ein alt-Attribut', () => {
    // Leer (alt="") ist erlaubt: So kennzeichnet man reine Schmuckbilder.
    for (const [pfad, s] of html)
      for (const [bild] of s.matchAll(/<img[^>]*>/g)) expect(bild, pfad).toMatch(/\salt(=|\s|>)/);
  });

  it('verlinkt nur Seiten und Sprungziele, die es gibt', () => {
    for (const [pfad, s] of html)
      for (const [, ziel] of s.matchAll(/<a[^>]* href="([/#][^"]*)"/g)) {
        const { pathname, hash } = new URL(text(ziel), new URL(pfad, basis));
        const zielseite = html.get(pathname);
        expect(zielseite, `${pfad} → ${ziel}`).toBeDefined();
        if (hash) expect(zielseite, `${pfad} → ${ziel}`).toContain(`id="${hash.slice(1)}"`);
      }
  });
});
