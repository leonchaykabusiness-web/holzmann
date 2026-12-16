// Größenprüfung für beide Formulare (Kontakt und KI-Assistent).

/**
 * Obergrenze für die Größe einer Anfrage. Die Formulare haben nur Textfelder: 2000
 * Zeichen Nachricht brauchen kodiert höchstens 9 Bytes je Zeichen (18 KB), dazu
 * kommen die kurzen Felder und das Token vom Spam-Schutz (2 KB).
 */
export const MAX_BODY_BYTES = 32 * 1024;

/**
 * Prüft die Größe, BEVOR der Server die Anfrage einliest. Warum: formData()
 * lädt den ganzen Inhalt in den Arbeitsspeicher, ohne Grenze wären das beliebig
 * viele Daten. Gibt den passenden HTTP-Fehlercode zurück oder null, wenn alles
 * in Ordnung ist.
 * 411 "Length Required": Länge fehlt (z. B. "Transfer-Encoding: chunked") oder
 * ist keine Zahl. Browser schicken sie bei Formularen immer mit.
 * 413 "Content Too Large": angekündigte Länge liegt über der Grenze.
 */
export function bodySizeError(contentLength: string | null): 411 | 413 | null {
  if (contentLength === null || !/^\d+$/.test(contentLength)) return 411;
  return Number(contentLength) > MAX_BODY_BYTES ? 413 : null;
}

/**
 * Macht aus jedem Zeilenumbruch genau ein Zeichen (\n). Der Browser zählt einen
 * Umbruch als ein Zeichen (maxlength), schickt ihn aber als zwei: \r\n. Ohne diese
 * Umwandlung würde der Server Texte mit Absätzen ablehnen, die der Browser gerade
 * noch erlaubt hat. Muss deshalb VOR jeder Längenprüfung laufen.
 */
export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}
