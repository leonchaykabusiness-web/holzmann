// Zentrale Firmendaten: Einmal hier pflegen, überall auf der Website nutzen.
// Alle Angaben sind fiktiv (Portfolio-Projekt). Die Domain ".example" ist
// laut Internet-Standard reserviert und gehört garantiert niemandem.

export const site = {
  name: 'Tischlerei Holzmann',
  slogan: 'Möbel und Innenausbau aus Berlin',
  address: {
    street: 'Hobelweg 12',
    city: '10999 Berlin-Kreuzberg',
  },
  email: 'kontakt@holzmann.example',
  phone: '030 000 000 00',
  openingHours: ['Mo–Fr: 8:00–17:00 Uhr', 'Sa: nach Vereinbarung'],
} as const;

export const navigation = [
  { href: '/', label: 'Start' },
  { href: '/leistungen', label: 'Leistungen' },
  { href: '/ueber-uns', label: 'Über uns' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;
