// Synthesises the SFX stem for the FORGE launch video, on the music's beat grid.
// Soft cinematic impacts (no metal clang), a swell into the weld, whooshes on cuts, quiet card thumps.
// Usage: node sfx.js <out.wav>
const fs = require('fs');
const SR = 48000, LEN = 23.0, N = Math.round(SR * LEN);
const L = new Float32Array(N), R = new Float32Array(N);

let seed = 1337;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };

function biquad(type) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x, f, q = 0.707) => {
    const w = 2 * Math.PI * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = a; b1 = 0; b2 = -a; } // band-pass, 0 dB peak
    const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
const add = (i, l, r) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r; } };

// Soft impact: pitched sub drop + dark noise body + low room tail.
function impact(t0, size = 1) {
  const s0 = Math.round(t0 * SR), dur = 2.2 * size;
  const lpB = biquad('lp'), lpT1 = biquad('lp'), lpT2 = biquad('lp'), hpC = biquad('hp');
  let ph = 0;
  for (let k = 0; k < dur * SR; k++) {
    const t = k / SR;
    const f = 38 + 62 * Math.exp(-t / 0.07);
    ph += 2 * Math.PI * f / SR;
    const att = Math.min(1, t / 0.004);
    const sub = Math.sin(ph) * att * Math.exp(-t / (0.32 * size)) * 0.9;
    const n = rnd();
    const body = lpB(n, 420 + 900 * Math.exp(-t / 0.03)) * att * Math.exp(-t / 0.09) * 1.6;
    const click = hpC(n, 1800) * Math.exp(-t / 0.006) * 0.18;
    const tl = lpT1(rnd(), 260) * Math.exp(-t / (0.9 * size)) * 0.5 * Math.min(1, t / 0.03);
    const tr = lpT2(rnd(), 260) * Math.exp(-t / (0.9 * size)) * 0.5 * Math.min(1, t / 0.03);
    const m = (sub + body + click) * size;
    add(s0 + k, m + tl * size, m + tr * size);
  }
}

// Reversed-feeling swell that ends exactly at t1.
function swell(t1, len, gain = 0.5) {
  const s0 = Math.round((t1 - len) * SR), bp = biquad('bp'), bp2 = biquad('bp');
  for (let k = 0; k < len * SR; k++) {
    const p = k / (len * SR), f = 180 * Math.pow(16, p);
    const e = Math.pow(p, 3) * gain;
    add(s0 + k, bp(rnd(), f, 1.2) * e, bp2(rnd(), f * 1.05, 1.2) * e);
  }
}

// Whoosh: swept band-pass noise with a bell envelope and a pan sweep.
function whoosh(tc, len, gain = 0.35, dir = 1) {
  const s0 = Math.round((tc - len * 0.6) * SR), bp = biquad('bp');
  for (let k = 0; k < len * SR; k++) {
    const p = k / (len * SR);
    const f = 260 + 1900 * Math.sin(Math.PI * Math.min(1, p * 1.1));
    const e = Math.pow(Math.sin(Math.PI * p), 2) * gain;
    const v = bp(rnd(), f, 0.9) * e, pan = 0.5 + 0.4 * dir * (p - 0.5) * 2;
    add(s0 + k, v * (1 - pan) * 1.4, v * pan * 1.4);
  }
}

// Quiet low thump for cards landing.
function thump(t0, gain = 0.35) {
  const s0 = Math.round(t0 * SR); let ph = 0; const lp = biquad('lp');
  for (let k = 0; k < 0.4 * SR; k++) {
    const t = k / SR; ph += 2 * Math.PI * (48 + 40 * Math.exp(-t / 0.03)) / SR;
    const v = (Math.sin(ph) * Math.exp(-t / 0.09) + lp(rnd(), 500) * Math.exp(-t / 0.025)) * gain * Math.min(1, t / 0.003);
    add(s0 + k, v, v);
  }
}

// Hiss of hot metal after the weld, very low.
function hiss(t0, len, gain = 0.05) {
  const s0 = Math.round(t0 * SR), hp = biquad('hp'), hp2 = biquad('hp');
  for (let k = 0; k < len * SR; k++) {
    const t = k / SR, e = Math.min(1, t / 0.05) * Math.exp(-t / (len * 0.35)) * gain;
    add(s0 + k, hp(rnd(), 4200) * e, hp2(rnd(), 4200) * e);
  }
}

// ---- Cue sheet (film seconds, on the beat grid) ----
impact(2.31, 0.62); impact(2.77, 0.78); impact(3.23, 0.92);
swell(3.64, 1.1, 0.42); impact(3.64, 1.45); hiss(3.68, 2.4);
whoosh(7.39, 1.2, 1.0, 1);
whoosh(11.08, 0.8, 0.7, -1);
whoosh(12.93, 0.8, 0.7, 1);
whoosh(14.77, 0.9, 0.75, -1);
[15.24, 15.70, 16.15, 16.62].forEach((t) => thump(t, 0.28));
swell(18.46, 0.9, 0.32); impact(18.46, 1.25);

// Normalise to -3 dBFS peak and write 16-bit stereo WAV.
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.708 / pk;
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
}
fs.writeFileSync(process.argv[2] || 'sfx.wav', buf);
console.log('peak before norm', pk.toFixed(3));
