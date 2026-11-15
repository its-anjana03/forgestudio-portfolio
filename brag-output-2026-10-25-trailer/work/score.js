// FORGE Studio trailer score — original hybrid-trailer cue, D minor, 120 BPM, 30 s.
// Everything is synthesised here (no samples). Deterministic: seeded noise.
// Usage: node score.js <out.wav> [stems-dir]
'use strict';
const fs = require('fs');
const SR = 48000;
const LEN = 31.0;                    // a little tail past 30 s, trimmed in the composition
const N = Math.round(SR * LEN);
const BEAT = 0.5, BAR = 2.0;

// ---------------------------------------------------------------- utilities
let seed = 9001;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const nrm = () => rnd() * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const db = (d) => Math.pow(10, d / 20);

class Bus {
  constructor() { this.L = new Float32Array(N); this.R = new Float32Array(N); }
  add(i, l, r) { if (i >= 0 && i < N) { this.L[i] += l; this.R[i] += r; } }
  mix(o, g = 1) { for (let i = 0; i < N; i++) { this.L[i] += o.L[i] * g; this.R[i] += o.R[i] * g; } return this; }
}
const panLR = (p) => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)]; // equal power, p in [-1,1]

function biquad() {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, type, f, q = 0.707) => {
    const w = 2 * Math.PI * clamp(f, 10, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
// Band-limited saw (polyBLEP).
function saw() {
  let ph = rnd();
  return (f) => {
    const dt = f / SR; ph += dt; if (ph >= 1) ph -= 1;
    let v = 2 * ph - 1;
    if (ph < dt) { const t = ph / dt; v -= t + t - t * t - 1; }
    else if (ph > 1 - dt) { const t = (ph - 1) / dt; v -= t * t + t + t + 1; }
    return v;
  };
}

// ---------------------------------------------------------------- instruments
// Each writes into a dry bus and a reverb-send bus.
function piano(B, t0, midi, vel = 0.5, pan = 0, send = 0.5, dur = 5) {
  const f = mtof(midi), s0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const parts = [];
  for (let k = 1; k <= 12; k++) {
    const fk = k * f * Math.sqrt(1 + 0.00035 * k * k);
    if (fk > 16000) break;
    parts.push({ w: 2 * Math.PI * fk / SR, a: Math.pow(k, -1.15) * Math.exp(-k * 0.32) * (0.85 + 0.3 * rnd()), tau: (2.6 + 4 * (60 / midi)) / (1 + 0.55 * k), ph: rnd() * 6.28 });
  }
  const hp = biquad(), [gl, gr] = panLR(pan);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let v = 0;
    for (const p of parts) v += Math.sin(p.ph + p.w * i) * p.a * Math.exp(-t / p.tau);
    v *= Math.min(1, t / 0.003);
    const hammer = hp(nrm(), 'bp', 2400, 0.8) * Math.exp(-t / 0.004) * 0.25;
    const out = (v + hammer) * vel;
    B.dry.add(s0 + i, out * gl, out * gr);
    B.wet.add(s0 + i, out * gl * send, out * gr * send);
  }
}

// Trailer braam: stacked detuned saws, 24 dB lowpass that blooms open, saturation, sub and a noise thump.
function braam(B, t0, notes, dur = 3.5, vel = 0.5, opts = {}) {
  const s0 = Math.round(t0 * SR), n = Math.round(dur * SR);
  const voices = [];
  notes.forEach((m, ni) => { for (let v = 0; v < 6; v++) voices.push({ osc: saw(), f: mtof(m) * Math.pow(2, ((v - 2.5) * 5.5 + nrm()) / 1200), pan: ((v % 2) ? 1 : -1) * (0.25 + 0.5 * rnd()), g: ni === 0 ? 1.0 : 0.62 }); });
  const fl1 = biquad(), fl2 = biquad(), fr1 = biquad(), fr2 = biquad(), nlp = biquad();
  const peak = opts.peak || 2200, floor = opts.floor || 260, gain = 1 / Math.sqrt(voices.length);
  let subPh = 0;
  const subF0 = mtof(notes[0]);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let cut = t < 0.09 ? 90 + (peak - 90) * (t / 0.09) : floor + (peak - floor) * Math.exp(-(t - 0.09) / (dur * 0.22));
    cut *= 1 + 0.08 * Math.sin(t * 2 * Math.PI * 5.2);
    let l = 0, r = 0;
    for (const v of voices) { const x = v.osc(v.f) * v.g; const [gl, gr] = panLR(v.pan); l += x * gl; r += x * gr; }
    l = fl2(fl1(l * gain, 'lp', cut, 0.9), 'lp', cut, 0.6);
    r = fr2(fr1(r * gain, 'lp', cut, 0.9), 'lp', cut, 0.6);
    const amp = Math.min(1, t / 0.025) * (t < dur - 0.6 ? Math.exp(-t / (dur * 0.7)) : Math.exp(-t / (dur * 0.7)) * (dur - t) / 0.6);
    l = Math.tanh(l * 2.6) * amp; r = Math.tanh(r * 2.6) * amp;
    subPh += 2 * Math.PI * (subF0 + 26 * Math.exp(-t / 0.05)) / SR;
    const sub = Math.sin(subPh) * Math.min(1, t / 0.006) * Math.exp(-t / (dur * 0.35)) * 0.9;
    const thump = nlp(nrm(), 'lp', 300, 0.7) * Math.exp(-t / 0.06) * 1.2;
    const L = (l * 0.8 + sub + thump) * vel, R = (r * 0.8 + sub + thump) * vel;
    B.dry.add(s0 + i, L, R);
    B.wet.add(s0 + i, l * vel * 0.55, r * vel * 0.55);
  }
}

// Slow pad (low string drone or high air).
function pad(B, t0, t1, notes, opts = {}) {
  const s0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR);
  const att = opts.att || 1.0, rel = opts.rel || 1.0, vel = opts.vel || 0.2, cut = opts.cut || 900, send = opts.send || 0.6;
  const voices = [];
  notes.forEach((m) => { for (let v = 0; v < 4; v++) voices.push({ osc: saw(), f: mtof(m) * Math.pow(2, ((v - 1.5) * 7 + nrm() * 2) / 1200), pan: (v - 1.5) / 2 }); });
  const fl = biquad(), fr = biquad(), g = 1 / Math.sqrt(voices.length);
  for (let i = 0; i < n; i++) {
    const t = i / SR, T = t1 - t0;
    const env = Math.min(1, t / att) * Math.min(1, (T - t) / rel);
    let l = 0, r = 0;
    for (const v of voices) { const x = v.osc(v.f); const [gl, gr] = panLR(v.pan); l += x * gl; r += x * gr; }
    const c = cut * (1 + 0.25 * Math.sin(2 * Math.PI * 0.13 * t + 1)) * (opts.cutRise ? 1 + opts.cutRise * (t / T) : 1);
    l = fl(l * g, 'lp', c, 0.7) * env * vel; r = fr(r * g, 'lp', c, 0.7) * env * vel;
    B.dry.add(s0 + i, l, r); B.wet.add(s0 + i, l * send, r * send);
  }
}

// Staccato string ostinato note.
function pluck(B, t0, midi, vel, cutBase, pan) {
  const s0 = Math.round(t0 * SR), n = Math.round(0.32 * SR), f = mtof(midi);
  const o1 = saw(), o2 = saw(), fl = biquad(), [gl, gr] = panLR(pan);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.004) * Math.exp(-t / 0.085);
    const c = cutBase + 2600 * Math.exp(-t / 0.035);
    const x = fl((o1(f * 1.003) + o2(f * 0.997)) * 0.5, 'lp', c, 1.1) * env * vel;
    B.dry.add(s0 + i, x * gl, x * gr); B.wet.add(s0 + i, x * gl * 0.25, x * gr * 0.25);
  }
}

function tick(B, t0, hi, vel = 0.12, pan = 0) {
  const s0 = Math.round(t0 * SR), bp = biquad(), [gl, gr] = panLR(pan);
  for (let i = 0; i < 0.05 * SR; i++) {
    const t = i / SR;
    const x = bp(nrm() * Math.exp(-t / 0.0015), 'bp', hi ? 3300 : 2500, 9) * 6 * Math.exp(-t / 0.012) * vel;
    B.dry.add(s0 + i, x * gl, x * gr); B.wet.add(s0 + i, x * gl * 0.3, x * gr * 0.3);
  }
}

function taiko(B, t0, vel = 0.6, f0 = 62, f1 = 41, send = 0.35) {
  const s0 = Math.round(t0 * SR), bp = biquad(), lp = biquad();
  let ph = 0;
  for (let i = 0; i < 1.4 * SR; i++) {
    const t = i / SR;
    ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / 0.045)) / SR;
    const body = Math.sin(ph) * Math.exp(-t / 0.38);
    const skin = bp(nrm(), 'bp', 420, 0.9) * Math.exp(-t / 0.05) * 1.4;
    const room = lp(nrm(), 'lp', 900) * Math.exp(-t / 0.18) * 0.25;
    const x = Math.tanh((body * 1.3 + skin + room) * Math.min(1, t / 0.002) * 1.4) * vel;
    B.dry.add(s0 + i, x, x); B.wet.add(s0 + i, x * send, x * send);
  }
}
function tom(B, t0, f = 110, vel = 0.35, pan = 0) {
  const s0 = Math.round(t0 * SR), bp = biquad(), [gl, gr] = panLR(pan);
  let ph = 0;
  for (let i = 0; i < 0.6 * SR; i++) {
    const t = i / SR;
    ph += 2 * Math.PI * (f * 0.72 + f * 0.28 * Math.exp(-t / 0.03)) / SR;
    const x = (Math.sin(ph) * Math.exp(-t / 0.2) + bp(nrm(), 'bp', f * 4, 1.2) * Math.exp(-t / 0.03) * 0.7) * vel;
    B.dry.add(s0 + i, x * gl, x * gr); B.wet.add(s0 + i, x * gl * 0.3, x * gr * 0.3);
  }
}
function snare(B, t0, vel = 0.4) {
  const s0 = Math.round(t0 * SR), bp = biquad(), hp = biquad();
  let ph = 0;
  for (let i = 0; i < 0.7 * SR; i++) {
    const t = i / SR; ph += 2 * Math.PI * 185 / SR;
    const nz = hp(bp(nrm(), 'bp', 2600, 0.5), 'hp', 900) * Math.exp(-t / 0.16);
    const body = Math.sin(ph) * Math.exp(-t / 0.06) * 0.8;
    const x = (nz * 1.3 + body) * Math.min(1, t / 0.001) * vel;
    B.dry.add(s0 + i, x, x); B.wet.add(s0 + i, x * 0.8, x * 0.8);
  }
}
function hat(B, t0, vel = 0.08, open = false, pan = 0.3) {
  const s0 = Math.round(t0 * SR), hp = biquad(), [gl, gr] = panLR(pan);
  for (let i = 0; i < (open ? 0.25 : 0.06) * SR; i++) {
    const t = i / SR;
    const x = hp(nrm(), 'hp', 7500, 0.8) * Math.exp(-t / (open ? 0.09 : 0.018)) * vel;
    B.dry.add(s0 + i, x * gl, x * gr); B.wet.add(s0 + i, x * gl * 0.15, x * gr * 0.15);
  }
}
// Deep cinematic impact: sub drop + body + air.
function boom(B, t0, vel = 0.6, len = 2.4) {
  const s0 = Math.round(t0 * SR), lp = biquad(), lp2 = biquad(), hp = biquad();
  let ph = 0;
  for (let i = 0; i < len * SR; i++) {
    const t = i / SR; ph += 2 * Math.PI * (34 + 70 * Math.exp(-t / 0.06)) / SR;
    const sub = Math.sin(ph) * Math.exp(-t / (len * 0.3));
    const body = lp(nrm(), 'lp', 260 + 1600 * Math.exp(-t / 0.02)) * Math.exp(-t / 0.12) * 1.5;
    const air = hp(nrm(), 'hp', 3000) * Math.exp(-t / 0.01) * 0.25;
    const tail = lp2(nrm(), 'lp', 180) * Math.exp(-t / (len * 0.4)) * 0.4;
    const x = Math.tanh((sub + body + air + tail) * 1.2 * Math.min(1, t / 0.002)) * vel;
    B.dry.add(s0 + i, x, x); B.wet.add(s0 + i, x * 0.3, x * 0.3);
  }
}
// Riser: band-pass noise sweep + rising detuned saws (shepard-ish), ends at t1.
function riser(B, t0, t1, vel = 0.25, opts = {}) {
  const s0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR), T = t1 - t0;
  const bpl = biquad(), bpr = biquad(), lp = biquad();
  const oscs = [saw(), saw(), saw(), saw()];
  const base = opts.base || 50;
  for (let i = 0; i < n; i++) {
    const t = i / SR, p = t / T;
    const f = 300 * Math.pow(30, p);
    const e = Math.pow(p, 2.2) * vel;
    const l = bpl(nrm(), 'bp', f, 1.4) * e, r = bpr(nrm(), 'bp', f * 1.07, 1.4) * e;
    let tone = 0;
    if (opts.tone !== false) {
      const m = base + 12 * p;
      tone = (oscs[0](mtof(m)) + oscs[1](mtof(m + 0.08)) + oscs[2](mtof(m + 12)) * 0.5 + oscs[3](mtof(m + 7)) * 0.4);
      tone = lp(tone * 0.3, 'lp', 400 + 5000 * p * p, 0.8) * Math.pow(p, 1.6) * vel * 0.9;
    }
    B.dry.add(s0 + i, l * 1.6 + tone, r * 1.6 + tone);
    B.wet.add(s0 + i, (l + tone) * 0.5, (r + tone) * 0.5);
  }
}
function revSwell(B, tEnd, len, vel = 0.3) {
  const s0 = Math.round((tEnd - len) * SR), n = Math.round(len * SR), bl = biquad(), br = biquad();
  for (let i = 0; i < n; i++) {
    const p = i / n, e = Math.pow(p, 3.2) * vel, f = 400 + 7000 * p * p;
    B.dry.add(s0 + i, bl(nrm(), 'lp', f, 0.7) * e, br(nrm(), 'lp', f, 0.7) * e);
  }
}
function whoosh(B, tc, len, vel = 0.3, dir = 1) {
  const s0 = Math.round((tc - len * 0.65) * SR), n = Math.round(len * SR), bp = biquad(), bp2 = biquad();
  for (let i = 0; i < n; i++) {
    const p = i / n, f = 250 + 2600 * Math.sin(Math.PI * Math.min(1, p * 1.08));
    const e = Math.pow(Math.sin(Math.PI * p), 1.6) * vel * 1.6, pan = clamp(dir * (p * 2 - 1) * 0.8, -1, 1);
    const [gl, gr] = panLR(pan);
    const x = (bp(nrm(), 'bp', f, 0.8) + bp2(nrm(), 'bp', f * 1.9, 1.5) * 0.4) * e;
    B.dry.add(s0 + i, x * gl, x * gr); B.wet.add(s0 + i, x * gl * 0.2, x * gr * 0.2);
  }
}
function shutter(B, t0, vel = 0.12) {
  [0, 0.045].forEach((d, k) => {
    const s0 = Math.round((t0 + d) * SR), bp = biquad();
    for (let i = 0; i < 0.03 * SR; i++) { const t = i / SR; const x = bp(nrm(), 'bp', k ? 1800 : 2600, 3) * 3 * Math.exp(-t / 0.006) * vel; B.dry.add(s0 + i, x, x); }
  });
}
function sparks(B, t0, len = 0.9, vel = 0.12, density = 220) {
  const hp = biquad();
  const count = Math.round(density * len);
  for (let k = 0; k < count; k++) {
    const t = t0 + Math.pow(rnd(), 2.2) * len, s0 = Math.round(t * SR), pan = nrm() * 0.9, [gl, gr] = panLR(pan);
    const a = vel * (0.3 + rnd()) * Math.exp(-(t - t0) / (len * 0.5));
    for (let i = 0; i < 0.004 * SR; i++) { const x = hp(nrm(), 'hp', 5000) * a * Math.exp(-i / (0.0008 * SR)); B.dry.add(s0 + i, x * gl, x * gr); }
  }
  // sizzle
  const s0 = Math.round(t0 * SR), hz = biquad(), hz2 = biquad();
  for (let i = 0; i < len * 2 * SR; i++) { const t = i / SR, e = Math.min(1, t / 0.02) * Math.exp(-t / (len * 0.6)) * vel * 0.25; B.dry.add(s0 + i, hz(nrm(), 'hp', 6000) * e, hz2(nrm(), 'hp', 6000) * e); }
}
function blip(B, t0, f = 1300, vel = 0.12, len = 0.05) {
  const s0 = Math.round(t0 * SR);
  for (let i = 0; i < len * SR; i++) { const t = i / SR; const x = Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.4 * Math.exp(-t / (len * 0.4)) * vel; B.dry.add(s0 + i, x, x); B.wet.add(s0 + i, x * 0.3, x * 0.3); }
}
function shimmer(B, t0, midi, vel = 0.05, len = 3) { // glassy high bell
  const s0 = Math.round(t0 * SR), f = mtof(midi);
  for (let i = 0; i < len * SR; i++) {
    const t = i / SR;
    const x = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.4) + 0.2 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.15)) * Math.exp(-t / (len * 0.4)) * Math.min(1, t / 0.002) * vel;
    B.dry.add(s0 + i, x * 0.8, x); B.wet.add(s0 + i, x * 0.9, x * 0.9);
  }
}

// ---------------------------------------------------------------- reverb (Freeverb)
function freeverb(inL, inR, room = 0.86, damp = 0.32, wet = 1) {
  const sc = SR / 44100, combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], aps = [556, 441, 341, 225];
  const mk = (spread) => ({
    c: combs.map((d) => ({ b: new Float32Array(Math.round((d + spread) * sc)), i: 0, s: 0 })),
    a: aps.map((d) => ({ b: new Float32Array(Math.round((d + spread) * sc)), i: 0 })),
  });
  const ch = [mk(0), mk(23)], out = [new Float32Array(N), new Float32Array(N)];
  // short pre-delay
  const pd = Math.round(0.022 * SR);
  [inL, inR].forEach((inp, k) => {
    const st = ch[k], o = out[k];
    for (let n = 0; n < N; n++) {
      const x = (n >= pd ? inp[n - pd] : 0) * 0.015;
      let y = 0;
      for (const c of st.c) { const v = c.b[c.i]; c.s = v * (1 - damp) + c.s * damp; c.b[c.i] = x + c.s * room; c.i = (c.i + 1) % c.b.length; y += v; }
      for (const a of st.a) { const v = a.b[a.i]; const z = -y + v; a.b[a.i] = y + v * 0.5; a.i = (a.i + 1) % a.b.length; y = z; }
      o[n] = y * wet;
    }
  });
  return out;
}
function render(B, room, damp, wetGain) {
  const [rl, rr] = freeverb(B.wet.L, B.wet.R, room, damp);
  const o = new Bus();
  for (let i = 0; i < N; i++) { o.L[i] = B.dry.L[i] + rl[i] * wetGain; o.R[i] = B.dry.R[i] + rr[i] * wetGain; }
  return o;
}
const section = () => ({ dry: new Bus(), wet: new Bus() });
// Gate a bus to [t0,t1] with short fades.
function gate(bus, t0, t1, fin = 0.005, fout = 0.04) {
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    let g = t < t0 ? 0 : t < t0 + fin ? (t - t0) / fin : t < t1 - fout ? 1 : t < t1 ? (t1 - t) / fout : 0;
    bus.L[i] *= g; bus.R[i] *= g;
  }
  return bus;
}
// Tape stop: playback rate falls from 1 to 0 over [t0, t0+len]; output beyond is silent.
function tapeStop(bus, t0, len) {
  const s0 = Math.round(t0 * SR), n = Math.round(len * SR);
  const L = bus.L.slice(), R = bus.R.slice();
  let phi = s0;
  for (let i = 0; i < n; i++) {
    const p = i / n, rate = Math.pow(1 - p, 1.6);
    phi += rate;
    const j = Math.floor(phi), fr = phi - j, a = Math.pow(1 - p, 0.7);
    bus.L[s0 + i] = (L[j] * (1 - fr) + L[j + 1] * fr) * a;
    bus.R[s0 + i] = (R[j] * (1 - fr) + R[j + 1] * fr) * a;
  }
  for (let i = s0 + n; i < N; i++) { bus.L[i] = 0; bus.R[i] = 0; }
  return bus;
}

// ---------------------------------------------------------------- the cue
const D1 = 26, D2 = 38, A2 = 45, D3 = 50, F3 = 53, A3 = 57, D4 = 62, F4 = 65, A4 = 69, D5 = 74, E5 = 76, F5 = 77, Fs3 = 54, Fs4 = 66, A5 = 81, D6 = 86;

// ===== ACT I (0 – 3.25 + tape stop) =====
const A = section();
boom(A, 0.0, 0.5, 1.2); braam(A, 0.0, [D1, D2, A2], 0.55, 0.32, { peak: 2600, floor: 400 });
for (let k = 0; k < 8; k++) { const t = k * 0.125; tick(A, t, k % 2 === 0, 0.16 + k * 0.03, k % 2 ? 0.4 : -0.4); hat(A, t, 0.05 + k * 0.01, false, 0); if (k > 0) taiko(A, t, 0.12 + k * 0.035, 90, 60, 0.2); }
riser(A, 0.15, 1.0, 0.18, { base: 62 });
revSwell(A, 1.0, 1.0, 0.32);
braam(A, 1.0, [D1, D2, A2, D3, F3], 3.2, 0.44, { peak: 1900, floor: 220 });
boom(A, 1.0, 0.45, 2.2);
pad(A, 1.0, 3.6, [D2, A2], { vel: 0.12, cut: 500, att: 0.4, rel: 0.4 });
piano(A, 1.02, D4, 0.22, -0.2, 0.6); piano(A, 1.04, A4, 0.18, 0.2, 0.6);
piano(A, 2.0, F5, 0.2, 0.25, 0.7); piano(A, 2.5, E5, 0.17, -0.1, 0.7); piano(A, 3.0, D5, 0.2, 0.0, 0.7);
const actI = tapeStop(render(A, 0.88, 0.3, 1.0), 3.25, 0.42);

// ===== ACT II (4.0 – 11.5) =====
const B2 = section();
const chords2 = [{ r: 50, min: true }, { r: 46, min: false }, { r: 55, min: true }, { r: 45, min: false }]; // Dm Bb Gm A
const pattern = [0, 0, 12, 0, 7, 0, 'third', 0];
for (let s = 0; s < 30; s++) { // 16ths from 4.0 to 11.5 (7.5 s = 60 16ths, but play 30 eighth-pairs)
}
for (let i = 0; i < 60; i++) {
  const t = 4.0 + i * 0.125, bar = Math.floor((t - 4.0) / BAR), ch = chords2[Math.min(bar, 3)];
  const step = pattern[i % 8], m = ch.r + (step === 'third' ? (ch.min ? 3 : 4) : step);
  const prog = (t - 4.0) / 7.5;
  pluck(B2, t, m, (i % 4 === 0 ? 0.2 : 0.13) * (0.75 + 0.5 * prog), 300 + 1500 * prog, i % 2 ? 0.35 : -0.35);
}
for (let i = 0; i < 15; i++) { const t = 4.0 + i * 0.5; tick(B2, t, true, 0.08, -0.5); tick(B2, t + 0.25, false, 0.06, 0.5); }
[4.0, 6.0, 8.0, 10.0].forEach((t) => taiko(B2, t, 0.55));
[5.5, 7.5, 9.5, 10.5, 11.0].forEach((t) => taiko(B2, t, 0.3, 75, 48));
[10.75, 11.0, 11.125, 11.25, 11.375].forEach((t, k) => tom(B2, t, 140 - k * 12, 0.22 + k * 0.04, k % 2 ? 0.4 : -0.4));
pad(B2, 4.0, 6.0, [D2, A2, D3], { vel: 0.16, cut: 520, att: 0.05, rel: 0.2 });
pad(B2, 6.0, 8.0, [34, 41, 46], { vel: 0.16, cut: 560, att: 0.2, rel: 0.2 });
pad(B2, 8.0, 10.0, [31, 38, 43], { vel: 0.17, cut: 620, att: 0.2, rel: 0.2 });
pad(B2, 10.0, 11.5, [33, 40, 45], { vel: 0.18, cut: 700, att: 0.2, rel: 0.1, cutRise: 2 });
pad(B2, 4.0, 11.5, [D5 - 12, A4], { vel: 0.04, cut: 2400, att: 2.0, rel: 0.3, send: 0.9 });
riser(B2, 9.6, 11.5, 0.22, { base: 45 });
boom(B2, 4.0, 0.35, 1.6);
const actII = gate(render(B2, 0.8, 0.35, 0.85), 3.98, 11.5, 0.006, 0.03);
for (let i = 0; i < N; i++) { const t = i / SR, g = 0.62 + 0.3 * Math.min(1, Math.max(0, (t - 4) / 7.5)); actII.L[i] *= g; actII.R[i] *= g; }

// ===== ACT III (12.0 – 31) =====
const C = section();
// 12: "And one did."
braam(C, 12.0, [D1, D2, A2, D3, F3, A3], 3.0, 0.62, { peak: 2600, floor: 280 });
boom(C, 12.0, 0.5, 2.6);
piano(C, 12.02, D5, 0.24, 0, 0.8); piano(C, 12.04, A4, 0.16, 0.3, 0.8);
pad(C, 12.0, 14.0, [D2, A2], { vel: 0.13, cut: 450, att: 0.1, rel: 0.2 });
piano(C, 13.0, A4, 0.14, -0.2, 0.8);
revSwell(C, 14.0, 1.4, 0.36);
// 14 – 24: the drop
const chords3 = [{ r: 50, min: true }, { r: 46, min: false }, { r: 53, min: false }, { r: 48, min: false }, { r: 50, min: true }];
for (let i = 0; i < 80; i++) {
  const t = 14.0 + i * 0.125, bar = Math.floor((t - 14.0) / BAR), ch = chords3[bar];
  const step = pattern[i % 8], m = ch.r + (step === 'third' ? (ch.min ? 3 : 4) : step);
  pluck(C, t, m, i % 4 === 0 ? 0.22 : 0.15, 1400, i % 2 ? 0.4 : -0.4);
  pluck(C, t, m + 12, i % 4 === 0 ? 0.09 : 0.06, 2200, i % 2 ? -0.5 : 0.5);
}
for (let bar = 0; bar < 5; bar++) {
  const b0 = 14.0 + bar * BAR, ch = chords3[bar];
  braam(C, b0, [ch.r - 24, ch.r - 12, ch.r - 5], 1.2, 0.28, { peak: 1500, floor: 220 }); // section hit on each slam word
  taiko(C, b0, 0.7); taiko(C, b0 + 0.75, 0.42, 70, 46); taiko(C, b0 + 1.0, 0.6); taiko(C, b0 + 1.5, 0.45, 70, 46); taiko(C, b0 + 1.75, 0.35, 70, 46);
  snare(C, b0 + 1.0, 0.32);
  for (let k = 0; k < 16; k++) hat(C, b0 + k * 0.125, k % 2 ? 0.035 : 0.055, k === 14, k % 2 ? 0.35 : -0.35);
  pad(C, b0, b0 + BAR, [ch.r - 24, ch.r - 12 + 7, ch.r - 12], { vel: 0.13, cut: 900, att: 0.05, rel: 0.1 });
  if (bar % 2 === 1) [1.5, 1.625, 1.75, 1.875].forEach((d, k) => tom(C, b0 + d, 150 - k * 15, 0.25, k % 2 ? 0.5 : -0.5));
}
// 22 – 24: proof, then the 200+ strobe
shimmer(C, 22.0, D6, 0.04, 2.5);
for (let k = 0; k < 8; k++) tick(C, 23.0 + k * 0.125, k % 2 === 0, 0.12, k % 2 ? 0.4 : -0.4);
// 23 – 26: climb to the forge
riser(C, 23.0, 26.0, 0.3, { base: 57 });
pad(C, 24.0, 26.0, [33, 45, 52, 57], { vel: 0.16, cut: 500, att: 0.3, rel: 0.05, cutRise: 4 });
[24.5, 25.0, 25.5].forEach((t, k) => { boom(C, t, 0.42 + k * 0.07, 1.4); taiko(C, t, 0.55 + k * 0.1); sparks(C, t, 0.7, 0.09 + k * 0.02); });
[25.75, 25.875].forEach((t) => taiko(C, t, 0.35, 80, 50));
// 26: the weld — D major
braam(C, 26.0, [D1, D2, A2, D3, Fs3, A3, D4], 4.6, 0.7, { peak: 3000, floor: 320 });
boom(C, 26.0, 0.7, 3.5);
sparks(C, 26.0, 1.4, 0.16, 300);
shimmer(C, 26.05, D6, 0.05, 4); shimmer(C, 26.4, A5 + 12, 0.03, 3.5);
pad(C, 26.0, 30.6, [D3, Fs3, A3, D4, Fs4], { vel: 0.1, cut: 1800, att: 0.6, rel: 1.6, send: 0.9 });
pad(C, 26.0, 30.6, [D2, A2], { vel: 0.12, cut: 380, att: 0.2, rel: 1.6 });
piano(C, 27.0, D5, 0.2, -0.2, 0.8, 4); piano(C, 27.5, Fs4 + 12, 0.17, 0.2, 0.8, 3.5); piano(C, 28.0, A5, 0.16, 0, 0.85, 3); piano(C, 29.0, D5 + 12, 0.12, 0, 0.9, 2);
const actIII = gate(render(C, 0.9, 0.28, 1.1), 11.995, 31, 0.004, 0.5);

// ===== SFX that belong to the picture (outside the music gating) =====
const S = section();
for (let k = 0; k < 8; k++) shutter(S, k * 0.125, 0.07);
blip(S, 3.27, 900, 0.1, 0.08); blip(S, 3.31, 450, 0.08, 0.1);    // the pause glitch
blip(S, 3.96, 1500, 0.1, 0.035);                                  // play
whoosh(S, 6.0, 0.8, 0.32, 1);                                     // whip to Leo
revSwell(S, 8.0, 0.9, 0.18); whoosh(S, 8.0, 1.0, 0.2, -1);        // light leak to TV
whoosh(S, 11.5, 0.5, 0.14, 1);
for (let k = 0; k < 20; k++) { const t = 14.5 + k * 0.5; if ((t - 14) % 2 === 0) continue; whoosh(S, t, 0.38, 0.18 + 0.04 * (k % 3), k % 2 ? 1 : -1); }
for (let k = 0; k < 8; k++) shutter(S, 23.0 + k * 0.125, 0.06);
whoosh(S, 24.0, 0.9, 0.22, 1);
const sfx = render(S, 0.7, 0.4, 0.7);

// ---------------------------------------------------------------- master
const mix = new Bus();
mix.mix(actI, 1).mix(actII, 1).mix(actIII, 1).mix(sfx, 0.9);
// Glue compressor (stereo-linked RMS) + soft clip.
{
  let env = 0; const att = Math.exp(-1 / (0.008 * SR)), rel = Math.exp(-1 / (0.18 * SR));
  const thr = db(-13), ratio = 2.2;
  for (let i = 0; i < N; i++) {
    const x = Math.max(Math.abs(mix.L[i]), Math.abs(mix.R[i]));
    env = x > env ? att * env + (1 - att) * x : rel * env + (1 - rel) * x;
    let g = 1; if (env > thr) g = Math.pow(env / thr, 1 / ratio - 1);
    mix.L[i] = Math.tanh(mix.L[i] * g * 1.15); mix.R[i] = Math.tanh(mix.R[i] * g * 1.15);
  }
}
// End fade to silence at 30.0.
for (let i = 0; i < N; i++) { const t = i / SR; if (t > 29.2) { const g = Math.max(0, (30.0 - t) / 0.8); mix.L[i] *= g * g; mix.R[i] *= g * g; } }
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(mix.L[i]), Math.abs(mix.R[i]));
const G = 0.89 / pk;

function writeWav(path, bus, g) {
  const n = Math.round(30.0 * SR), buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(clamp(bus.L[i] * g, -1, 1) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(clamp(bus.R[i] * g, -1, 1) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(path, buf);
}
writeWav(process.argv[2] || 'score.wav', mix, G);
console.log('peak before norm', pk.toFixed(3));
