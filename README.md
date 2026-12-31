# immpix.com
Statický web bez závislostí za behu. Zdroj je v `src/`, hotový web v `docs/` (z neho číta GitHub Pages).

- texty SK a EN, farby zastávok: `src/content.mjs`
- reliéfy zastávok: `src/shapes.js` (nová zastávka = jedna funkcia `fill(o, n, t, s)`)
- vykresľovanie: `src/field.js` · správanie a kamera: `src/main.js` · zvuk: `src/audio.js`
- značka: `design-system/MASTER.md`, `brand/`

Zostavenie: `IMMPIX_KONTAKT=<e-mail> node build.mjs` (potrebuje balík `esbuild`). Adresa zámerne nie je v zdrojovom kóde.
Skúšobný režim na snímky: `/?hq` vypne automatické znižovanie kvality.
