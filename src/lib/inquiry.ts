// Zustellung einer geprüften Anfrage per E-Mail über Resend (https://resend.com).
//
// Sicherheitsentscheidungen:
// - Der API-Schlüssel kommt aus einer Umgebungsvariable (in Vercel gesetzt),
//   niemals aus dem Code oder dem Repository.
// - Die E-Mail ist reiner Text (kein HTML): Eingaben von Besuchern können so
//   keinen HTML-Code in das Postfach des Betriebs einschleusen.
// - Der Absender ist immer unsere eigene Adresse. Die Adresse des Besuchers
//   steht nur in "Antwort an" (reply_to), damit man direkt antworten kann.
//   Sie ist durch die Prüfung in contact.ts garantiert eine gültige Adresse
//   ohne Zeilenumbrüche (Schutz vor Header Injection).
// - Ins Server-Log kommen keine vollständigen personenbezogenen Daten.

import type { ContactData } from './contact';

export interface MailConfig {
  apiKey?: string;
  to?: string;
  from?: string;
}

export interface Email {
  from: string;
  to: string[];
  reply_to: string;
  subject: string;
  text: string;
}

/** Kürzt "max.mustermann@example.com" zu "m***@example.com" (Datensparsamkeit im Log). */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 1)}***@${domain}`;
}

/** Baut die E-Mail an den Betrieb. Reine Funktion, damit sie gut testbar ist. */
export function buildEmail(data: ContactData, from: string, to: string): Email {
  const lines = [
    'Neue Anfrage über das Kontaktformular auf holzmann.leonchayka.de',
    '',
    `Name:    ${data.name}`,
    `E-Mail:  ${data.email}`,
    `Telefon: ${data.phone || '–'}`,
    '',
    'Nachricht:',
    data.message,
    '',
    '---',
    'Antworten Sie direkt auf diese E-Mail, um der Person zu schreiben.',
  ];

  return {
    from,
    to: [to],
    reply_to: data.email,
    subject: `Neue Anfrage von ${data.name}`,
    text: lines.join('\n'),
  };
}

export class DeliveryError extends Error {}

/**
 * Verschickt die Anfrage. Ist kein API-Schlüssel gesetzt (z. B. lokal beim
 * Entwickeln), wird nur ins Log geschrieben.
 *
 * `fetchFn` lässt sich in Tests durch eine Attrappe ersetzen, damit keine
 * echten E-Mails verschickt werden.
 */
export async function deliverInquiry(
  data: ContactData,
  config: MailConfig,
  fetchFn: typeof fetch = fetch,
): Promise<void> {
  const summary = `${maskEmail(data.email)} (${data.message.length} Zeichen)`;

  if (!config.apiKey || !config.to || !config.from) {
    console.info(`[kontakt] Neue Anfrage von ${summary} – E-Mail-Versand nicht konfiguriert.`);
    return;
  }

  let response: Response;
  try {
    response = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(buildEmail(data, config.from, config.to)),
      // Nicht ewig warten, falls Resend nicht antwortet.
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    console.error(`[kontakt] Resend nicht erreichbar – Anfrage von ${summary} nicht zugestellt.`);
    throw new DeliveryError('Resend nicht erreichbar');
  }

  if (!response.ok) {
    // Nur den Statuscode loggen, nicht die Antwort (könnte Daten enthalten).
    console.error(`[kontakt] Resend-Fehler ${response.status} – Anfrage von ${summary} nicht zugestellt.`);
    throw new DeliveryError(`Resend-Fehler ${response.status}`);
  }

  console.info(`[kontakt] Anfrage von ${summary} per E-Mail zugestellt.`);
}
