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
  { href: '/assistent', label: 'KI-Assistent' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;

// Leistungen: werden auf der Startseite (Kurzfassung) und auf /leistungen
// (mit Details) angezeigt. `icon` verweist auf ein Symbol in Icon.astro.
export const services = [
  {
    icon: 'ruler',
    title: 'Möbel nach Maß',
    text: 'Einbauschränke, Bücherregale, Küchen und Tische – entworfen für Ihren Raum und Ihren Alltag.',
    details: ['Einbauschränke und Nischenlösungen', 'Bücherwände und Regale', 'Küchen und Esstische'],
  },
  {
    icon: 'door',
    title: 'Innenausbau',
    text: 'Türen, Treppen, Wandverkleidungen und Fensterbänke für Wohnungen, Praxen und Büros.',
    details: ['Innentüren und Zargen', 'Treppen und Geländer', 'Empfangstresen für Praxen und Büros'],
  },
  {
    icon: 'hammer',
    title: 'Reparatur & Restaurierung',
    text: 'Wir arbeiten Erbstücke und Altbau-Elemente fachgerecht auf, statt sie zu ersetzen.',
    details: ['Altbau-Türen und Kastenfenster', 'Erbstücke und antike Möbel', 'Oberflächen mit Öl und Schellack'],
  },
  {
    icon: 'plan',
    title: 'Beratung & Planung',
    text: 'Wir kommen zum Aufmaß zu Ihnen, beraten zu Holzarten und erstellen ein verbindliches Angebot.',
    details: ['Aufmaß vor Ort', 'Entwurf und Materialberatung', 'Festpreis-Angebot'],
  },
] as const;

// So läuft ein Auftrag ab (Startseite und /leistungen).
export const processSteps = [
  { title: 'Anfrage', text: 'Sie schildern uns Ihre Idee – per Formular, Telefon oder in der Werkstatt.' },
  { title: 'Aufmaß', text: 'Wir kommen zu Ihnen, messen aus und beraten Sie zu Holz und Gestaltung.' },
  { title: 'Angebot', text: 'Sie erhalten einen Entwurf und einen verbindlichen Festpreis.' },
  { title: 'Fertigung & Montage', text: 'Wir bauen in unserer Werkstatt und montieren sauber bei Ihnen vor Ort.' },
] as const;

// Beispielprojekte (fiktiv). `art` wählt die Zeichnung in ProjectArt.astro.
export const projects = [
  {
    art: 'wardrobe',
    title: 'Einbauschrank unter der Dachschräge',
    place: 'Prenzlauer Berg',
    wood: 'Eiche, geölt',
  },
  {
    art: 'table',
    title: 'Esstisch für zehn Personen',
    place: 'Friedrichshain',
    wood: 'Nussbaum, massiv',
  },
  {
    art: 'door',
    title: 'Altbau-Flügeltür restauriert',
    place: 'Kreuzberg',
    wood: 'Kiefer, lackiert',
  },
] as const;
