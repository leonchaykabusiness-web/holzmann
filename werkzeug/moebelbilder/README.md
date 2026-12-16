# Möbelbilder berechnen

Gehört nicht zur Website, sondern hat ihre Bilder erzeugt. `rt.c` ist der Path-Tracer,
`szenen.h` beschreibt die Möbel in Metern (Schrank, Tisch, Tür, Holzverbindung).

1. Furnier-Scans von Wikimedia Commons laden (Links in `src/data/bilder.ts`) und als rohe
   RGB-Dateien mit 4096 × 4096 Pixeln ablegen: `t1.raw` Eiche 03, `t2.raw` Eiche 04,
   `t3.raw` Nussbaum 02. Für `t0.raw` und `t4.raw` genügt eine beliebige Datei gleicher
   Größe, sie werden geladen, aber nicht benutzt.
2. Übersetzen: `clang -O3 -ffast-math -o rt rt.c`
3. Rechnen: `./rt schrank 2000 1380 144 schrank.raw4` (Szene, Breite, Höhe, Strahlen pro
   Pixel, Ausgabe; der Schrank auf der Website hat 225 Strahlen). Mit `-1 1` am Ende entsteht die Strichzeichnung. `zinken0` ist die
   geschlossene Verbindung, `zinken0.07` die um 70 mm geöffnete. Eine Zahl von 0 bis 8
   nach der Ausgabedatei liefert dort eine einzelne Ebene.

Die Ausgabe ist eine Textzeile mit Breite und Höhe, danach rohe RGBA-Pixel. Sie wurde mit
`sharp` in WebP umgewandelt.
