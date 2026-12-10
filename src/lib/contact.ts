// Prüflogik für das Kontaktformular.
//
// Grundsatz: Alles, was aus dem Browser kommt, ist nicht vertrauenswürdig.
// Die Prüfung im Browser (z. B. `required` im HTML) ist nur Komfort für
// ehrliche Besucher; Angreifer schicken Anfragen direkt an den Server.
// Deshalb wird hier auf dem Server alles noch einmal streng geprüft.

import { z } from 'astro/zod';

// Name des versteckten Lockvogel-Feldes ("Honeypot"). Menschen sehen es nicht,
// viele Spam-Bots füllen aber blind jedes Feld aus.
export const HONEYPOT_FIELD = 'website';

// Steuerzeichen wie Zeilenumbrüche haben in Name oder Telefonnummer nichts zu
// suchen. Wichtig für später: Landen solche Werte in E-Mail-Headern, könnten
// Angreifer damit eigene Header einschleusen ("Header Injection").
const NO_CONTROL_CHARS = /^[^\p{Cc}]*$/u;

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
}) {
  const { limit, windowMs, now = Date.now } = options;
  const hits = new Map<string, number[]>();

  return {
    /** Gibt `true` zurück, wenn die Anfrage erlaubt ist, und zählt sie mit. */
    allow(key: string): boolean {
      const current = now();
      const recent = (hits.get(key) ?? []).filter((time) => current - time < windowMs);

      // Aufräumen, damit die Map nicht unbegrenzt wächst.
      if (hits.size > 10_000) {
        hits.clear();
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
