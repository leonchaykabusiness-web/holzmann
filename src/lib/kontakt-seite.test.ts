// Prüft die Kontaktseite als Ganzes: Statuscode, Cache-Control und ob die
// Eingaben erhalten bleiben. contact.test.ts prüft nur die Regeln für sich; hier
// fällt auf, wenn jemand sie in kontakt.astro falsch verdrahtet.
//
// Es läuft kein Server: Astros "Container" führt die Seite direkt im Test aus.
// Der Mailversand ist durch eine Attrappe ersetzt, es geht nie eine Mail raus.
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { FetchState } from 'astro/fetch';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Kontakt from '../pages/kontakt.astro';
import { HONEYPOT_FIELD } from './contact';
import { deliverInquiry } from './inquiry';

vi.mock('./inquiry', () => ({ deliverInquiry: vi.fn() }));
// Feste Werte: Der Test soll überall gleich laufen, egal was in einer .env steht.
vi.mock('astro:env/server', () => ({
  RESEND_API_KEY: undefined,
  CONTACT_TO_EMAIL: undefined,
  CONTACT_FROM_EMAIL: undefined,
  TURNSTILE_SITE_KEY: undefined,
  TURNSTILE_SECRET_KEY: undefined,
}));

// Der Container kennt keine IP-Adresse, die Seite braucht sie zum Zählen.
// Jeder Test bekommt eine eigene, damit die Zähler sich nicht beeinflussen.
let ip = 0;
// (Der Container nutzt intern die Elternklasse von FetchState.)
const basis = Object.getPrototypeOf(FetchState.prototype) as FetchState;
const adresse = vi.spyOn(basis, 'getClientAddress');
beforeEach(() => {
  adresse.mockReturnValue(`203.0.113.${++ip}`);
  vi.mocked(deliverInquiry).mockReset();
});

const gueltig = {
  name: 'Erika Muster',
  email: 'erika@example.com',
  phone: '030 123456',
  message: 'Wir möchten ein Bücherregal für den Flur.',
  privacy: 'on',
  [HONEYPOT_FIELD]: '', // Browser schicken das versteckte Feld leer mit
};

const container = await AstroContainer.create();

async function senden(felder: Record<string, string>, kopf: Record<string, string> = {}) {
  const body = new URLSearchParams(felder).toString();
  const request = new Request('https://example.com/kontakt', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      'content-length': String(body.length),
      ...kopf,
    },
    body,
  });
  const gelesen = vi.spyOn(request, 'formData');
  const antwort = await container.renderToResponse(Kontakt, { request });
  return { antwort, html: await antwort.text(), gelesen };
}

describe('Kontaktseite', () => {
  it('sagt über dem leeren Formular, wer die Nachricht bekommt', async () => {
    const antwort = await container.renderToResponse(Kontakt, {
      request: new Request('https://example.com/kontakt'),
    });
    expect(antwort.status).toBe(200);
    expect(antwort.headers.get('cache-control')).toBeNull();
    expect(await antwort.text()).toContain('Ihre Nachricht geht an Leon Chayka');
  });

  it('400 bei Tippfehlern: Eingaben bleiben stehen, es geht keine Mail raus', async () => {
    const { antwort, html } = await senden({ ...gueltig, email: 'erika@' });
    expect(antwort.status).toBe(400);
    expect(antwort.headers.get('cache-control')).toBe('private, no-store');
    expect(html).toContain('value="Erika Muster"');
    expect(html).toContain(gueltig.message);
    expect(deliverInquiry).not.toHaveBeenCalled();
  });

  it('zehn Tippfehler sperren niemanden aus', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await senden({ ...gueltig, email: 'erika@' })).antwort.status).toBe(400);
    }
    expect((await senden(gueltig)).antwort.status).toBe(303);
  });

  it('411 ohne Größenangabe und 413 bei zu viel Text, beides vor dem Einlesen', async () => {
    const ohne = await senden(gueltig, { 'content-length': '' });
    const zuGross = await senden(gueltig, { 'content-length': '40000' });
    expect(ohne.antwort.status).toBe(411);
    expect(zuGross.antwort.status).toBe(413);
    expect(zuGross.html).toContain('wurde nicht eingelesen');
    for (const { antwort, gelesen } of [ohne, zuGross]) {
      expect(antwort.headers.get('cache-control')).toBe('private, no-store');
      expect(gelesen).not.toHaveBeenCalled();
    }
  });

  it('303 nach gültiger Anfrage, 429 ab der sechsten mit erhaltenem Text', async () => {
    for (let i = 0; i < 5; i++) {
      const { antwort } = await senden(gueltig);
      expect(antwort.status).toBe(303);
      expect(antwort.headers.get('location')).toBe('/kontakt?gesendet=1#formular');
    }
    const { antwort, html } = await senden(gueltig);
    expect(antwort.status).toBe(429);
    expect(antwort.headers.get('cache-control')).toBe('private, no-store');
    expect(html).toContain('value="erika@example.com"');
    expect(html).toContain(gueltig.message);
    expect(deliverInquiry).toHaveBeenCalledTimes(5);
  });

  it('502, wenn der Versand scheitert: Eingaben bleiben stehen', async () => {
    vi.mocked(deliverInquiry).mockRejectedValue(new Error('Attrappe'));
    const { antwort, html } = await senden(gueltig);
    expect(antwort.status).toBe(502);
    expect(antwort.headers.get('cache-control')).toBe('private, no-store');
    expect(html).toContain(gueltig.message);
  });
});
