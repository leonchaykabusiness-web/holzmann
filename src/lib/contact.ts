// Prüflogik für das Kontaktformular.
//
// Grundsatz: Alles, was aus dem Browser kommt, ist nicht vertrauenswürdig.
// Die Prüfung im Browser (z. B. `required` im HTML) ist nur Komfort für
// ehrliche Besucher; Angreifer schicken Anfragen direkt an den Server.
// Deshalb wird hier auf dem Server alles noch einmal streng geprüft.

import { z } from 'astro/zod';
import { normalizeNewlines } from './groesse';

// Name des versteckten Lockvogel-Feldes ("Honeypot"). Menschen sehen es nicht,
// viele Spam-Bots füllen aber blind jedes Feld aus.
export const HONEYPOT_FIELD = 'website';

// Steuerzeichen wie Zeilenumbrüche haben in Name oder Telefonnummer nichts zu
// suchen. Wichtig für später: Landen solche Werte in E-Mail-Headern, könnten
// Angreifer damit eigene Header einschleusen ("Header Injection").
// \p{Cf} sind unsichtbare Formatzeichen, z. B. U+202E (dreht die Schreibrichtung
// um) oder Zero-Width-Zeichen. Damit ließe sich der Betreff im Postfach des
// Inhabers optisch fälschen. U+2028/U+2029 sind Unicode-Zeilenumbrüche, die
// nicht zu \p{Cc} gehören, manche Programme aber trotzdem als Umbruch lesen.
const NO_CONTROL_CHARS = /^[^\p{Cc}\p{Cf}\u2028\u2029]*$/u;

export const contactSchema = z.object({
  name: z
    .string({ error: 'Bitte geben Sie Ihren Namen an.' })
    .trim()
    .min(2, { error: 'Bitte geben Sie Ihren Namen an.' })
    .max(100, { error: 'Der Name darf höchstens 100 Zeichen lang sein.' })
    .regex(NO_CONTROL_CHARS, { error: 'Der Name enthält ungültige Zeichen.' }),
  email: z
    .string({ error: 'Bitte geben Sie Ihre E-Mail-Adresse an.' })
    .trim()
    .max(254, { error: 'Die E-Mail-Adresse ist zu lang.' })
    .pipe(z.email({ error: 'Bitte geben Sie eine gültige E-Mail-Adresse an.' })),
  phone: z
    .string()
    .trim()
    .max(30, { error: 'Die Telefonnummer ist zu lang.' })
    .regex(/^[0-9+()/\s-]*$/, {
      error: 'Die Telefonnummer darf nur Ziffern, Leerzeichen und + ( ) / - enthalten.',
    })
    .default(''),
  message: z
    .string({ error: 'Bitte beschreiben Sie Ihr Anliegen.' })
    // Vor max(): Ein Zeilenumbruch soll als ein Zeichen zählen, wie im Browser.
    .overwrite(normalizeNewlines)
    .trim()
    .min(10, { error: 'Bitte beschreiben Sie Ihr Anliegen in mindestens 10 Zeichen.' })
    .max(2000, { error: 'Die Nachricht darf höchstens 2000 Zeichen lang sein.' }),
  // Einwilligung zur Datenverarbeitung (DSGVO): Ein angehakte Checkbox sendet "on".
  privacy: z.literal('on', {
    error: 'Bitte stimmen Sie der Verarbeitung Ihrer Angaben zu.',
  }),
});

export type ContactData = z.infer<typeof contactSchema>;
export type ContactField = keyof ContactData;
export type ContactErrors = Partial<Record<ContactField, string>>;
export type ContactValues = Partial<Record<ContactField, string>>;

const FIELDS: readonly ContactField[] = ['name', 'email', 'phone', 'message', 'privacy'];

export type ContactResult =
  | { status: 'ok'; data: ContactData }
  | { status: 'spam' }
  | { status: 'invalid'; errors: ContactErrors; values: ContactValues };

/**
 * Liest nur die erwarteten Felder aus dem Formular. Unbekannte Felder werden
 * ignoriert, Datei-Uploads (keine Strings) verworfen.
 */
function readFields(formData: FormData): ContactValues {
  const values: ContactValues = {};
  for (const field of FIELDS) {
    const value = formData.get(field);
    if (typeof value === 'string') {
      values[field] = value;
    }
  }
  return values;
}

export function validateContact(formData: FormData): ContactResult {
  const honeypot = formData.get(HONEYPOT_FIELD);
  if (typeof honeypot !== 'string' || honeypot !== '') {
    return { status: 'spam' };
  }

  const values = readFields(formData);
  const result = contactSchema.safeParse(values);

  if (result.success) {
    return { status: 'ok', data: result.data };
  }

  const errors: ContactErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === 'string' && FIELDS.includes(field as ContactField)) {
      // Pro Feld nur die erste Fehlermeldung anzeigen.
      errors[field as ContactField] ??= issue.message;
    }
  }
  return { status: 'invalid', errors, values };
}

/**
 * Erst prüfen, dann zählen. Sonst wäre nach fünf Tippfehlern zehn Minuten lang
 * Schluss, obwohl noch keine einzige Anfrage verschickt wurde.
 * Das schwächt den Schutz nicht: Eine ungültige Eingabe löst nichts aus, keine
 * Mail und keine Turnstile-Abfrage. Sie kostet so viel wie ein Seitenaufruf.
 * `allow` ist der Rate-Limiter für diesen Besucher (true = erlaubt).
 */
export function checkSubmission(
  formData: FormData,
  allow: () => boolean,
): ContactResult | { status: 'limited'; values: ContactValues } {
  const result = validateContact(formData);

  if (result.status === 'spam') {
    // Bots zählen weiter mit, bekommen aber nie eine andere Antwort als sonst.
    allow();
    return result;
  }
  if (result.status === 'ok' && !allow()) {
    // Eingaben mitgeben, damit der Text in der Antwort (429) erhalten bleibt.
    return { status: 'limited', values: result.data };
  }
  return result;
}

/**
 * Macht aus einer IP-Adresse den Schlüssel für den Rate-Limiter.
 * IPv6: Ein Haushalt bekommt meist ein ganzes /64-Netz (2^64 Adressen) und kann
 * daraus beliebig viele Adressen nehmen. Zählten wir jede einzeln, wäre das
 * Limit wirkungslos. Deshalb zählen wir pro /64-Netz (die ersten 4 Blöcke).
 * IPv4 und alles Unbekannte bleibt unverändert.
 */
export function limiterKey(ip: string): string {
  const adresse = ip.trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0]!;
  if (!adresse.includes(':')) return adresse;

  // IPv4 in IPv6 verpackt ("::ffff:1.2.3.4") ist in Wahrheit eine IPv4-Adresse.
  const ipv4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(adresse);
  if (ipv4) return ipv4[1]!;

  // "::" kürzt beliebig viele Null-Blöcke ab: wieder auf 8 Blöcke auffüllen.
  const [vorne = '', hinten] = adresse.split('::');
  const vorneBloecke = vorne ? vorne.split(':') : [];
  const hintenBloecke = hinten ? hinten.split(':') : [];
  const fehlend = hinten === undefined ? 0 : 8 - vorneBloecke.length - hintenBloecke.length;
  const bloecke = [...vorneBloecke, ...Array<string>(Math.max(fehlend, 0)).fill('0'), ...hintenBloecke];
  if (bloecke.length !== 8) return adresse; // ungültig: lieber unverändert zählen

  return `${bloecke
    .slice(0, 4)
    .map((block) => block.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`;
}

/**
 * Einfache Begrenzung, wie oft eine IP-Adresse das Formular abschicken darf.
 *
 * Bewusste Einschränkung: Die Zählung liegt im Arbeitsspeicher. Auf Vercel
 * können mehrere Server-Instanzen parallel laufen, die jeweils eigen zählen.
 * Das bremst einfache Spam-Wellen, ist aber kein vollständiger Schutz.
 * Für mehr Sicherheit kann später ein gemeinsamer Speicher (z. B. Redis)
 * angeschlossen werden.
 */
export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  now?: () => number;
  /** Höchstzahl gespeicherter Adressen (Schutz vor vollem Arbeitsspeicher). */
  maxKeys?: number;
}) {
  const { limit, windowMs, now = Date.now, maxKeys = 10_000 } = options;
  const hits = new Map<string, number[]>();
  let letztesAufraeumen = now();

  /**
   * Löscht Adressen, deren letzter Zugriff länger als das Zeitfenster her ist.
   * Läuft nur, wenn eine neue Anfrage kommt (es gibt keinen Timer). Deshalb
   * steht in der Datenschutzerklärung: gelöscht "bei einer der nächsten Anfragen".
   */
  function aufraeumen(current: number) {
    letztesAufraeumen = current;
    for (const [k, zeiten] of hits) {
      if (current - zeiten[zeiten.length - 1]! >= windowMs) hits.delete(k);
    }
  }

  return {
    /** Gibt `true` zurück, wenn die Anfrage erlaubt ist, und zählt sie mit. */
    allow(ip: string): boolean {
      const current = now();
      const key = limiterKey(ip);

      // Höchstens einmal pro Minute über alle Einträge laufen: Das hält die
      // Map klein, ohne jede Anfrage auszubremsen.
      if (current - letztesAufraeumen >= 60_000) aufraeumen(current);

      const recent = (hits.get(key) ?? []).filter((time) => current - time < windowMs);

      // Speicher voll und die Adresse ist neu: ablehnen ("fail closed").
      // Früher wurde hier die ganze Map geleert – damit hätte ein Angreifer
      // mit vielen Adressen alle Zähler zurücksetzen können, auch seine eigenen.
      if (!hits.has(key) && hits.size >= maxKeys) {
        // Vielleicht ist inzwischen etwas abgelaufen. Höchstens einmal pro
        // Sekunde nachsehen, sonst kostet jede abgelehnte Anfrage einen Durchlauf.
        if (current - letztesAufraeumen >= 1000) aufraeumen(current);
        if (hits.size >= maxKeys) return false;
      }

      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }

      recent.push(current);
      hits.set(key, recent);
      return true;
    },
  };
}
