// Alle Fotos der Website an einer Stelle: Beschreibung (alt-Text), Größen, Urheber und Lizenz.
// Das Impressum liest diese Liste und zeigt daraus den Bildnachweis – so kann kein
// Foto ohne Nachweis auf die Seite kommen.

const ccBy = { name: 'CC BY 2.0', url: 'https://creativecommons.org/licenses/by/2.0/' };

export const fotos = {
  werkraum: {
    alt: 'Helle Werkstatt mit langen Werkbänken, Schablonen hängen vor den Fenstern',
    breiten: [720, 1280],
    verhaeltnis: [1280, 1917],
    urheber: 'Shixart1985',
    lizenz: ccBy,
    quelle:
      'https://commons.wikimedia.org/wiki/File:Woodworking_shop_filled_with_tools,_materials,_and_unfinished_furniture_pieces_during_a_busy_workday.jpg',
  },
  fraese: {
    alt: 'Maschinentisch mit einem Anschlagbrett aus Nadelholz',
    breiten: [720, 1280],
    verhaeltnis: [1280, 1924],
    urheber: 'Shixart1985',
    lizenz: ccBy,
    quelle:
      'https://commons.wikimedia.org/wiki/File:Woodworking_workshop_showcases_detailed_craftsmanship_with_tools_in_use.jpg',
  },
  stapel: {
    alt: 'Gestapelte Kanthölzer, dahinter geschwungene Schablonen an der Wand',
    breiten: [720, 1280],
    verhaeltnis: [1280, 1924],
    urheber: 'Shixart1985',
    lizenz: ccBy,
    quelle:
      'https://commons.wikimedia.org/wiki/File:Stacked_wooden_blocks_in_a_woodworking_shop_closeup.jpg',
  },
  schliff: {
    alt: 'Zwei Hände schleifen ein geschwungenes Werkstück aus hellem Holz',
    breiten: [960, 1800],
    verhaeltnis: [1800, 1202],
    urheber: 'Shixart1985',
    lizenz: ccBy,
    quelle:
      'https://commons.wikimedia.org/wiki/File:Craftsman_shaping_wood_in_a_workshop_during_daylight_hours_with_focus_on_precision_and_detail_in_woodworking.jpg',
  },
  wand: {
    alt: 'Werkzeugwand mit Hobeln, Stechbeitel-Reihen, Sägen und Hämmern',
    breiten: [960, 1800],
    verhaeltnis: [1800, 1200],
    urheber: 'Igor Trepeshchenok (Barnimages)',
    lizenz: { name: 'Gemeinfrei (Public Domain)', url: 'https://creativecommons.org/publicdomain/mark/1.0/' },
    quelle:
      'https://commons.wikimedia.org/wiki/File:Werkstatt_Werkzeuge_work_shop_tools_690038.jpg',
  },
} as const;

export type FotoName = keyof typeof fotos;

// Gescannte Furniere. Sie stecken in den berechneten Bildern (Holzverbindung, Möbel)
// und in den Holzflächen der Website.
export const holzscans = [
  {
    name: 'Eiche, Scan 03',
    quelle: 'https://commons.wikimedia.org/wiki/File:Oak_veneer_03_diff_8k_(JPG).jpg',
  },
  {
    name: 'Eiche, Scan 04',
    quelle: 'https://commons.wikimedia.org/wiki/File:Oak_veneer_04_diff_8k_(JPG).jpg',
  },
  {
    name: 'Nussbaum, Scan 02',
    quelle: 'https://commons.wikimedia.org/wiki/File:Walnut_veneer_02_diff_8k_(JPG).jpg',
  },
] as const;

export const holzscanUrheber =
  'Poly Haven (Rico Cilliers, Charlotte Baglioni, Dimitrios Savva, Jenelle van Heerden, Amal Kumar, Rob Tuytel, Dario Barresi)';
