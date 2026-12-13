// Der Zähler muss in einem eigenen Modul liegen: Der Code oben in einer
// .astro-Seite läuft bei JEDER Anfrage neu, ein Zähler dort würde also immer
// wieder bei null anfangen. Ein Modul wird dagegen nur einmal geladen.

import { createRateLimiter } from './contact';
import { createDailyBudget } from './assistant';

/** Kontaktformular: höchstens 5 Anfragen pro IP-Adresse in 10 Minuten. */
export const contactLimiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

// KI-Assistent: höchstens 10 Fragen pro IP-Adresse in 10 Minuten …
export const assistantLimiter = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });

// … und höchstens 300 Fragen pro Tag und Server-Instanz (schützt das Budget).
export const assistantDailyBudget = createDailyBudget(300);
