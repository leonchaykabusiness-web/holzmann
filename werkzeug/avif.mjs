// Erzeugt zu jedem WebP-Bild in public/bilder die passende AVIF-Datei.
// Aufruf: node werkzeug/avif.mjs (nach jedem neuen oder geänderten Bild)
//
// Warum AVIF: Bei gleicher oder besserer Bildqualität sind die Dateien rund ein Drittel
// kleiner, auf dem Handy erscheint das Titelbild dadurch früher. Die WebP-Dateien bleiben
// für ältere Browser, siehe <picture> in Foto.astro, Moebelbild.astro und Holzverbindung.astro.
//
// Kleinere Größen entstehen immer aus der größten Fassung und nicht aus dem kleinen WebP.
// So wird das Bild nur einmal verkleinert und nicht doppelt gestaucht.
import { readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ordner = fileURLToPath(new URL('../public/bilder/', import.meta.url));
const dateien = (await readdir(ordner)).filter((datei) => datei.endsWith('.webp'));
// "werkraum-480.webp" gehört zum Motiv "werkraum"; "tisch-skizze.webp" hat nur eine Größe.
// Die Skizzen bleiben außen vor: Bei so kleinen Strichbildern ist WebP schon kleiner.
const teile = (datei) => datei.match(/^(.+?)(?:-(\d{3,4}))?\.webp$/);

for (const datei of dateien) {
  const [, motiv, breite] = teile(datei);
  if (!breite) continue;
  const groesste = dateien
    .filter((andere) => teile(andere)[1] === motiv)
    .sort((a, b) => Number(teile(b)[2] ?? 0) - Number(teile(a)[2] ?? 0))[0];
  const { width, height } = await sharp(ordner + datei).metadata();
  const ziel = ordner + datei.replace('.webp', '.avif');
  await sharp(ordner + groesste)
    .resize(width, height)
    // 4:4:4 speichert Farben in voller Auflösung, sonst franst der Rotstift auf Papier aus.
    .avif({ quality: 50, effort: 6, chromaSubsampling: '4:4:4' })
    .toFile(ziel);
  const kb = async (pfad) => Math.round((await stat(pfad)).size / 1024);
  console.log(`${datei}: ${await kb(ordner + datei)} KB als WebP, ${await kb(ziel)} KB als AVIF`);
}
