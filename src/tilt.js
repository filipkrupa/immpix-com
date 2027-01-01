// The look switch is a small glazed tile: it leans after the mouse or the phone and its glaze catches the light.
const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x)), KEY = 'immpix-gyro';
export function createTilt(btn, isCalm) {
  const tile = btn.firstElementChild, glaze = tile.firstElementChild; let x = 0, y = 0, mx = 0, my = 0, mt = -1e9, gx = 0, gy = 0, gt = -1e9, mean = null, raf = 0, last = 0;
  const DO = window.DeviceOrientationEvent, ask = typeof DO?.requestPermission === 'function'; let hears = false, asked = false;
  const mem = v => { try { if (v === undefined) return sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, v); } catch { } };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = btn.getBoundingClientRect(); mx = clamp((e.clientX - r.left - r.width / 2) / (innerWidth * .45)); my = clamp((e.clientY - r.top - r.height / 2) / (innerHeight * .6)); mt = performance.now(); }, { passive: true });
  const turn = e => {
    if (e.beta === null || e.gamma === null) return; const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, b = e.beta, g = clamp(e.gamma, -89, 89);
    const u = g * Math.cos(a) + b * Math.sin(a), v = b * Math.cos(a) - g * Math.sin(a); if (!mean || Math.abs(u - mean[0]) > 60 || Math.abs(v - mean[1]) > 60) mean = [u, v];
    mean[0] += (u - mean[0]) * .006; mean[1] += (v - mean[1]) * .006; gx = clamp((u - mean[0]) / 22); gy = clamp((v - mean[1]) / 22); gt = performance.now(); // however the phone is held, that becomes the rest position
  };
  const listen = () => { if (!hears) { hears = true; addEventListener('deviceorientation', turn, { passive: true }); } };
  const request = () => DO.requestPermission().then(r => { mem(r); if (r === 'granted') listen(); });
  if (DO && !ask) listen(); else if (ask && mem() === 'granted') request().catch(() => { });
  function frame(ms) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (ms - last) / 1000); last = ms; const t = ms / 1000, calm = isCalm();
    let tx = Math.sin(t * .9) * .55, ty = Math.sin(t * .63 + 1) * .45; if (ms - gt < 1500) { tx = gx; ty = gy; } else if (ms - mt < 4000) { tx = mx; ty = my; } if (calm) tx = ty = 0;
    const k = calm ? 1 : 1 - Math.exp(-dt * 5); x += (tx - x) * k; y += (ty - y) * k;
    tile.style.transform = calm ? 'none' : `perspective(260px) rotateX(${(-y * 16).toFixed(2)}deg) rotateY(${(x * 20).toFixed(2)}deg)`; glaze.style.transform = `translateX(${(-(x * .8 + y * .35) * 24).toFixed(2)}%)`;
  }
  const run = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }; document.addEventListener('visibilitychange', run); run();
  return { tap() { if (ask && !asked && !hears && !isCalm() && mem() !== 'denied') { asked = true; request().catch(() => { }); } }, get state() { return { x, y, hears }; } };
}
