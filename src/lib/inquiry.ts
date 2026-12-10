// Zustellung einer geprüften Anfrage.
//
// Aktueller Stand: Es wird noch keine E-Mail verschickt. Der Versand (z. B. über
// Resend mit EU-Rechenzentrum) wird beim Deployment angeschlossen; der API-Key
// kommt dann in eine Umgebungsvariable und niemals in den Code.

import type { ContactData } from './contact';

/** Kürzt "max.mustermann@example.com" zu "m***@example.com" (Datensparsamkeit im Log). */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 1)}***@${domain}`;
}

export async function deliverInquiry(data: ContactData): Promise<void> {
  // Ins Server-Log gehören keine vollständigen personenbezogenen Daten.
  // Wir protokollieren nur, DASS eine Anfrage einging, nicht ihren Inhalt.
  console.info(
    `[kontakt] Neue Anfrage von ${maskEmail(data.email)} ` +
      `(${data.message.length} Zeichen) – E-Mail-Versand noch nicht angeschlossen.`,
  );
}
