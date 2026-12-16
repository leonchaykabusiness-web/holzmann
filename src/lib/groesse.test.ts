import { describe, expect, it } from 'vitest';
import { MAX_BODY_BYTES, bodySizeError, normalizeNewlines } from './groesse';

describe('bodySizeError', () => {
  it('lehnt Anfragen ohne gültige Längenangabe mit 411 ab', () => {
    for (const header of [null, '', 'abc', '-5', '1e3', '12, 12']) {
      expect(bodySizeError(header), String(header)).toBe(411);
    }
  });

  it('lehnt zu große Anfragen mit 413 ab und lässt normale durch', () => {
    expect(bodySizeError(String(MAX_BODY_BYTES + 1))).toBe(413);
    expect(bodySizeError(String(MAX_BODY_BYTES))).toBeNull();
    expect(bodySizeError('350')).toBeNull();
  });

  it('bietet genug Platz für die längste erlaubte Nachricht', () => {
    // "€" ist das teuerste Zeichen: 3 Bytes, kodiert "%E2%82%AC" = 9 Bytes.
    const body = new URLSearchParams({ name: '€'.repeat(100), message: '€'.repeat(2000) });
    const token = 2048; // Höchstlänge eines Turnstile-Tokens
    expect(bodySizeError(String(body.toString().length + token + 1000))).toBeNull();
  });
});

describe('normalizeNewlines', () => {
  it('macht aus jeder Art Zeilenumbruch genau ein Zeichen', () => {
    expect(normalizeNewlines('a\r\nb\rc\nd\r\n\r\ne')).toBe('a\nb\nc\nd\n\ne');
  });
});
