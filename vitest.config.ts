// Vitest bekommt die Astro-Einstellungen, damit Tests auch .astro-Seiten laden
// können (gebraucht in src/lib/kontakt-seite.test.ts und assistent-seite.test.ts).
/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({ test: { include: ['src/**/*.test.ts'] } });
