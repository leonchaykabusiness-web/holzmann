// Der Zähler muss in einem eigenen Modul liegen: Der Code oben in einer
// .astro-Seite läuft bei JEDER Anfrage neu, ein Zähler dort würde also immer
// wieder bei null anfangen. Ein Modul wird dagegen nur einmal geladen.

import { createRateLimiter } from './contact';

/** Kontaktformular: höchstens 5 Anfragen pro IP-Adresse in 10 Minuten. */
export const contactLimiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });
