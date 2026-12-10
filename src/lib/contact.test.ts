import { describe, expect, it } from 'vitest';
import { HONEYPOT_FIELD, createRateLimiter, validateContact } from './contact';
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

  it('lehnt zu lange Nachrichten ab', () => {
    const result = validateContact(form({ message: 'a'.repeat(2001) }));
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') {
      expect(result.errors.message).toContain('2000');
    }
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
});

describe('maskEmail', () => {
  it('zeigt im Log nur den ersten Buchstaben und die Domain', () => {
    expect(maskEmail('erika@example.com')).toBe('e***@example.com');
  });
});
