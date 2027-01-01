# immpix.com
Statický web bez závislostí za behu. Zdroj je v `src/`, hotový web v `docs/` (z neho číta GitHub Pages).

- texty SK a EN, farby zastávok: `src/content.mjs`
- reliéfy zastávok: `src/shapes.js` (nová zastávka = jedna funkcia `fill(o, n, t, s)`)
- dva vzhľady: ASCII (predvolený) a 3D. Znaky kreslí `src/ascii.js` nad tou istou simuláciou, prepínač hýbe `src/tilt.js`, voľba je v `localStorage` pod `immpix-look`
- vykresľovanie: `src/field.js` · správanie a kamera: `src/main.js` · zvuk: `src/audio.js`
- značka: `design-system/MASTER.md`, `brand/`

Zostavenie: `IMMPIX_KONTAKT=hello@immpix.com node build.mjs` (potrebuje balík `esbuild`).
Skúšobný režim na snímky: `/?hq` vypne automatické znižovanie kvality.
