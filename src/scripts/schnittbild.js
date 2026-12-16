// @ts-check
// Bewegt die Schnittlinie in Schnittbild.astro. Normales JavaScript statt TypeScript, weil die
// Datei unverändert an den Browser geht; geprüft wird sie trotzdem (@ts-check).
// Die Position der Linie steht in der CSS-Variable --schnitt. Das Skript schreibt nur
// diese eine Zahl, alles andere (Zuschnitt, Linie) macht CSS.
for (const bild of document.querySelectorAll('[data-schnittbild]')) {
  if (!(bild instanceof HTMLElement)) continue;
  const regler = bild.querySelector('input');
  if (!regler) continue;
  regler.hidden = false;
  /** @param {number} wert */
  const setzen = (wert) => {
    regler.value = String(wert);
    regler.setAttribute('aria-valuetext', `${Math.round(wert)} Prozent Zeichnung`);
    bild.style.setProperty('--schnitt', `${wert}%`);
  };
  const ruhe = Number(bild.dataset.ruhe);
  setzen(ruhe);

  let angefasst = false;
  regler.addEventListener('input', () => {
    angefasst = true;
    setzen(Number(regler.value));
  });
  regler.addEventListener('pointerdown', () => (angefasst = true));

  // Einmal, wenn das Bild ins Blickfeld kommt: Aus der Zeichnung wird der Schrank.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
  new IntersectionObserver(
    (eintraege, beobachter) => {
      if (!eintraege[0].isIntersecting) return;
      beobachter.disconnect();
      const start = performance.now();
      /** @param {number} jetzt */
      const bildlauf = (jetzt) => {
        if (angefasst) return;
        const t = Math.min((jetzt - start) / 1900, 1);
        const weich = 1 - (1 - t) ** 3;
        setzen(96 - (96 - ruhe) * weich);
        if (t < 1) requestAnimationFrame(bildlauf);
      };
      requestAnimationFrame(bildlauf);
    },
    { threshold: 0.45 },
  ).observe(bild);
}
