import { describe, expect, it } from 'vitest';
import {
  HONEYPOT_FIELD,
  checkSubmission,
  createRateLimiter,
  limiterKey,
  validateContact,
} from './contact';
import { maskEmail } from './inquiry';

/** Baut ein Formular wie der Browser es schicken würde, mit gültigen Standardwerten. */
function form(overrides: Record<string, string | null> = {}): FormData {
  const fields: Record<string, string | null> = {
    name: 'Erika Mustermann',
    email: 'erika@example.com',
    phone: '030 123 456',
    message: 'Ich hätte gern ein Bücherregal aus Eiche.',
    privacy: 'on',
    [HONEYPOT_FIELD]: '',
    ...overrides,
  };
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value !== null) data.set(key, value);
  }
  return data;
}

describe('validateContact', () => {
  it('akzeptiert eine gültige Anfrage und entfernt Leerzeichen am Rand', () => {
    const result = validateContact(form({ name: '  Erika Mustermann  ' }));
    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.data.name).toBe('Erika Mustermann');
    }
  });

  it('akzeptiert eine Anfrage ohne Telefonnummer', () => {
    expect(validateContact(form({ phone: null })).status).toBe('ok');
    expect(validateContact(form({ phone: '' })).status).toBe('ok');
  });

  it('erkennt Spam, wenn das Honeypot-Feld ausgefüllt ist', () => {
    expect(validateContact(form({ [HONEYPOT_FIELD]: 'https://spam.example' })).status).toBe(
      'spam',
    );
  });

  it('erkennt Spam, wenn das Honeypot-Feld ganz fehlt (direkte Anfrage ohne Formular)', () => {
    expect(validateContact(form({ [HONEYPOT_FIELD]: null })).status).toBe('spam');
  });

  it('lehnt eine Anfrage ohne Einwilligung ab', () => {
    const result = validateContact(form({ privacy: null }));
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.privacy).toBeDefined();
    }
  });

  it('lehnt ungültige E-Mail-Adressen ab', () => {
    for (const email of ['keine-mail', 'a@b', 'erika@example.com\nBcc: opfer@example.com']) {
      const result = validateContact(form({ email }));
      expect(result.status, email).toBe('invalid');
    }
  });

  it('lehnt Zeilenumbrüche im Namen ab (Schutz vor Header Injection)', () => {
    const result = validateContact(form({ name: 'Erika\r\nBcc: opfer@example.com' }));
    expect(result.status).toBe('invalid');
  });

  it('lehnt unsichtbare Formatzeichen und Unicode-Zeilenumbrüche im Namen ab', () => {
    // U+202E dreht die Schreibrichtung, U+200B ist ein Leerzeichen ohne Breite,
    // U+2028/U+2029 sind Unicode-Zeilen- und Absatztrenner.
    for (const zeichen of ['\u202E', '\u200B', '\u2028', '\u2029', '\uFEFF']) {
      const result = validateContact(form({ name: `Erika${zeichen}Mustermann` }));
      expect(result.status, JSON.stringify(zeichen)).toBe('invalid');
    }
    // Umlaute und Akzente bleiben erlaubt.
    expect(validateContact(form({ name: 'Jürgen Müller-Lüdenscheidt' })).status).toBe('ok');
    expect(validateContact(form({ name: 'Zoë Señora' })).status).toBe('ok');
  });

  it('lehnt zu lange Nachrichten ab', () => {
    const result = validateContact(form({ message: 'a'.repeat(2001) }));
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.message).toContain('2000');
    }
  });

  it('zählt Zeilenumbrüche wie der Browser als ein Zeichen', () => {
    // 2000 Zeichen mit 10 Umbrüchen: Der Browser erlaubt das, schickt aber \r\n,
    // also kommen 2010 Zeichen auf dem Server an.
    const message = `${'a'.repeat(199)}\r\n`.repeat(9) + 'a'.repeat(198) + '\r\n' + 'b';
    expect(message.length).toBe(2000 + 10);
    const result = validateContact(form({ message }));
    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.data.message).not.toContain('\r');
      expect(result.data.message.length).toBe(2000);
    }
    // Ein Zeichen mehr ist auch mit Umbrüchen zu viel.
    expect(validateContact(form({ message: `${message}b` })).status).toBe('invalid');
  });

  it('gibt die eingegebenen Werte zurück, damit niemand alles neu tippen muss', () => {
    const result = validateContact(form({ email: 'falsch' }));
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.values.name).toBe('Erika Mustermann');
      expect(result.errors.name).toBeUndefined();
    }
  });

  it('ignoriert unbekannte Felder und Datei-Uploads', () => {
    const data = form();
    data.set('isAdmin', 'true');
    data.set('message', new Blob(['x'.repeat(50)]));
    const result = validateContact(data);
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.values).not.toHaveProperty('isAdmin');
      expect(result.errors.message).toBeDefined();
    }
  });

  it('lässt HTML als normalen Text durch (Astro maskiert es beim Anzeigen)', () => {
    const result = validateContact(form({ message: '<script>alert(1)</script> Regal bitte' }));
    expect(result.status).toBe('ok');
  });
});

describe('checkSubmission', () => {
  const limiterFor = (limit: number) => {
    const limiter = createRateLimiter({ limit, windowMs: 1000, now: () => 0 });
    return () => limiter.allow('1.2.3.4');
  };

  it('zählt ungültige Eingaben nicht: Tippfehler sperren niemanden aus', () => {
    const allow = limiterFor(1);
    for (let i = 0; i < 10; i++) {
      expect(checkSubmission(form({ email: 'falsch' }), allow).status).toBe('invalid');
    }
    expect(checkSubmission(form(), allow).status).toBe('ok');
  });

  it('bremst gültige Anfragen über dem Limit und behält dabei die Eingaben', () => {
    const allow = limiterFor(2);
    expect(checkSubmission(form(), allow).status).toBe('ok');
    expect(checkSubmission(form(), allow).status).toBe('ok');
    const result = checkSubmission(form(), allow);
    expect(result.status).toBe('limited');
    if (result.status === 'limited') {
      expect(result.values.message).toBe('Ich hätte gern ein Bücherregal aus Eiche.');
      expect(result.values.privacy).toBe('on');
    }
  });

  it('zählt Spam mit, verrät dem Bot aber nicht, dass er gebremst wird', () => {
    const allow = limiterFor(2);
    for (let i = 0; i < 4; i++) {
      expect(checkSubmission(form({ [HONEYPOT_FIELD]: 'x' }), allow).status).toBe('spam');
    }
    expect(checkSubmission(form(), allow).status).toBe('limited');
  });
});

describe('createRateLimiter', () => {
  it('erlaubt Anfragen bis zum Limit und blockiert danach', () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
    expect(limiter.allow('1.2.3.4')).toBe(true);
    expect(limiter.allow('1.2.3.4')).toBe(true);
    expect(limiter.allow('1.2.3.4')).toBe(false);
    // Andere IP-Adressen sind nicht betroffen.
    expect(limiter.allow('5.6.7.8')).toBe(true);
    // Nach Ablauf des Zeitfensters ist wieder Platz.
    time = 1001;
    expect(limiter.allow('1.2.3.4')).toBe(true);
  });

  it('zählt IPv6-Adressen aus demselben /64-Netz gemeinsam', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => 0 });
    expect(limiter.allow('2001:db8:1:2::1')).toBe(true);
    expect(limiter.allow('2001:db8:1:2::2')).toBe(true);
    expect(limiter.allow('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(false);
    // Anderes /64-Netz: eigener Zähler.
    expect(limiter.allow('2001:db8:1:3::1')).toBe(true);
  });

  it('lehnt neue Adressen ab, wenn der Speicher voll ist, statt alle Zähler zu löschen', () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 3, now: () => time });
    expect(limiter.allow('10.0.0.1')).toBe(true);
    expect(limiter.allow('10.0.0.2')).toBe(true);
    expect(limiter.allow('10.0.0.3')).toBe(true);
    // Voll: neue Adresse wird abgelehnt ("fail closed") …
    expect(limiter.allow('10.0.0.4')).toBe(false);
    // … und die bekannte bleibt gesperrt (früher hätte clear() sie freigegeben).
    expect(limiter.allow('10.0.0.1')).toBe(false);
    // Nach Ablauf des Fensters räumt der Limiter auf, dann ist wieder Platz.
    time = 1500;
    expect(limiter.allow('10.0.0.4')).toBe(true);
  });

  it('löscht abgelaufene Adressen von selbst (höchstens einmal pro Minute)', () => {
    let time = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2, now: () => time });
    expect(limiter.allow('10.0.0.1')).toBe(true);
    expect(limiter.allow('10.0.0.2')).toBe(true);
    // Eine Minute später: Der normale Aufräumlauf entfernt beide alten Einträge,
    // obwohl diese Adressen nie wiederkommen.
    time = 60_000;
    expect(limiter.allow('10.0.0.3')).toBe(true);
    expect(limiter.allow('10.0.0.4')).toBe(true);
  });
});

describe('limiterKey', () => {
  it('lässt IPv4 unverändert', () => {
    expect(limiterKey('1.2.3.4')).toBe('1.2.3.4');
  });

  it('kürzt IPv6 auf das /64-Netz, auch mit "::"-Kurzschreibweise', () => {
    expect(limiterKey('2001:0db8:0001:0002:0000:0000:0000:0001')).toBe('2001:db8:1:2::/64');
    expect(limiterKey('2001:db8:1:2::abcd')).toBe('2001:db8:1:2::/64');
    expect(limiterKey('2001:DB8::1')).toBe('2001:db8:0:0::/64');
    expect(limiterKey('[2001:db8:1:2::1]')).toBe('2001:db8:1:2::/64');
  });

  it('erkennt IPv4 in IPv6-Verpackung', () => {
    expect(limiterKey('::ffff:1.2.3.4')).toBe('1.2.3.4');
  });
});

describe('maskEmail', () => {
  it('zeigt im Log nur den ersten Buchstaben und die Domain', () => {
    expect(maskEmail('erika@example.com')).toBe('e***@example.com');
  });
});
