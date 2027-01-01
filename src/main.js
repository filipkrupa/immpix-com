import { createField, S } from './field.js';
import { textMask, AG, path, along } from './shapes.js';
import { createAudio } from './audio.js';
import { SKY } from './content.mjs';
import { createTilt } from './tilt.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, W = window, tx = JSON.parse($('#tx').textContent);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = x => x * x * (3 - 2 * x), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), sky = SKY.map(s => [rgb(s[0]), rgb(s[1])]);
const calmQ = matchMedia('(prefers-reduced-motion: reduce)'); let calm = calmQ.matches; calmQ.addEventListener?.('change', e => calm = e.matches);
const audio = createAudio(), secs = $$('[data-s]'), dock = $$('.dock a'), LAST = secs.length - 1;

/* ---------- where we are ---------- */
let tops = [], low = [], cuts = [], top = [], relayout = null;
const measure = () => { tops = secs.map(s => [s.offsetTop, s.offsetHeight]); low = secs.map(s => { let b = 0; for (const e of s.firstElementChild.children) if (e.id !== 'pad' && e.offsetHeight) b = Math.max(b, e.offsetTop + e.offsetHeight); return b; }); };
function station() {
  const y = scrollY + innerHeight * .5; let i = tops.findIndex(([a, h]) => y < a + h); if (i < 0) i = LAST; const u = clamp((y - tops[i][0]) / tops[i][1]);
  return clamp(i + (i < LAST ? .5 * ss(.74, 1, u) : 0) - (i ? .5 * (1 - ss(0, .26, u)) : 0), 0, LAST);
}
const goTo = i => { const s = secs[i], y = i === LAST || i === 0 ? s.offsetTop : s.offsetTop + (s.offsetHeight - innerHeight) * .5; scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); };
const setDraw = on => { document.body.classList.toggle('drawing', on); const b = $('#drawb'); b.setAttribute('aria-pressed', on); b.textContent = on ? tx.done : tx.draw; }; $('#drawb').addEventListener('click', () => setDraw(!document.body.classList.contains('drawing')));
let now = -1; const seen = new Set();
function arrive(i) {
  if (i === now) return; now = i; root.dataset.ink = SKY[i][2]; document.body.dataset.at = i; root.style.setProperty('--chip', SKY[i][1]); setDraw(false); seen.add(i);
  dock.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); a.classList.toggle('on', seen.has(k)); });
  $('meta[name=theme-color]').content = SKY[i][0]; audio.station(i); audio.arrive(i);
}
dock.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); goTo(i); history.replaceState(null, '', i ? '#' + secs[i].id : location.pathname); }));
$('.logo').addEventListener('click', e => { e.preventDefault(); goTo(0); });
$$('[data-go]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (b.dataset.sound) sound(true); goTo(+b.dataset.go); const h = $('h2', secs[+b.dataset.go]); h.tabIndex = -1; h.focus({ preventScroll: true }); }));
let aim = 0, aimT = 0;
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const t = performance.now(); aim = clamp((t - aimT < 900 ? aim : now) + d, 0, LAST); aimT = t; goTo(aim); } });

/* ---------- sound, contact ---------- */
const sb = $('.snd'); async function sound(on) { if (on) { await audio.enable(); audio.station(now); } else audio.disable(); sb.setAttribute('aria-pressed', audio.on); $$('.padsnd').forEach(p => p.hidden = audio.on); }
sb.addEventListener('click', () => sound(!audio.on)); $$('.padsnd button').forEach(b => b.addEventListener('click', () => sound(true)));
const say = m => { const l = $('#live'); l.textContent = ''; requestAnimationFrame(() => l.textContent = m); };
$('#copy')?.addEventListener('click', async e => { const b = e.currentTarget, a = b.dataset.a; try { await navigator.clipboard.writeText(a); b.textContent = tx.copied; say(tx.copied); } catch { b.textContent = a; } setTimeout(() => b.textContent = tx.copy, 3500); });

/* ---------- two looks: ASCII (default) and 3D ---------- */
const lk0 = $('.look'), isA = () => root.dataset.look !== '3d', turn = { k: isA() ? 1 : 0, to: isA() ? 1 : 0, o: [0, 0], t: -9e9 }; let swapT = 0;
const name = () => lk0.setAttribute('aria-label', turn.to ? lk0.dataset.to3d : lk0.dataset.toascii); name(); lk0.hidden = false; const tilt = createTilt(lk0, () => calm);
const faces = a => { const s = $('main').textContent, f = a ? ['400 condensed 16px "Martian Mono"'] : ['760 40px Anybody', '400 16px Onest']; return Promise.race([Promise.all(f.map(x => document.fonts?.load(x, s))).catch(() => { }), new Promise(r => setTimeout(r, 900))]); };
lk0.addEventListener('click', async () => {
  tilt.tap(); const a = turn.to ? 0 : 1, r = lk0.getBoundingClientRect(), id = ++swapT; turn.to = a; turn.o = [r.left + r.width / 2, r.top + r.height / 2]; turn.t = performance.now(); if (calm) turn.k = a;
  name(); lk0.dataset.on = a ? 'ascii' : '3d'; try { localStorage.setItem('immpix-look', a ? 'ascii' : '3d'); } catch { } if (audio.on) audio.tap(); say(a ? 'ASCII' : '3D');
  document.body.classList.add('swap'); await Promise.all([faces(a), new Promise(r => setTimeout(r, calm ? 0 : 200))]); if (id !== swapT) return; root.dataset.look = a ? 'ascii' : '3d'; layout(); document.body.classList.remove('swap');
});

/* ---------- the world ---------- */
const cv = $('#world'), small = Math.min(innerWidth, innerHeight) < 620, cores = navigator.hardwareConcurrency || 4, q0 = new URLSearchParams(location.search);
let F = null; try { F = createField(cv, { n: small || cores < 4 ? 96 : 128, dpr: small ? 2 : 1.75, post: !small || cores > 4 }); } catch (e) { console.warn('IMMPIX: 3D off', e.message); }
const onFlat = () => { if (root.classList.contains('flat')) arrive(Math.round(station())); }; addEventListener('scroll', onFlat, { passive: true });
// the immersive layout is used only when every text fits on the screen (zoom, large fonts, tiny windows fall back to a plain page)
function layout() {
  const keep = station0(); root.classList.remove('flat'); root.classList.add('live');
  const ok = F && !F.lost && secs.every(s => { const c = s.firstElementChild, h = c.firstElementChild; return c.scrollHeight <= c.clientHeight + 2 && h.offsetTop >= (innerHeight < 440 ? 44 : 56) && h.scrollWidth <= innerWidth && [...c.children].every(e => e.id === 'pad' || e.offsetTop + e.offsetHeight <= c.clientHeight - (innerHeight < 440 ? 4 : 40)); });
  if (!ok) { root.classList.remove('live'); root.classList.add('flat'); secs.forEach(x => { x._o = undefined; const c = x.firstElementChild; c.style.opacity = ''; c.classList.remove('off'); }); }
  cuts = ok ? secs.map(words) : []; top = ok ? $$('header > *').filter(e => e.offsetWidth).map(e => { const r = (e.matches('.logo') ? e.firstElementChild : e).getBoundingClientRect(); return [r.left - 6, r.top - 2, r.right + 6, r.bottom + 2]; }) : []; measure(); if (keep !== null && ok !== layout.was && layout.was !== undefined) scrollTo({ top: secs[keep].offsetTop, behavior: 'instant' }); layout.was = ok; relayout?.(); onFlat();
}
// where the words are (css px inside the stop), so that the characters of the scene leave room for them
function words(s) {
  const c = s.firstElementChild, o = c.getBoundingClientRect(), out = [], add = (r, x, y) => { if (r.width > 1 && r.height > 1) out.push([r.left - o.left - x, r.top - o.top - y, r.right - o.left + x, r.bottom - o.top + y]); };
  const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), r = document.createRange(); while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; r.selectNodeContents(w.currentNode); for (const b of r.getClientRects()) add(b, 9, 3); } $$('.btn', c).forEach(b => add(b.getBoundingClientRect(), 9, 9)); return out;
}
const station0 = () => tops.length ? Math.round(station()) : null;
if (F) start(); layout(); let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (innerWidth !== rw || Math.abs(innerHeight - rh) > 140) { rw = innerWidth; rh = innerHeight; layout(); } else measure(); });
document.fonts?.ready.then(layout); new ResizeObserver(measure).observe(document.body);
if (location.hash) { const i = secs.findIndex(s => '#' + s.id === location.hash); if (i > 0) requestAnimationFrame(() => { const s = secs[i]; scrollTo({ top: i === LAST ? s.offsetTop : s.offsetTop + Math.max(0, s.offsetHeight - innerHeight) * .5, behavior: 'instant' }); }); }

function start() {
  const n = F.n, ndc = (x, y) => [x / cv.clientWidth * 2 - 1, 1 - y / cv.clientHeight * 2];
  const st = { word: textMask(n), border: .1, gaze: [0, 0], blink: 1, packets: [], work: new Float32Array(8), hub: 0, lamp: { m: 7, d: .09, tw: 1.4, k: 2.6 }, print: 0, lit: 0, map: new Float32Array(n * n), drone: [-.5, -.4], pads: new Float32Array(36), draw: new Float32Array(n * n), drawn: false, light: [0, 0], reveal: 0 };
  document.fonts?.load('600 condensed 12px "Martian Mono"').then(() => F.font('"Martian Mono", monospace')).catch(() => { });
  document.fonts?.load('800 40px Anybody').then(() => st.word = textMask(n)).catch(() => { });
  const KEY = 'immpix-pixel';
  try { const v = localStorage.getItem(KEY); if (v) { const m = JSON.parse(v); const o = m?.n; if (Number.isInteger(o) && o > 0 && o <= 512 && Array.isArray(m.d)) { const src = new Float32Array(o * o); for (const c of m.d) if (Array.isArray(c) && Number.isInteger(c[0]) && c[0] >= 0 && c[0] < o * o && Number.isFinite(c[1])) src[c[0]] = clamp(c[1] / 9); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) st.draw[j * n + i] = src[Math.floor((j + .5) / n * o) * o + Math.floor((i + .5) / n * o)]; } st.drawn = st.draw.some(v => v > .1); } } catch { }
  const ui = () => { $$('.has-draw').forEach(b => b.hidden = !st.drawn); }; ui();
  const keep = () => { const d = []; st.draw.forEach((v, q) => { if (v > .05) d.push([q, Math.round(v * 9)]); }); st.drawn = d.length > 0; ui(); try { d.length ? localStorage.setItem(KEY, JSON.stringify({ n, d })) : localStorage.removeItem(KEY); } catch { } };

  // pointer -------------------------------------------------
  const P = { x: 0, y: 0, on: false, t: -9, at: null, touch: false, last: null }; let clock = 0;
  const move = (x, y, touch) => { [P.x, P.y] = ndc(x, y); P.on = true; P.t = clock; P.touch = touch; };
  addEventListener('pointermove', e => move(e.clientX, e.clientY, e.pointerType !== 'mouse'), { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY, true); }, { passive: true });
  root.addEventListener('mouseleave', () => P.on = false);
  let down = null; cv.addEventListener('click', () => { }); // iOS sends clicks up only from elements that listen
  addEventListener('pointerdown', e => { move(e.clientX, e.clientY, e.pointerType !== 'mouse'); down = [e.clientX, e.clientY, performance.now()]; }, { passive: true });
  addEventListener('click', e => { if (e.target.closest('a,button') || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12 || performance.now() - down[2] > 700) return; const h = F.pick(...ndc(e.clientX, e.clientY)); if (h && root.classList.contains('live')) tap(h); });
  function tap([x, y]) {
    if (now !== 6 && now !== 7) { F.press(x, y, .24, -.45); audio.tap(); }
    if (now === 2) blink = 1; if (now === 3) send(x, y); if (now === 4) reprint();
    if (now === 6) { const i = Math.floor((x * .94 + 1) * 3), j = Math.floor((y * .94 + 1) * 3); if (i >= 0 && j >= 0 && i < 6 && j < 6) hit(j * 6 + i, true); }
  }
  // drawing
  const pad = $('#pad'); let drawing = false, lp = null, pid = -1;
  const ink = e => { const h = F.pick(...ndc(e.clientX, e.clientY)); if (!h) { lp = null; return; } const a = lp || h, L = Math.hypot(h[0] - a[0], h[1] - a[1]), m = Math.max(1, Math.ceil(L * n / 3)), r = .05 * n / 2 + .6; for (let k = 1; k <= m; k++) { const x = (mix(a[0], h[0], k / m) + 1) / 2 * n, y = (mix(a[1], h[1], k / m) + 1) / 2 * n; for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(n, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(n, x + r); i++) { const d = 1 - Math.hypot(i + .5 - x, j + .5 - y) / r; if (d > 0) { const q = j * n + i; st.draw[q] = Math.max(st.draw[q], Math.min(1, d * 1.7)); } } } lp = h; audio.touch(clamp(L * 8)); };
  pad.addEventListener('pointerdown', e => { if (e.button || drawing || (e.pointerType === 'touch' && !document.body.classList.contains('drawing'))) return; drawing = true; pid = e.pointerId; lp = null; pad.setPointerCapture(e.pointerId); ink(e); });
  pad.addEventListener('pointermove', e => { if (drawing && e.pointerId === pid) for (const c of e.getCoalescedEvents?.() || [e]) ink(c); });
  for (const k of ['pointerup', 'pointercancel']) pad.addEventListener(k, e => { if (drawing && e.pointerId === pid) { drawing = false; keep(); } });
  $('#clear').addEventListener('click', () => { st.draw.fill(0); keep(); });
  const ready = () => { document.fonts?.load('400 34px Onest', $('h1').textContent); document.fonts?.load('800 64px Anybody'); }; if (st.drawn) ready(); $('#save').addEventListener('pointerenter', ready);
  $('#save').addEventListener('click', () => {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 0, 1350); bg.addColorStop(0, SKY[8][0]); bg.addColorStop(1, SKY[8][1]); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
    const cs = 900 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = st.draw[j * n + i], r = Math.sin(i * 12.9 + j * 78.2) * 5; g.fillStyle = v > .05 ? `rgb(255,${mix(236, 200, v) + r},${mix(190, 60, v)})` : `rgb(${238 + r},${238 + r},${246 + r})`; g.fillRect(90 + i * cs, 110 + j * cs, cs * .9, cs * .9); }
    g.fillStyle = '#fff'; g.font = '800 64px Anybody, sans-serif'; g.fillText('IMMPIX', 90, 1160); g.font = '400 34px Onest, sans-serif'; g.fillText($('h1').textContent, 90, 1220); g.textAlign = 'right'; g.fillText('immpix.com', 990, 1220);
    c.toBlob(async b => { if (!b) return; const f = new File([b], 'immpix-pixel.png', { type: 'image/png' }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  });

  // stations' little lives ----------------------------------
  let blink = 0, nextBlink = 3, nextTask = .5, nextPad = 1, padAt = 14, padFrom = 14, padT = 0;
  const shapes = [{ m: 7, d: .09, tw: 1.4, k: 2.6 }, { m: 4, d: .13, tw: -2.4, k: 3.4 }, { m: 12, d: .05, tw: .9, k: 1.7 }, { m: 3, d: .15, tw: 2.1, k: 2.2 }, { m: 5, d: .16, tw: 0, k: 4 }, { m: 24, d: .035, tw: 3, k: 2 }]; let si = 0;
  const reprint = () => { si = (si + 1) % shapes.length; st.lamp = shapes[si]; if (!calm) st.print = st.lit = 0; };
  const fan = c => { const o = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5); for (let i = 0; i < c; i++) { const [a, b] = AG[o[i]]; st.packets.push({ k: -i * .12, pts: path(a, b), v: .85, pos: [0, 0], to: o[i] }); } };
  const send = (x, y) => { if (st.packets.length > 24) return; if (x !== undefined) st.packets.push({ k: 0, pts: [[x, y], [x, 0], [0, 0]], v: 1.1, pos: [x, y], to: -1 }); else fan(1 + (Math.random() * 2 | 0)); };
  const hit = (k, user) => { st.pads[k] = 1; padFrom = padAt; padAt = k; padT = 0; if (user) nextPad = clock + 3; audio.pad(k); };
  const box = [0, 2, 0, .5], tgt = [0, 2, 0, .5];
  const cam = { az: .62, el: .72, dist: 60, tx: 0, ty: .2, tz: 0, fov: .5, sx: 0, sy: 0, fx: 1 };

  function live(dt, sNow) {
    const T = calm ? 0 : clock;
    const active = P.on && clock - P.t < (P.touch ? 1.6 : 6), at = active ? F.pick(P.x, P.y) : null; P.at = at;
    if (at) { const L = P.last, v = L ? Math.hypot(at[0] - L[0], at[1] - L[1]) : 0; if (v > .004 && !drawing) { if (now !== 7) F.press(at[0], at[1], .13, -Math.min(.2, .03 + v * .9)); audio.touch(clamp(v * 9)); } } P.last = at;
    const damp = (a, b, r) => mix(a, b, 1 - Math.exp(-dt * r)), near = i => Math.abs(sNow - i) < .75;
    st.reveal = damp(st.reveal, clock > .9 || calm ? 1 : 0, calm ? 99 : 1.8);
    if (near(1)) st.border = damp(st.border, at ? clamp(at[0], -.92, .92) : Math.sin(T * .35) * .4, 5);
    if (near(2)) { const g = active ? [clamp((P.x - cam.sx) * 1.5, -1, 1), clamp(-(P.y - cam.sy) * 1.5, -1, 1)] : [Math.sin(T * .7) * .8, Math.sin(T * 1.1) * .5]; st.gaze[0] = damp(st.gaze[0], g[0], 7); st.gaze[1] = damp(st.gaze[1], g[1], 7); if (!calm && T > nextBlink) { blink = 1; nextBlink = T + 3 + Math.random() * 4; } blink = Math.max(0, blink - dt * 2.6); st.blink = blink ? Math.max(.02, Math.abs(blink * 2 - 1) ** 1.5) : 1; }
    if (near(3)) { if (!calm && T > nextTask) { send(); nextTask = T + .9; } st.hub = damp(st.hub, 0, 3); for (let i = 0; i < 8; i++) st.work[i] = damp(st.work[i], 0, .9);
      const go = []; st.packets = st.packets.filter(p => { p.k += dt * p.v; p.pos = along(p.pts, clamp(p.k)); if (p.k < 1) return true; if (p.to < 0) { st.hub = 1; go.push(3); } else { st.work[p.to] = 1; audio.touch(.2); } return false; }); go.forEach(fan); }
    if (calm) { if (!st.lit) st.print = st.lit = 1; } else if (near(4)) { if (now === 4 || st.print > 0) st.print = Math.min(1, st.print + dt / 3.4); st.lit = damp(st.lit, st.print >= 1 ? 1 : 0, 1.6); }
    if (near(5)) { const d = at || [Math.sin(T * .55) * .78, Math.sin(T * 1.27) * .7]; st.drone[0] = damp(st.drone[0], d[0], 4); st.drone[1] = damp(st.drone[1], d[1], 4); const a = (st.drone[0] + 1) / 2 * n, b = (st.drone[1] + 1) / 2 * n, r = .23 * n / 2; for (let j = Math.max(0, Math.floor(b - r)); j < Math.min(n, b + r); j++) for (let i = Math.max(0, Math.floor(a - r)); i < Math.min(n, a + r); i++) { const k = 1 - Math.hypot(i - a, j - b) / r; if (k > 0) st.map[j * n + i] = Math.min(1, st.map[j * n + i] + k * dt * 7); } }
    if (near(6)) { padT += dt; for (let i = 0; i < 36; i++) st.pads[i] = damp(st.pads[i], 0, 3.2); if (!calm && T > nextPad && now === 6) { const c = padAt % 6, r = padAt / 6 | 0, o = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]].filter(([a, b]) => c + a >= 0 && c + a < 6 && r + b >= 0 && r + b < 6), [a, b] = o[Math.random() * o.length | 0]; hit((r + b) * 6 + c + a, false); nextPad = T + [.42, .42, .84][Math.random() * 3 | 0]; } }
    // the living pixel: it is the visitor's pointer, or it wanders alone
    const i = Math.round(sNow), h = S / 2; let x = 0, z = 0, y = 2, s = .5; const p = at;
    if (i === 0 || i === 8) { if (p && i === 0) { x = p[0]; z = p[1]; } else { x = i ? .62 : Math.sin(T * .42) * .4; z = i ? -.55 + Math.sin(T * .6) * .1 : Math.cos(T * .33) * .34; } y = F.height(x, z) + 1.2 + Math.sin(T * 1.6) * .12; s = i ? .5 : .55; if (!i) { st.light[0] = damp(st.light[0], x, 3.5); st.light[1] = damp(st.light[1], z, 3.5); } }
    else if (i === 1) { x = st.border; z = p ? p[1] : Math.sin(T * .5) * .5; y = F.height(x, z) + .8; s = .42; }
    else if (i === 2) { x = p ? p[0] : st.gaze[0] * .8; z = p ? p[1] : st.gaze[1] * .6; y = 3.4; s = .4; }
    else if (i === 3) { y = F.height(0, 0) + .9 + Math.sin(T * 2) * .1; }
    else if (i === 4) { if (st.print < 1) { const a = T * 7, r = .5 * Math.pow(Math.max(0, 1 - Math.pow(st.print, 1.6)), 1 / st.lamp.k); x = Math.cos(a) * r; z = Math.sin(a) * r; y = .75 + st.print * 3.7; s = .26; } else { x = .74; z = .5 + Math.sin(T * .7) * .15; y = 1.7 + Math.sin(T) * .15; s = .3; } }
    else if (i === 5) { x = st.drone[0]; z = st.drone[1]; y = 4; s = .4; }
    else if (i === 6) { const q = k => [((k % 6) + .5) / 3 / .94 - 1 / .94, ((k / 6 | 0) + .5) / 3 / .94 - 1 / .94], a = q(padFrom), b = q(padAt), k = clamp(padT / .3); x = mix(a[0], b[0], ss(0, 1, k)); z = mix(a[1], b[1], ss(0, 1, k)); y = F.height(b[0], b[1]) + .3 + Math.sin(k * Math.PI) * 1.3; }
    else { if (drawing && lp) { x = lp[0]; z = lp[1]; y = F.height(x, z) + .45; } else { const a = T * .5; x = p ? p[0] : Math.cos(a) * .5; z = p ? p[1] : Math.sin(a) * .6; y = F.height(x, z) + .8; } s = .34; }
    tgt[0] = x * h; tgt[1] = y; tgt[2] = z * h; tgt[3] = s; const r = i === 4 && st.print < 1 ? 30 : i === 6 ? 22 : drawing ? 25 : 5; for (let k = 0; k < 4; k++) box[k] = damp(box[k], tgt[k], k === 3 ? 5 : r);
  }

  // camera: calm poses, a dive between them -------------------
  const pose = [ // az, el, distance factor, target y, focus range
    [.62, .64, 2.2, .5, 8], [-.42, .52, 1.95, .7, 6], [0, 1.12, 1.72, .8, 9], [.72, .74, 2.05, .5, 8], [.5, .46, 2, 1.3, 7], [-.62, .62, 2.05, .6, 6], [.3, .92, 1.95, .5, 8], [-.16, 1.08, 1.72, .5, 9], [-.12, .98, 2.7, .1, 14]];
  const lowC = []; let R = 9, sm = 0, intro = 0, li = 0, lk = 0;
  function shoot(s, dt, open) {
    const i = Math.min(LAST - 1, Math.floor(s)), k = s - i, a = pose[i], b = pose[i + 1], e = k * k * (3 - 2 * k), arc = calm ? 0 : Math.sin(k * Math.PI), VH = cv.clientHeight, asp = cv.clientWidth / VH, tall = asp < .95, end = i === LAST - 1;
    cam.az = mix(a[0], b[0], e) + arc * (i % 2 ? .5 : -.5) + (calm ? 0 : Math.sin(clock * .16) * .035); cam.el = mix(a[1], b[1], e) - (end ? 0 : arc * .22);
    const near8 = end ? e * ease(turn.k) : 0; cam.el += near8 * .2; // characters are coarser than pins: step closer so the word can be read
    const half = Math.tan(cam.fov / 2), room = tall ? 1.02 : Math.min(.56, .92 / asp + .06), top = tall ? mix(lowC[i] || 0, lowC[i + 1] || 0, e) + 6 : 0, bot = innerHeight - 74, free = Math.max(.2, (bot - top) / VH), base = Math.max(S * 1.3 / (2 * half * asp * room), S / (2 * half * (tall ? Math.min(.56, free * 1.12) : .78))) / 1.75;
    cam.dist = base * mix(a[2], b[2], e) * (1 - near8 * (tall ? .3 : .28)) * (1 - (end ? 0 : arc * .5)) * mix(5.5, 1, open); cam.ty = mix(a[3], b[3], e) + arc * .4; R = mix(a[4], b[4], e) * (1 - arc * .55) * Math.max(1, base / 18);
    const off = tall ? [0, 1 - (top + bot) / VH - .02] : [.4, .03]; cam.sx = off[0] * (1 - arc * .7) * mix(.6, 1, open); cam.sy = off[1] * (1 - arc * .7);
    if (P.on && !P.touch && !calm) { const d = 1 - Math.exp(-dt * 2); li = mix(li, P.x, d); lk = mix(lk, P.y, d); } cam.az += li * .07; cam.el = clamp(cam.el + lk * .04, .12, 1.45);
  }

  // what the ASCII look needs to know: the wave, the paper, the room for words, and the living pixel as a cursor
  const dark = z => SKY[z][2] === 'd' ? 1 : 0;
  function letters(want, i, k) {
    const q = cv.width / cv.clientWidth, H = cv.height, d = Math.round(want), o = 1 - ss(.2, .4, Math.abs(want - d)), list = []; for (const r of cuts[d] || []) list.push([r[0] * q, H - r[3] * q, r[2] * q, H - r[1] * q, o]); for (const r of top) list.push([r[0] * q, H - r[3] * q, r[2] * q, H - r[1] * q, 1]);
    const [x, y] = F.project(box[0], box[1], box[2]), e = F.eye, D = Math.hypot(e[0] - box[0], e[1] - box[1], e[2] - box[2]), h = Math.max(box[3] * .62 * cam.fx / D * cv.width / 2, 7 * q), cx = (x + 1) / 2 * cv.width, cy = (y + 1) / 2 * H;
    return { k: turn.k, dir: turn.to ? 1 : -1, o: [turn.o[0] * q, H - turn.o[1] * q], paper: mix(dark(i), dark(i + 1), ss(.3, .7, k)), glow: clamp(i + k - 7), cell: small ? 5 : clamp(innerWidth / 240, 5.5, 8), cuts: list, cursor: [cx - h, cy - h, cx + h, cy + h] };
  }

  // frame ----------------------------------------------------
  const suns = [[-.5, .8, .35], [-.7, .55, .3], [-.55, .75, -.35], [-.5, .85, .4], [-.6, .7, .3], [-.8, .5, .2], [-.45, .8, -.4], [-.6, .7, -.3], [-.5, .8, .35]], sunC = [[1.55, 1.4, 1.25], [1.9, 1.55, 1.15], [1.35, 1.05, .95], [1.5, 1.42, 1.25], [.3, .42, .52], [1.95, 1.6, 1.05], [1.6, 1.25, 1], [1.55, 1.2, 1.05], [1.5, 1.4, 1.3]], pix = [1.9, 1.2, .16];
  let last = 0, slow = 0, frames = 0, level = 0, raf = 0, shown = false, was = 0, trial = false, fixed = false; const D0 = Math.min(F.dpr, devicePixelRatio || 1), setQ = l => F.quality(D0 * [1, .75, .55, .42][l], l < 2 && (!small || cores > 4)); const lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
  function frame(ms) {
    raf = requestAnimationFrame(frame); const raw = (ms - last) / 1000; last = ms; const dt = clamp(raw, .001, .05); clock += dt;
    F.resize(); const want = station(); sm = calm ? want : mix(sm, want, 1 - Math.exp(-dt * 6.5)); intro = calm ? 1 : Math.min(1, intro + dt / 2.6);
    arrive(Math.round(want)); const i = Math.min(LAST - 1, Math.floor(sm)), k = sm - i;
    secs.forEach((e, z) => { const o = 1 - ss(.2, .4, Math.abs(want - z)); if (e._o !== o) { e._o = o; const c = e.firstElementChild; c.style.opacity = o; c.classList.toggle('off', o < .5); } });
    { const r = performance.now() - turn.t < 2500 ? 1 - Math.exp(-dt * 4) : 1; low.forEach((v, z) => lowC[z] = mix(lowC[z] ?? v, v, r)); } // the scene stays put while the words change
    turn.k = calm ? turn.to : clamp(turn.k + Math.sign(turn.to - turn.k) * dt / 1.3);
    shoot(sm, dt, 1 - (1 - intro) ** 4); cam.fx = F.camera(cam); live(dt, sm); F.simulate(i, k, calm ? 0 : clock, dt, st, lerp3(suns[i], suns[i + 1], k), calm);
    F.draw({ skyT: lerp3(sky[i][0], sky[i + 1][0], k), skyB: lerp3(sky[i][1], sky[i + 1][1], k), sun: lerp3(suns[i], suns[i + 1], k), sunC: lerp3(sunC[i], sunC[i + 1], k), pix, box, focus: cam.dist, range: R, t: calm ? 0 : clock, fx: cam.fx, halo: SKY[Math.round(sm)][2] === 'l' ? .3 : .12, shadow: .75, fly: calm ? 0 : clamp((k - .16) / .68), ascii: turn.k > 0 ? letters(want, i, k) : null });
    if (!shown) { shown = true; cv.classList.add('in'); }
    if (raw < .25 && !fixed && !q0.has('hq') && ++frames > 40) { slow = mix(slow || raw, raw, .04); if (frames > 110) { // try one step down, go back if it did not help
      if (trial) { trial = false; if (slow > was * .92) { setQ(--level); fixed = true; } }
      if (!fixed && slow > .026 && level < 3) { was = slow; setQ(++level); trial = true; frames = 0; slow = 0; } } }
  }
  if (q0.has('hq')) W.__immpix = { st, F, turn, tilt, box, get s() { return sm; }, set(v) { sm = v; intro = 1; }, adv(sec) { for (let z = 0; z < sec * 30; z++) { clock += 1 / 30; live(1 / 30, sm); const i = Math.min(LAST - 1, Math.floor(sm)); F.simulate(i, sm - i, clock, 1 / 30, st, suns[Math.round(sm)], calm); } } };
  const run = () => { cancelAnimationFrame(raf); if (!document.hidden && !F.lost && root.classList.contains('live')) { last = performance.now(); raf = requestAnimationFrame(frame); } }; document.addEventListener('visibilitychange', run); relayout = run;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); F.lost = true; cancelAnimationFrame(raf); layout(); });
  cv.addEventListener('webglcontextrestored', () => { try { if (sessionStorage.getItem('immpix-gl')) return; sessionStorage.setItem('immpix-gl', '1'); location.reload(); } catch { } });
  // tabbing into a stop that is out of view takes you there
  secs.forEach((x, i) => x.addEventListener('focusin', () => { if (i !== now && root.classList.contains('live')) goTo(i); }));
}
