// Every station is a relief: fill(o, n, t, s) writes target height, colour (albedo) and light (emission) for n*n pins.
// o.h Float32 height in world units · o.a Float32 rgb albedo 0..1 · o.e Float32 rgb emission · s = shared interaction state
export const hex = c => [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 3) * .17;
const memo = {}; // static noise per grid size, so frames stay cheap
const field = (key, n, f) => { const k = key + n; if (!memo[k]) { const m = memo[k] = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m[j * n + i] = f((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1, i, j); } return memo[k]; };
const C = { porc: hex('#f1f0f6'), blue: hex('#3b50e6'), sun: hex('#ffd24a'), ink: hex('#1b1b4a') };
const set = (a, p, c, k = 1) => { a[p] = c[0] * k; a[p + 1] = c[1] * k; a[p + 2] = c[2] * k; };
const mixc = (a, p, c, d, k) => { a[p] = mix(c[0], d[0], k); a[p + 1] = mix(c[1], d[1], k); a[p + 2] = mix(c[2], d[2], k); };
const each = (n, f) => { for (let j = 0, q = 0; j < n; j++) { const y = (j + .5) / n * 2 - 1; for (let i = 0; i < n; i++, q++) f((i + .5) / n * 2 - 1, y, q, q * 3, i, j); } };

// the word IMMPIX or the visitor's drawing as a mask
export function textMask(n, text = 'IMMPIX') {
  const c = document.createElement('canvas'); c.width = c.height = n * 4; const g = c.getContext('2d', { willReadFrequently: true });
  let px = n * 1.2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  const f = () => g.font = `800 ${px}px Anybody, sans-serif`; f(); px *= n * 3.5 / g.measureText(text).width; f(); g.fillText(text, n * 2, n * 2.05);
  const d = g.getImageData(0, 0, n * 4, n * 4).data, m = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += d[((j * 4 + v) * n * 4 + i * 4 + u) * 4 + 3]; m[j * n + i] = s / 4080; }
  return m;
}

/* 0 — a blank pixel; wherever the light goes, a world comes up */
function one(o, n, t, s) {
  const terr = field('w', n, wild), [lx, ly] = s.light;
  each(n, (x, y, q, p) => {
    const d = Math.hypot(x, y), w = Math.sin(d * 8 - t * 1.1) * .5 + .5, r = Math.hypot(x - lx, y - ly) + (hash(q, 6) - .5) * .035, k = ss(.78, .5, r) * s.reveal;
    set(o.a, p, C.porc); set(o.e, p, C.sun, Math.exp(-((r - .79) ** 2) * 900) * .55 * s.reveal); let h = .1 + .14 * w;
    if (k > 0) { h = mix(h, nature(o, p, terr[q], x, y, t, Math.min(1, k * 5)), k); }
    o.h[q] = h;
  });
}

/* 1 — two worlds and a border you can move */
const wild = (x, y) => fbm(x * 2.1 + 4, y * 2.1 + 1);
const c1 = { city: hex('#cfd3e2'), dune: hex('#f0b987'), leaf: hex('#3f9f86'), deep: hex('#1f6f8f'), peak: hex('#fff4e4') };
const tmp = [0, 0, 0];
function nature(o, p, e, x, y, t, k) { // terrain colour + height, blended over what is there by k
  const hill = ss(.3, .82, e); if (e < .4) set(tmp, 0, c1.deep); else if (hill < .28) set(tmp, 0, c1.dune); else if (hill < .72) mixc(tmp, 0, c1.leaf, c1.dune, ss(.6, .8, hill) * .3); else set(tmp, 0, c1.peak);
  for (let c = 0; c < 3; c++) o.a[p + c] = mix(o.a[p + c], tmp[c], k); return .3 + (e < .4 ? Math.sin(x * 9 + y * 6 + t * 1.4) * .035 : hill * hill * 3.3);
}
function worlds(o, n, t, s) {
  const terr = field('w', n, wild), city = field('c', n, (x, y, i, j) => { const b = Math.max(6, Math.round(n / 13)), u = i % b, v = j % b; if (u < 1 || v < 1) return 0; const r = hash(Math.floor(i / b), Math.floor(j / b) + 9); return .25 + r * r * 2.1; });
  const edge = s.border;
  each(n, (x, y, q, p) => {
    const b = edge + Math.sin(y * 3 + t * .6) * .07, k = ss(-.03, .03, x - b), line = Math.exp(-((x - b) ** 2) * 900);
    const hh = nature(o, p, terr[q], x, y, t, 1); o.h[q] = mix(city[q], hh, k) + line * .5;
    if (k < .5) set(o.a, p, c1.city, city[q] ? 1 : .55);
    const win = k < .5 && city[q] > .9 && hash(q, 3) > .93 ? .5 : 0;
    set(o.e, p, C.sun, line * 2.2 + win);
  });
}

/* 2 — an eye that watches back */
const c2 = { skin: hex('#e9b7a4'), lid: hex('#c97f79'), white: hex('#fbf3ee'), i1: hex('#1a5f8a'), i2: hex('#5fd0c0'), pup: hex('#0a0614') };
function eye(o, n, t, s) {
  const open = s.blink, gx = s.gaze[0] * .24, gy = s.gaze[1] * .15;
  each(n, (x, y, q, p) => {
    const ax = Math.abs(x) / .9, lens = ax < 1 ? Math.pow(1 - ax * ax, .85) : 0, up = -.52 * lens * open - .02, lo = .4 * lens * open - .02;
    const yy = y + x * .05, inside = ax < 1 && yy > up && yy < lo, r = Math.hypot(x, y);
    if (inside) {
      const dx = x - gx, dy = y - gy, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx), R = .335, P = .135 + Math.sin(t * .8) * .012;
      const edge = Math.min(yy - up, lo - yy); let h = 1.15 + .5 * Math.sqrt(Math.max(0, 1 - r * r)) - ss(.1, 0, edge) * .35;
      if (d < P) { h -= .5; set(o.a, p, c2.pup); set(o.e, p, C.porc, 0); }
      else if (d < R) { const f = (d - P) / (R - P), rib = .5 + .5 * Math.sin(an * 23 + Math.sin(an * 7) * 2 + f * 3); h += .12 * rib - .1; mixc(o.a, p, c2.i2, c2.i1, clamp(f * .9 + rib * .35 - .15)); set(o.e, p, c2.i2, (1 - f) * .32 * rib); if (f > .88) set(o.a, p, c2.i1, .35); }
      else { set(o.a, p, c2.white, .75 + .25 * ss(0, .12, edge)); set(o.e, p, c2.white, 0); }
      const g = Math.hypot(dx + .11, dy + .12); if (g < .05) { set(o.a, p, c2.white); set(o.e, p, c2.white, 1.6); h += .12; }
      o.h[q] = h;
    } else {
      const du = yy < 0 ? up - yy : yy - lo, dist = ax < 1 ? Math.max(0, du) : Math.hypot((Math.abs(x) - .9), yy) , rim = Math.exp(-dist * 9);
      const crease = Math.exp(-((yy - up * 1.28 + .1) ** 2) * 260) * (ax < 1 ? 1 : 0) * .35, brow = Math.exp(-((y + .8 - x * x * .22) ** 2) * 110) * ss(1, .75, Math.abs(x));
      o.h[q] = .55 + rim * 1.15 + .3 * Math.exp(-r * r) - crease + brow * .55 * (.8 + .4 * hash(q, 1));
      mixc(o.a, p, c2.skin, c2.lid, clamp(rim * .75 + crease)); if (brow > .35) mixc(o.a, p, c2.skin, c2.pup, .8);
      if (dist < .035 && ax < 1 && yy < 0) set(o.a, p, c2.pup, 1);
      set(o.e, p, C.sun, 0);
    }
  });
}

/* 3 — a workshop of agents; tasks travel as light */
const c3 = { floor: hex('#d9e6df'), box: hex('#ffffff'), hub: hex('#2436c9'), on: hex('#ff8a5c'), way: hex('#a9c4b8') };
export const AG = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const sx = Math.abs(Math.cos(a)) > .5 ? Math.sign(Math.cos(a)) * .7 : Math.sign(Math.cos(a)) * .27, sy = Math.abs(Math.sin(a)) > .5 ? Math.sign(Math.sin(a)) * .7 : Math.sign(Math.sin(a)) * .27; return [sx, sy]; });
function agents(o, n, t, s) {
  const c = 1 / n;
  each(n, (x, y, q, p) => { o.h[q] = .3; set(o.a, p, c3.floor); set(o.e, p, C.sun, 0); });
  const rect = (cx, cy, r, f) => { const a = v => clamp(Math.floor((v + 1) / 2 * n), 0, n); for (let j = a(cy - r); j < a(cy + r); j++) for (let i = a(cx - r); i < a(cx + r); i++) f(j * n + i, Math.max(Math.abs((i + .5) * 2 * c - 1 - cx), Math.abs((j + .5) * 2 * c - 1 - cy)) / r, i, j); };
  // channels: hub -> elbow -> agent
  AG.forEach(([ax, ay]) => { const pts = path(ax, ay); for (let k = 0; k <= 60; k++) { const [x, y] = along(pts, k / 60); rect(x, y, 2.6 * c, q => { o.h[q] = .12; set(o.a, q * 3, c3.way); }); } });
  s.packets.forEach(P => { const [x, y] = P.pos; rect(x, y, 3.2 * c, (q, d) => { o.h[q] = .75; set(o.e, q * 3, C.sun, 2.4); set(o.a, q * 3, C.sun); }); });
  AG.forEach(([ax, ay], i) => { const w = s.work[i]; rect(ax, ay, .155, (q, d, u, v) => { const step = d > .82 ? 0 : d > .5 ? 1 : 2; const beat = w * (.5 + .5 * Math.sin(t * 9 + i + (u + v) * .5)); o.h[q] = .75 + step * (.32 + w * .28) + (step === 2 ? beat * .4 : 0); if (step === 1) mixc(o.a, q * 3, c3.hub, c3.on, w); else mixc(o.a, q * 3, c3.box, c3.on, step === 2 ? .12 + w * .88 : 0); set(o.e, q * 3, c3.on, step === 2 ? w * .8 : 0); }); });
  rect(0, 0, .19, (q, d) => { const ring = d > .8 ? 0 : d > .55 ? 1 : 2; o.h[q] = 1 + ring * .55 + (ring === 2 ? Math.sin(t * 2) * .08 : 0); set(o.a, q * 3, ring === 1 ? c3.box : c3.hub); set(o.e, q * 3, C.sun, ring === 2 ? .15 + s.hub * 1.4 : 0); if (ring === 2) mixc(o.a, q * 3, c3.hub, C.sun, .85); });
}
export const path = (ax, ay) => Math.abs(ax) > Math.abs(ay) ? [[0, 0], [ax * .5, 0], [ax * .5, ay], [ax, ay]] : [[0, 0], [0, ay * .5], [ax, ay * .5], [ax, ay]];
export const along = (pts, k) => { const L = []; let sum = 0; for (let i = 1; i < pts.length; i++) { const d = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); L.push(d); sum += d; } let r = k * sum; for (let i = 0; i < L.length; i++) { if (r <= L[i] || i === L.length - 1) { const u = L[i] ? r / L[i] : 0; return [mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u)]; } r -= L[i]; } };

/* 4 — an object printed layer by layer, then lit from within */
const c4 = { bed: hex('#2c4a50'), shell: hex('#f6ead8'), warm: hex('#ff9c45'), line: hex('#48707a') };
export const lampRadius = (a, L) => { const { m, d, tw } = L; return .56 * (1 + d * Math.cos(m * a)) ; };
function lamp(o, n, t, s) {
  const L = s.lamp, top = 3.7, pr = s.print; // 0..1
  each(n, (x, y, q, p, i, j) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x), R = lampRadius(a + r * L.tw, L), u = r / R;
    const g = i % Math.round(n / 16) === 0 || j % Math.round(n / 16) === 0;
    if (u < 1) {
      const full = top * Math.pow(1 - Math.pow(u, L.k), .62), lay = .16, H = Math.min(full, pr * top), hh = Math.floor(H / lay) * lay;
      const rib = Math.pow(.5 + .5 * Math.cos(L.m * (a + r * L.tw)), .6); o.h[q] = .35 + Math.max(0, hh);
      set(o.a, p, c4.shell); const lit = s.lit * (.55 + .45 * rib) * (.5 + .7 * (1 - u * .6)); set(o.e, p, c4.warm, lit * lit * 1.15);
      if (pr < 1 && full >= pr * top && full < pr * top + .5) set(o.e, p, C.sun, .8);
    } else { o.h[q] = .3; set(o.a, p, g ? c4.line : c4.bed); set(o.e, p, c4.warm, 0); }
  });
}

/* 5 — land read from above; the flight colours the map */
const c5 = [hex('#4c8f5a'), hex('#a8bf52'), hex('#e3c25a'), hex('#d98a4a'), hex('#f7f0dc')], grey = hex('#dcd6c4'), river = hex('#3f86b8');
function land(o, n, t, s) {
  const T = field('l', n, (x, y) => fbm(x * 1.5 + 11, y * 1.5 + 5)), P = field('p', n, (x, y) => Math.floor((x * .9 + y * .35 + 2) * 2.4) * 7 + Math.floor((y * .9 - x * .35 + 2) * 2.1));
  each(n, (x, y, q, p) => {
    const e = T[q], rv = Math.abs(x * .8 + Math.sin(y * 2.6) * .28 - .1), wet = rv < .06, id = P[q], ang = hash(id, 2) * 3.14, row = Math.sin((x * Math.cos(ang) + y * Math.sin(ang)) * n * .52);
    const base = .35 + ss(.25, .85, e) * 1.9, tree = hash(id, 5) > .8; o.h[q] = wet ? .3 : base * ss(.02, .3, rv) + .3 + (tree ? hash(q, 8) * .5 : row * .07);
    const m = s.map[q]; let c = wet ? river : tree ? c5[0] : c5[1 + Math.floor(hash(id, 1) * 3.99)]; mixc(o.a, p, grey, c, clamp(.22 + m * 1.2));
    const weed = hash(Math.floor(x * 14), Math.floor(y * 14) + 40) > .965 && !wet && !tree; if (weed && m > .5) set(o.a, p, hex5);
    const dr = Math.hypot(x - s.drone[0], y - s.drone[1]), ring = Math.exp(-((dr - .2) ** 2) * 2600); set(o.e, p, C.sun, ring * 1.3 + (weed && m > .5 ? .12 : 0));
  });
}
const hex5 = hex('#e2543f');

/* 6 — six by six playable pads */
const c6 = [hex('#fff3e6'), hex('#2436c9'), hex('#ffd24a'), hex('#7a2a6b')];
function pads(o, n, t, s) {
  each(n, (x, y, q, p) => {
    const u = (x * .94 + 1) * 3, v = (y * .94 + 1) * 3, i = Math.floor(u), j = Math.floor(v), fx = Math.abs(u - i - .5), fy = Math.abs(v - j - .5), d = Math.max(fx, fy);
    if (i < 0 || j < 0 || i > 5 || j > 5 || d > .41) { o.h[q] = .2; set(o.a, p, c6[0], .8); set(o.e, p, C.sun, 0); return; }
    const k = j * 6 + i, hit = s.pads[k], c = c6[(i * 2 + j * 3 + (i * j) % 3) % 4]; o.h[q] = 1.05 + ss(.41, .33, d) * .12 - hit * .75 + Math.sin(t * 1.1 + i * .8 + j * .6) * .1;
    set(o.a, p, c); set(o.e, p, c, hit * 1.5);
  });
}

/* 7 — a fingerprint; what you draw stays */
const c7 = { a: hex('#fbe6de'), b: hex('#c98a93') };
function memory(o, n, t, s) {
  const F = field('f', n, (x, y) => { const X = x / .72, Y = (y + .02) / .94, r = Math.hypot(X, Y), lo = Math.hypot(X * 1.05, (Y - .12) * .9 + Math.abs(X) * .16); const m = ss(1, .9, r); return m * (.5 + .5 * Math.sin((lo + (fbm(x * 2, y * 2) - .5) * .28) * 46)) + (m > 0 ? 1 : 0); });
  each(n, (x, y, q, p) => {
    const f = F[q], on = f > 1, rd = on ? f - 1 : 0, r = Math.hypot(x, y), d = s.draw[q], pulse = .5 + .5 * Math.sin(r * 6 - t * 1.6);
    o.h[q] = (on ? .55 + rd * .42 + .55 * (1 - r) : .4) + d * .85; mixc(o.a, p, c7.a, c7.b, on ? (1 - rd) * .55 : 0); if (d > .02) mixc(o.a, p, c7.a, C.sun, clamp(d * 1.4));
    set(o.e, p, C.sun, d * (1.1 + pulse * .4));
  });
}

/* 8 — home: one pixel again, now with your trace */
function home(o, n, t, s) {
  const mine = s.drawn;
  each(n, (x, y, q, p) => { const d = Math.hypot(x, y), m = mine ? s.draw[q] : s.word[q]; o.h[q] = .1 * (Math.sin(d * 7 - t * 1.1) * .5 + .5) + m * .6; set(o.a, p, C.porc); if (mine && m > .02) mixc(o.a, p, C.porc, C.sun, clamp(m * 1.4)); set(o.e, p, C.sun, m * (mine ? 1.2 : .9)); });
}
export const SHAPES = [one, worlds, eye, agents, lamp, land, pads, memory, home];
