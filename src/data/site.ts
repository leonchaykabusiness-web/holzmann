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
  // Rufnummern 030 23125 000 bis 999 hält die Bundesnetzagentur für erfundene
  // Figuren frei. Hier kann also niemand aus Versehen einen echten Anschluss wählen.
  // Telefon und E-Mail stehen überall nur als Text: Ein Link würde eine Verbindung
  // versprechen, die es nicht gibt.
  phone: '030 23125 012',
  openingHours: ['Mo–Fr: 8:00–17:00 Uhr', 'Sa: nach Vereinbarung'],
} as const;

// Wer wirklich hinter der Website steht. Wird im Kontaktformular, im Impressum und in
// der Datenschutzerklärung genannt. Solange `email` leer ist, verlinken diese Seiten auf das
// Impressum seiner eigenen Website. Das Kontaktformular allein genügt nicht: Es braucht eine
// Einwilligung und für den Spam-Schutz JavaScript. Steht hier eine Adresse, erscheint sie
// überall automatisch (Leon entscheidet, ob sie direkt hier stehen soll).
export const betreiber = {
  name: 'Leon Chayka',
  email: '' as string,
  impressum: 'https://leonchayka.de/impressum',
};

export const navigation = [
  { href: '/', label: 'Start' },
  { href: '/leistungen', label: 'Leistungen' },
  { href: '/ueber-uns', label: 'Über uns' },
  { href: '/assistent', label: 'KI-Assistent' },
  { href: '/kontakt', label: 'Kontakt' },
] as const;

// Leistungen: werden auf der Startseite (Kurzfassung) und auf /leistungen
// (mit Details) angezeigt. `id` ist das Sprungziel auf /leistungen.
export const services = [
  {
    id: 'moebel',
    title: 'Möbel nach Maß',
    text: 'Einbauschränke, Bücherregale, Küchen und Tische – entworfen für Ihren Raum und Ihren Alltag.',
    details: ['Einbauschränke und Nischenlösungen', 'Bücherwände und Regale', 'Küchen und Esstische'],
  },
  {
    id: 'innenausbau',
    title: 'Innenausbau',
    text: 'Türen, Treppen, Wandverkleidungen und Fensterbänke für Wohnungen, Praxen und Büros.',
    details: ['Innentüren und Zargen', 'Treppen und Geländer', 'Empfangstresen für Praxen und Büros'],
  },
  {
    id: 'reparatur',
    title: 'Reparatur & Restaurierung',
    text: 'Wir arbeiten Erbstücke und Altbau-Elemente fachgerecht auf, statt sie zu ersetzen.',
    details: ['Altbau-Türen und Kastenfenster', 'Erbstücke und antike Möbel', 'Oberflächen mit Öl und Schellack'],
  },
  {
    id: 'planung',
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

// Beispielentwürfe (fiktiv). Es gibt sie nur als Zeichnung und als am Rechner
// berechnetes Bild; das steht auch so auf der Website. `bild` ist der Dateiname
// in public/bilder, `masse` sind die Maße aus dem 3D-Modell in Millimetern.
export const projects = [
  {
    bild: 'schrank',
    title: 'Einbauschrank unter der Dachschräge',
    place: 'Prenzlauer Berg',
    wood: 'Eiche, geölt',
    masse: '3200 × 600 × 2500',
  },
  {
    bild: 'tisch',
    title: 'Esstisch für zehn Personen',
    place: 'Friedrichshain',
    wood: 'Nussbaum, massiv',
    masse: '3200 × 1000 × 745',
  },
  {
    bild: 'tuer',
    title: 'Flügeltür im Altbaustil',
    place: 'Kreuzberg',
    wood: 'Kiefer, lackiert',
    masse: '1430 × 2515',
  },
] as const;
