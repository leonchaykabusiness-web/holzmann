// Spam-Schutz mit Cloudflare Turnstile (https://developers.cloudflare.com/turnstile/).
//
// So funktioniert es:
// 1. Im Browser löst ein kleines Cloudflare-Widget eine (meist unsichtbare)
//    Prüfung, ob ein Mensch vor dem Bildschirm sitzt. Danach legt es ein
//    verstecktes Feld "cf-turnstile-response" mit einem Einmal-Token ins Formular.
// 2. Auf dem Server schicken wir dieses Token an Cloudflare ("siteverify") und
//    fragen: Ist es echt? Erst dann wird die Anfrage weiterverarbeitet.
//
// Wichtig: Das Widget im Browser allein schützt nichts – ein Bot kann es
// einfach weglassen. Entscheidend ist die Prüfung hier auf dem Server.
//
// Sicherheitsentscheidungen:
// - "Fail closed": Ist Cloudflare nicht erreichbar, antwortet seltsam oder zu
//   langsam, gilt die Prüfung als NICHT bestanden. Lieber eine echte Anfrage
//   abweisen (der Besucher kann es erneut versuchen oder anrufen) als Bots
//   durchlassen, sobald Cloudflare hakt.
// - Token und geheimer Schlüssel landen nie im Log.

/** Name des Feldes, das das Widget automatisch ins Formular einfügt. */
export const TURNSTILE_RESPONSE_FIELD = 'cf-turnstile-response';

/** Laut Cloudflare ist ein Token höchstens 2048 Zeichen lang. */
export const MAX_TOKEN_LENGTH = 2048;

/** Unsere echte Domain. Weitere erlaubte Hostnamen siehe allowedHostnames(). */
export const PRODUCTION_HOSTNAME = 'holzmann.leonchayka.de';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Turnstile ist nur aktiv, wenn BEIDE Schlüssel gesetzt sind (in Vercel).
 * Fehlt einer, verhalten sich die Formulare genau wie vorher. So geht die
 * Live-Seite nicht kaputt, bevor die Schlüssel eingetragen sind.
 */
export function isTurnstileEnabled(siteKey?: string, secretKey?: string): boolean {
  return Boolean(siteKey && secretKey);
}

/**
 * Welche Hostnamen Cloudflare uns als "hier wurde die Prüfung gelöst" melden darf.
 * Neben der echten Domain akzeptieren wir den Hostnamen der aktuellen Anfrage
 * (z. B. "localhost" beim Entwickeln oder eine Vercel-Vorschau-Adresse). Das
 * ist sicher, weil Cloudflare den Sitekey ohnehin nur auf den Domains
 * ausliefert, die im Cloudflare-Dashboard eingetragen sind – die Prüfung hier
 * ist eine zusätzliche Absicherung.
 */
export function allowedHostnames(requestHostname: string): string[] {
  return [...new Set([PRODUCTION_HOSTNAME, requestHostname])];
}

export type TurnstileFailure =
  | 'missing-token' // Kein Token im Formular (z. B. JavaScript aus oder Bot)
  | 'invalid-token' // Token hat ein unmögliches Format (z. B. zu lang)
  | 'rejected' // Cloudflare sagt: ungültig, abgelaufen oder schon benutzt
  | 'hostname-mismatch' // Prüfung wurde auf einer fremden Website gelöst
  | 'action-mismatch' // Token gehört zu einem anderen Formular
  | 'unavailable'; // Cloudflare nicht erreichbar oder unverständliche Antwort

export type TurnstileResult = { ok: true } | { ok: false; reason: TurnstileFailure };

export interface VerifyOptions {
  /** Geheimer Schlüssel aus Vercel (TURNSTILE_SECRET_KEY). */
  secret: string;
  /** IP-Adresse des Besuchers (optional, hilft Cloudflare bei der Bewertung). */
  remoteIp?: string;
  /** Muss zum data-action-Attribut des Widgets passen, z. B. "kontakt". */
  expectedAction: string;
  allowedHostnames: readonly string[];
  /** In Tests durch eine Attrappe ersetzbar, damit kein echtes Netzwerk nötig ist. */
  fetch?: typeof fetch;
  timeoutMs?: number;
  /**
   * Schon benutzte Tokens (Token → Ablaufzeit in ms). Cloudflare lehnt doppelt
   * benutzte Tokens zwar ab, aber laut Doku nicht garantiert, wenn mehrere
   * Anfragen fast gleichzeitig kommen. Diese Liste schließt die Lücke – pro
   * Server-Instanz, wie das Rate-Limit.
   */
  usedTokens?: Map<string, number>;
  /** Aktuelle Zeit in ms, in Tests ersetzbar. */
  now?: () => number;
  /** Ergebnisse von Cloudflares Test-Schlüsseln akzeptieren (nur lokal!). */
  allowTestingKeys?: boolean;
}

/** Laut Cloudflare ist ein Token 300 Sekunden gültig. */
export const TOKEN_LIFETIME_MS = 300 * 1000;

/** Gemeinsame Liste benutzter Tokens für die Seiten (ein Modul wird nur einmal geladen). */
export const usedTurnstileTokens = new Map<string, number>();

/** Die Felder der Cloudflare-Antwort, die wir auswerten. */
interface SiteverifyResponse {
  success?: unknown;
  hostname?: unknown;
  action?: unknown;
  'error-codes'?: unknown;
  metadata?: { result_with_testing_key?: unknown };
}

function fail(reason: TurnstileFailure, details = ''): TurnstileResult {
  // Nur den Grund loggen – niemals Token oder Schlüssel.
  console.warn(`[turnstile] Prüfung fehlgeschlagen: ${reason}${details ? ` (${details})` : ''}`);
  return { ok: false, reason };
}

export async function verifyTurnstile(
  token: unknown,
  options: VerifyOptions,
): Promise<TurnstileResult> {
  const { secret, remoteIp, expectedAction, timeoutMs = 5000 } = options;
  const fetchFn = options.fetch ?? globalThis.fetch;

  // Offensichtlich unbrauchbare Tokens gar nicht erst an Cloudflare schicken.
  if (typeof token !== 'string' || token === '') {
    return fail('missing-token');
  }
  if (token.length > MAX_TOKEN_LENGTH) {
    return fail('invalid-token');
  }

  // Jedes Token nur einmal: sofort als benutzt markieren, noch VOR der Frage an
  // Cloudflare. So kommt auch bei parallelen Anfragen nur eine durch.
  if (options.usedTokens) {
    const now = (options.now ?? Date.now)();
    for (const [used, expires] of options.usedTokens) {
      if (expires <= now) options.usedTokens.delete(used); // Abgelaufene aufräumen
    }
    if (options.usedTokens.has(token)) {
      return fail('rejected', 'schon benutzt');
    }
    options.usedTokens.set(token, now + TOKEN_LIFETIME_MS);
  }

  // Formular-Kodierung (wie ein normales HTML-Formular), so wie Cloudflare es dokumentiert.
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set('remoteip', remoteIp);

  let data: SiteverifyResponse;
  try {
    const response = await fetchFn(SITEVERIFY_URL, {
      method: 'POST',
      body,
      // Nicht ewig warten, falls Cloudflare nicht antwortet.
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      return fail('unavailable', `HTTP ${response.status}`);
    }
    data = (await response.json()) as SiteverifyResponse;
  } catch {
    // Netzwerkfehler, Zeitüberschreitung oder kein gültiges JSON.
    return fail('unavailable');
  }

  if (typeof data !== 'object' || data === null) {
    return fail('unavailable');
  }

  if (data.success !== true) {
    // Die Fehlercodes von Cloudflare (z. B. "timeout-or-duplicate") enthalten
    // keine persönlichen Daten und helfen bei der Fehlersuche.
    const codes = Array.isArray(data['error-codes']) ? data['error-codes'].join(',') : '';
    return fail('rejected', codes);
  }

  // Cloudflares Test-Schlüssel lassen JEDES Token durch und melden immer den
  // Hostnamen "example.com" ohne Action. Lokal ist das praktisch. Live wäre
  // es eine offene Tür (z. B. wenn versehentlich der Test-Schlüssel in Vercel
  // landet). Deshalb gilt ein Test-Ergebnis nur, wenn es ausdrücklich erlaubt
  // ist – die Seiten erlauben es nur beim lokalen Entwickeln.
  if (data.metadata?.result_with_testing_key === true) {
    return options.allowTestingKeys ? { ok: true } : fail('rejected', 'Test-Schlüssel');
  }

  if (typeof data.hostname !== 'string' || !options.allowedHostnames.includes(data.hostname)) {
    return fail('hostname-mismatch');
  }
  if (data.action !== expectedAction) {
    return fail('action-mismatch');
  }

  return { ok: true };
}
