// IMMPIX sound: calm generative bed + porcelain touches, all synthesised.
// D major pentatonic; chords only add G, so pads always harmonise.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const penta = i => hz(50 + 12 * Math.floor(i / 5) + [0, 2, 4, 7, 9][i % 5]); // 0 = D3
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
const go = (p, v, t, tau) => p.setTargetAtTime(v, t, tau);

// chord, drift notes, brightness, level, air [level, Hz, Q], stray notes [min s, max s, register], bell
const HOME = [[50, 57, 62, 66, 69], [64, 71, 74], 1050, 1, [.3, 1500, .5], [7, 14, 10], 10];
const ST = [
	[[50, 57, 64, 66, 71], [62, 69, 74, 76], 1500, .9, [.55, 2100, .5], [6, 13, 10], 10], // airy
	[[43, 50, 59, 62, 69], [57, 66, 71, 74], 1250, 1, [.4, 1100, .5], [6, 12, 9], 8], // open worlds
	[[47, 54, 59, 62], [57, 64, 66], 420, 1.45, [.18, 260, .7], [11, 20, 5], 4], // cinema
	[[45, 52, 59, 62], [57, 64, 66], 800, 1, [.2, 700, 1], [9, 16, 7], 7], // machine + ticks
	[[43, 50, 54, 59, 62], [57, 64, 66], 720, 1.15, [.12, 500, .5], [7, 13, 7], 6], // lamp
	[[40, 52, 59, 62, 66], [57, 64, 69, 71], 900, .8, [1.7, 620, .9], [10, 18, 9], 9], // wind
	[[50, 62, 66, 69], [64, 71, 74, 76], 1300, .6, [.15, 2400, .5], [1.4, 4.5, 10], 12], // play
	[[43, 54, 57, 59, 62], [50, 64, 66, 69], 640, 1.1, [.2, 900, .5], [4.5, 9, 8], 8], // memories
	HOME
];

export function createAudio() {
	const doc = globalThis.document;
	let ctx, master, dry, wet, noise, layer, on = false, idx = 0, loop, offT, swapT;
	let nextMel = 0, nextTick = 0, lastTouch = 0, lastBell = -9, voices = 0;

	const now = () => ctx.currentTime;
	const wake = () => ctx.resume().catch(() => {});
	const live = () => {
		if (!on || doc.hidden) return false;
		return ctx.state === 'running' || void wake();
	};
	const node = (type, to, set = {}) => {
		const n = ctx['create' + type]();
		for (const k in set) n[k]?.value !== undefined ? n[k].value = set[k] : n[k] = set[k];
		n.connect(to);
		return n;
	};
	const gain = (v, to) => node('Gain', to, { gain: v });
	const pan = (p, to) => node('StereoPanner', to, { pan: p });
	const osc = (frequency, to, detune = 0, type = 'sine') => node('Oscillator', to, { frequency, detune, type });
	const filt = (type, frequency, Q, to) => node('BiquadFilter', to, { type, frequency, Q });
	const comp = (threshold, knee, ratio, attack, release, to) =>
		node('DynamicsCompressor', to, { threshold, knee, ratio, attack, release });

	function build() {
		ctx = new AudioContext();
		const sr = ctx.sampleRate, n = sr * 2, ir = ctx.createBuffer(2, n, sr);
		master = gain(0, ctx.destination);
		dry = filt('highpass', 38, .5, comp(-24, 18, 2.5, .012, .35, comp(-9, 0, 20, .002, .15, master)));
		// room
		for (let c = 0; c < 2; c++) {
			const d = ir.getChannelData(c);
			for (let i = 0, y = 0; i < n; i++) {
				const x = i / n;
				y += (.5 * (1 - x) ** 2 + .04) * (Math.random() * 2 - 1 - y);
				d[i] = y * Math.exp(-6 * x) * Math.min(1, x * 160, (1 - x) * 8);
			}
		}
		const rev = ctx.createConvolver();
		rev.buffer = ir;
		rev.connect(gain(.55, dry));
		wet = filt('highpass', 180, .5, rev);
		noise = ctx.createBuffer(1, sr * 7, sr);
		noise.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
	}

	// each chord note breathes on its own slow cycle, so nothing repeats
	function swap() {
		if (!on || layer?.i === idx) return;
		const t = now(), old = layer, src = [];
		if (old) {
			go(old.out.gain, 0, t, .85);
			old.src.forEach(o => o.stop(t + 7));
			old.src[0].onended = () => old.out.disconnect();
		}
		const [chord, , bright, lvl, [air, af, aq]] = ST[idx];
		const out = gain(0, dry), lp = filt('lowpass', bright, .3, out);
		const run = o => { o.start(t); src.push(o); };
		const lfo = (a, b, depth, param) => run(osc(rnd(a, b), gain(depth, param)));
		out.connect(gain(.5, wet));
		go(out.gain, 1, t, .85);
		lfo(.021, .043, bright * .28, lp.frequency);
		const vs = chord.map((m, k) => {
			const level = .02 * lvl * .92 ** k;
			const v = gain(level, pan((k % 2 * 2 - 1) * k * .15, lp)), breath = gain(.72, v);
			const os = [osc(hz(m), breath, rnd(-5, -2), 'triangle'), osc(hz(m), breath, rnd(2, 5))];
			os.forEach(run);
			lfo(.035, .11, .26, breath.gain);
			return { v, level, os, m };
		});
		const ag = gain(.016 * air, out), ab = filt('bandpass', af, aq, ag);
		run(node('BufferSource', ab, { buffer: noise, loop: true, playbackRate: rnd(.8, 1.1) }));
		lfo(.05, .09, af * .35, ab.frequency);
		lfo(.07, .13, .006 * air, ag.gain);
		lfo(.17, .23, .004 * air, ag.gain);
		layer = { i: idx, out, vs, src, drift: t + rnd(9, 16) };
		nextMel = t + rnd(2.5, 5);
		nextTick = t + 1.5;
	}

	// one voice dissolves and returns on another note
	function drift(l, t) {
		const [c, alt] = ST[l.i], v = l.vs[1 + Math.floor(rnd(0, l.vs.length - 1))];
		const free = [...c, ...alt].filter(m => m > c[0] && !l.vs.some(w => w.m === m));
		v.m = free[Math.floor(rnd(0, free.length))];
		go(v.v.gain, 0, t, 1.1);
		v.os.forEach(o => o.frequency.setValueAtTime(hz(v.m), t + 8));
		go(v.v.gain, v.level, t + 8.05, 1.7);
		l.drift = t + rnd(13, 24);
	}

	const env = (g, t, peak, att, tau) => {
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(peak, t + att);
		go(g.gain, 0, t + att, tau);
	};
	const ring = (o, t, len, end) => { o.start(t); o.stop(t + len); o.onended = end; };
	const spot = (p, send) => { const o = pan(p, dry); o.connect(gain(send, wet)); return o; };

	// parts: [ratio, level, decay s], longest first
	function strike(f, t, vel, p, send, att, parts) {
		if (voices > 40) return;
		const o0 = spot(p, send);
		parts.forEach(([r, l, d], k) => {
			const g = gain(0, o0), o = osc(f * r, g);
			env(g, t, vel * l, att, d / 5);
			voices++;
			ring(o, t, att + d * 1.6, () => { voices--; if (!k) o0.disconnect(); });
		});
	}
	function puff(t, vel, f, Q, dur, p, type = 'bandpass') {
		const o0 = spot(p, .15), g = gain(0, o0), s = node('BufferSource', filt(type, f, Q, g), { buffer: noise });
		env(g, t, vel, .0015, dur / 5);
		s.start(t, rnd(0, 6.5), dur * 2);
		s.onended = () => o0.disconnect();
	}
	const kalimba = (f, t, vel, p, send = .5) => {
		const k = Math.min(1, 520 / f) ** .45; // higher = softer, shorter
		strike(f, t, vel * k, p, send, .004, [[1, 1, 1.9 * k + .4], [2.005, .16, .8], [3.93, .07 * k, .22]]);
	};
	const tick = (t, vel, p) => {
		puff(t, vel * 1.6, rnd(2200, 4600), 2.5, .022, p);
		strike(rnd(1500, 3000), t, vel * .35, p, .2, .0015, [[1, 1, .045]]);
	};

	function pulse() {
		loop = setTimeout(pulse, 240);
		if (!live() || !layer) return;
		const [a, b, reg] = ST[layer.i][5], t = now() + .05;
		if (t > layer.drift) drift(layer, t);
		if (t > nextMel) {
			const n = reg + Math.floor(rnd(-2, 4)), p = rnd(-.6, .6), v = rnd(.02, .036);
			kalimba(penta(n), t, v, p, 1.1);
			if (Math.random() < .35) kalimba(penta(n + 2), t + rnd(.28, .6), v * .7, -p, 1.1);
			nextMel = t + rnd(a, b);
		}
		if (layer.i === 3 && t > nextTick) {
			const p = rnd(-.7, .7);
			for (let j = Math.random() < .3 ? 3 : 1, at = t; j--; at += rnd(.07, .16)) tick(at, rnd(.008, .02), p);
			nextTick = t + rnd(.35, 1.5);
		}
	}

	function fade(v, tau) {
		[loop, offT, swapT].forEach(clearTimeout);
		master.gain.cancelScheduledValues(now());
		go(master.gain, v, now(), tau);
	}
	function start() {
		fade(.8, .32); // about 1.2 s
		swap();
		pulse();
		return wake();
	}
	function stop() {
		fade(0, .06); // silent by .4 s
		offT = setTimeout(() => ctx.suspend().catch(() => {}), 430);
	}
	doc?.addEventListener('visibilitychange', () => on && (doc.hidden ? stop() : start()));

	return {
		get on() { return on; },
		async enable() {
			if (on) return;
			try { if (!ctx) build(); } catch { ctx = null; return; }
			on = true;
			// resume() may hang without a gesture
			await Promise.race([start(), new Promise(r => setTimeout(r, 600))]);
		},
		disable() { if (on) { on = false; stop(); } },
		station(i) {
			idx = Math.round(clamp(i, 0, 8));
			clearTimeout(swapT);
			if (on) swapT = setTimeout(swap, 150); // skip stations flown past
		},
		pad(n) {
			if (!live()) return;
			n = Math.round(clamp(n, 0, 35));
			const col = n % 6, t = now() + .004, p = (col - 2.5) * .28;
			kalimba(penta(12 + col - 2 * Math.floor(n / 6)), t, rnd(.12, .145), p); // top row = highest
			puff(t, .035, 2600, 1.2, .02, p);
		},
		touch(v) {
			v = clamp(v, 0, 1);
			if (v < .02 || !live()) return;
			const t = now();
			if (t - lastTouch < .056 + (1 - v) * rnd(.06, .15)) return;
			lastTouch = t;
			tick(t + .003, .012 + v * rnd(.012, .02), rnd(-.5, .5));
		},
		arrive(i) {
			if (!live() || now() - lastBell < .7) return;
			lastBell = now();
			strike(penta(ST[Math.round(clamp(i, 0, 8))][6]), lastBell + .01, .075, 0, .9, .009,
				[[1, 1, 3.4], [2.002, .3, 2], [2.997, .1, 1.1], [5.02, .03, .4]]);
		},
		tap() {
			if (!live()) return;
			const t = now() + .004, g = gain(0, dry), o = osc(170, g);
			o.frequency.setValueAtTime(170, t);
			o.frequency.exponentialRampToValueAtTime(82, t + .07);
			env(g, t, .17, .004, .035);
			ring(o, t, .4, () => g.disconnect());
			puff(t, .06, 700, .5, .03, 0, 'lowpass');
		}
	};
}
