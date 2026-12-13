import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEmail, deliverInquiry, DeliveryError } from './inquiry';
import type { ContactData } from './contact';

const data: ContactData = {
  name: 'Erika Mustermann',
  email: 'erika@example.com',
  phone: '',
  message: 'Ich hätte gern ein Regal für die Nische im Flur.',
  privacy: 'on',
};

const config = {
  apiKey: 're_test_123',
  to: 'werkstatt@example.com',
  from: 'Tischlerei Holzmann <onboarding@resend.dev>',
};

// Attrappe statt echtem Netzwerk: Es werden nie echte E-Mails verschickt.
function fakeFetch(status: number) {
  return vi.fn(async () => new Response('{}', { status }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('buildEmail', () => {
  it('nutzt unsere Adresse als Absender und die des Besuchers nur als Antwort-an', () => {
    const email = buildEmail(data, config.from, config.to);
    expect(email.from).toBe(config.from);
    expect(email.to).toEqual([config.to]);
    expect(email.reply_to).toBe('erika@example.com');
  });

  it('verschickt reinen Text, kein HTML', () => {
    const email = buildEmail({ ...data, message: '<script>alert(1)</script> Bitte melden' }, config.from, config.to);
    expect(email).not.toHaveProperty('html');
    expect(email.text).toContain('<script>alert(1)</script>');
  });

  it('zeigt einen Strich, wenn keine Telefonnummer angegeben wurde', () => {
    expect(buildEmail(data, config.from, config.to).text).toContain('Telefon: –');
  });
});

describe('deliverInquiry', () => {
  it('schickt die Anfrage mit API-Schlüssel an Resend', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const fetchFn = fakeFetch(200);

    await deliverInquiry(data, config, fetchFn);

    expect(fetchFn).toHaveBeenCalledOnce();
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_test_123');
    expect(JSON.parse(init.body as string).reply_to).toBe('erika@example.com');
  });

  it('verschickt nichts, wenn kein API-Schlüssel gesetzt ist', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const fetchFn = fakeFetch(200);

    await deliverInquiry(data, { ...config, apiKey: undefined }, fetchFn);

    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('meldet einen Fehler, wenn Resend die E-Mail ablehnt', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(deliverInquiry(data, config, fakeFetch(403))).rejects.toBeInstanceOf(DeliveryError);
  });

  it('meldet einen Fehler, wenn Resend nicht erreichbar ist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = vi.fn(async () => {
      throw new TypeError('network down');
    });
    await expect(deliverInquiry(data, config, failing)).rejects.toBeInstanceOf(DeliveryError);
  });

  it('schreibt keine vollständige E-Mail-Adresse und keinen Nachrichtentext ins Log', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await deliverInquiry(data, config, fakeFetch(500)).catch(() => {});

    const output = log.mock.calls.flat().join(' ');
    expect(output).not.toContain('erika@example.com');
    expect(output).not.toContain('Regal');
    expect(output).toContain('e***@example.com');
  });
});
