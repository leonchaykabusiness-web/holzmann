// Prüft die Assistenten-Seite als Ganzes, einmal ohne und einmal mit Schlüssel.
// Anthropic ist durch eine Attrappe ersetzt: keine Kosten, kein Netzwerk.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { FetchState } from 'astro/fetch';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Assistent from '../pages/assistent.astro';
import { askAssistant } from './assistant';

const umgebung = vi.hoisted(() => ({ schluessel: undefined as string | undefined }));
vi.mock('astro:env/server', () => ({
  get ANTHROPIC_API_KEY() {
    return umgebung.schluessel;
  },
  TURNSTILE_SITE_KEY: undefined,
  TURNSTILE_SECRET_KEY: undefined,
}));
vi.mock('./assistant', async (original) => ({
  ...(await original<typeof import('./assistant')>()),
  askAssistant: vi.fn(async () => ({ status: 'ok', answer: 'Antwort der Attrappe' })),
}));

// Wie in kontakt-seite.test.ts: je Test eine eigene IP-Adresse.
let ip = 0;
const basis = Object.getPrototypeOf(FetchState.prototype) as FetchState;
const adresse = vi.spyOn(basis, 'getClientAddress');
beforeEach(() => {
  adresse.mockReturnValue(`198.51.100.${++ip}`);
  vi.mocked(askAssistant).mockClear();
  umgebung.schluessel = 'attrappe';
});

const container = await AstroContainer.create();

async function laden(suche = '') {
  const request = new Request(`https://example.com/assistent${suche}`);
  return (await container.renderToResponse(Assistent, { request })).text();
}

async function fragen(frage: string, kopf: Record<string, string> = {}) {
  const body = new URLSearchParams({ frage }).toString();
  const request = new Request('https://example.com/assistent', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'content-length': String(body.length),
      ...kopf,
    },
    body,
  });
  const antwort = await container.renderToResponse(Assistent, { request });
  expect(antwort.headers.get('cache-control')).toBe('private, no-store');
  return { status: antwort.status, html: await antwort.text() };
}

describe('Assistent ohne Schlüssel', () => {
  beforeEach(() => {
    umgebung.schluessel = undefined;
  });

  it('verspricht keine Antworten und kennzeichnet das Beispiel', async () => {
    const html = await laden();
    expect(html).toContain('Gebaut, noch nicht freigeschaltet');
    expect(html).toContain('Beispiel, von Hand geschrieben');
    expect(html).not.toContain('<textarea');
  });

  it('lehnt Fragen mit 503 ab', async () => {
    expect((await fragen('Welche Holzarten?')).status).toBe(503);
    expect(askAssistant).not.toHaveBeenCalled();
  });
});

describe('Assistent mit Schlüssel', () => {
  it('zeigt Frage und Antwort', async () => {
    const { status, html } = await fragen('Welche Holzarten?');
    expect(status).toBe(200);
    expect(html).toContain('Welche Holzarten?');
    expect(html).toContain('Antwort der Attrappe');
  });

  it('füllt nur die eigenen Beispielfragen vor, nie fremden Text aus der Adresse', async () => {
    expect(await laden('?beispiel=2')).toContain('>Welche Holzarten verwendet ihr?</textarea>');
    for (const suche of ['?beispiel=99', '?beispiel=fremd', '?frage=fremd']) {
      const html = await laden(suche);
      expect(html).toContain('></textarea>');
      expect(html).not.toContain('>fremd');
    }
  });

  it('411 ohne Größenangabe, 413 bei zu viel Text', async () => {
    expect((await fragen('Welche Holzarten?', { 'content-length': '' })).status).toBe(411);
    const zuGross = await fragen('Welche Holzarten?', { 'content-length': '40000' });
    expect(zuGross.status).toBe(413);
    expect(zuGross.html).toContain('wurde nicht eingelesen');
    expect(askAssistant).not.toHaveBeenCalled();
  });

  it('zählt nur gültige Fragen, 429 ab der elften mit erhaltenem Text', async () => {
    for (let i = 0; i < 12; i++) expect((await fragen('?')).status).toBe(400);
    for (let i = 0; i < 10; i++) expect((await fragen('Welche Holzarten?')).status).toBe(200);
    const { status, html } = await fragen('Meine elfte Frage?');
    expect(status).toBe(429);
    expect(html).toContain('>Meine elfte Frage?</textarea>');
    expect(askAssistant).toHaveBeenCalledTimes(10);
  });
});
