import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allowedHostnames, isTurnstileEnabled, MAX_TOKEN_LENGTH, verifyTurnstile } from './turnstile';

const SECRET = 'geheimer-test-schluessel';
const TOKEN = 'token-vom-widget';

// Antwort, wie Cloudflare sie bei Erfolg schickt.
const success = {
  success: true,
  challenge_ts: '2026-12-14T10:00:00.000Z',
  hostname: 'holzmann.leonchayka.de',
  'error-codes': [],
  action: 'kontakt',
};

// Attrappe statt echtem Netzwerk: Es wird nie Cloudflare angefragt.
function fakeFetch(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

function options(fetchFn: typeof fetch) {
  return {
    secret: SECRET,
    remoteIp: '203.0.113.7',
    expectedAction: 'kontakt',
    allowedHostnames: ['holzmann.leonchayka.de', 'localhost'],
    fetch: fetchFn,
  };
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('isTurnstileEnabled', () => {
  it('ist nur an, wenn beide Schlüssel gesetzt sind', () => {
    expect(isTurnstileEnabled('site', 'secret')).toBe(true);
    expect(isTurnstileEnabled('site', undefined)).toBe(false);
    expect(isTurnstileEnabled(undefined, 'secret')).toBe(false);
    expect(isTurnstileEnabled(undefined, undefined)).toBe(false);
  });
});

describe('allowedHostnames', () => {
  it('erlaubt die echte Domain und den Hostnamen der aktuellen Anfrage', () => {
    expect(allowedHostnames('localhost')).toEqual(['holzmann.leonchayka.de', 'localhost']);
    expect(allowedHostnames('holzmann.leonchayka.de')).toEqual(['holzmann.leonchayka.de']);
  });
});

describe('verifyTurnstile', () => {
  it('besteht, wenn Cloudflare das Token bestätigt', async () => {
    const fetchFn = fakeFetch(success);
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: true });
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('schickt Schlüssel, Token und IP formular-kodiert an siteverify', async () => {
    const fetchFn = fakeFetch(success);
    await verifyTurnstile(TOKEN, options(fetchFn));

    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    expect(init.method).toBe('POST');
    expect(init.body).toBeInstanceOf(URLSearchParams);
    const body = init.body as URLSearchParams;
    expect(body.get('secret')).toBe(SECRET);
    expect(body.get('response')).toBe(TOKEN);
    expect(body.get('remoteip')).toBe('203.0.113.7');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('fragt Cloudflare gar nicht erst, wenn das Token fehlt', async () => {
    const fetchFn = fakeFetch(success);
    for (const token of [null, undefined, '']) {
      expect(await verifyTurnstile(token, options(fetchFn))).toEqual({ ok: false, reason: 'missing-token' });
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('fragt Cloudflare gar nicht erst, wenn das Token zu lang ist', async () => {
    const fetchFn = fakeFetch(success);
    const result = await verifyTurnstile('x'.repeat(MAX_TOKEN_LENGTH + 1), options(fetchFn));
    expect(result).toEqual({ ok: false, reason: 'invalid-token' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('lehnt ab, wenn Cloudflare das Token ablehnt, und loggt nur die Fehlercodes', async () => {
    const fetchFn = fakeFetch({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'rejected' });

    const output = warn.mock.calls.flat().join(' ');
    expect(output).toContain('timeout-or-duplicate');
    expect(output).not.toContain(TOKEN);
    expect(output).not.toContain(SECRET);
  });

  it('lehnt ab, wenn die Prüfung auf einer fremden Website gelöst wurde', async () => {
    const fetchFn = fakeFetch({ ...success, hostname: 'boese.example' });
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'hostname-mismatch' });
  });

  it('lehnt ab, wenn das Token zu einem anderen Formular gehört', async () => {
    const fetchFn = fakeFetch({ ...success, action: 'assistent' });
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'action-mismatch' });
  });

  // So antwortet siteverify mit dem Test-Secret 1x0000000000000000000000000000000AA –
  // und zwar für JEDES Token, auch ein ausgedachtes.
  const testingKeyAnswer = {
    success: true,
    hostname: 'example.com',
    'error-codes': [],
    metadata: { result_with_testing_key: true },
  };

  it('akzeptiert Cloudflares Test-Schlüssel nur, wenn ausdrücklich erlaubt (lokal)', async () => {
    const fetchFn = fakeFetch(testingKeyAnswer);
    expect(await verifyTurnstile(TOKEN, { ...options(fetchFn), allowTestingKeys: true })).toEqual({ ok: true });
  });

  it('lehnt Ergebnisse von Test-Schlüsseln live ab (sonst käme jedes Token durch)', async () => {
    const fetchFn = fakeFetch(testingKeyAnswer);
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'rejected' });
  });

  it('lehnt ab, wenn Cloudflare einen Fehlerstatus meldet (fail closed)', async () => {
    const fetchFn = fakeFetch({}, 500);
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('lehnt ab, wenn die Antwort kein gültiges JSON ist (fail closed)', async () => {
    const fetchFn = vi.fn(async () => new Response('<html>Fehler</html>', { status: 200 }));
    expect(await verifyTurnstile(TOKEN, options(fetchFn))).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('lehnt ab, wenn Cloudflare nicht erreichbar ist (fail closed)', async () => {
    const failing = vi.fn(async () => {
      throw new TypeError('network down');
    });
    expect(await verifyTurnstile(TOKEN, options(failing))).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('lehnt ab, wenn Cloudflare zu langsam antwortet (fail closed)', async () => {
    // Attrappe, die erst beim Abbruch durch das Zeitlimit reagiert.
    const hanging = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );
    const result = await verifyTurnstile(TOKEN, { ...options(hanging), timeoutMs: 10 });
    expect(result).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('verifyTurnstile – Zusatzfälle', () => {
  it('lehnt ab, wenn Cloudflare Erfolg meldet, aber keinen Hostnamen nennt', async () => {
    const { hostname: _weg, ...ohneHostname } = success;
    const result = await verifyTurnstile(TOKEN, options(fakeFetch(ohneHostname)));
    expect(result).toEqual({ ok: false, reason: 'hostname-mismatch' });
  });

  it('lehnt ab, wenn die Antwort JSON "null" ist (fail closed)', async () => {
    const result = await verifyTurnstile(TOKEN, options(fakeFetch(null)));
    expect(result).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('lässt jedes Token nur einmal durch, auch bei parallelen Anfragen', async () => {
    const usedTokens = new Map<string, number>();
    const fetchFn = fakeFetch(success);
    const opts = { ...options(fetchFn), usedTokens, now: () => 1_000 };
    const [a, b] = await Promise.all([verifyTurnstile(TOKEN, opts), verifyTurnstile(TOKEN, opts)]);
    expect([a, b]).toContainEqual({ ok: true });
    expect([a, b]).toContainEqual({ ok: false, reason: 'rejected' });
    // Die zweite Anfrage wird abgewiesen, ohne Cloudflare zu fragen.
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('vergisst Tokens nach Ablauf der 300 Sekunden (Liste wächst nicht endlos)', async () => {
    const usedTokens = new Map<string, number>();
    let time = 0;
    const opts = { ...options(fakeFetch(success)), usedTokens, now: () => time };
    await verifyTurnstile('alt', opts);
    time = 301 * 1000;
    await verifyTurnstile('neu', opts);
    expect([...usedTokens.keys()]).toEqual(['neu']);
  });
});
