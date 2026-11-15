/* FORGE trailer — the cut. 120 BPM: beat 0.5 s, bar 2 s. All times in seconds. */
(function () {
  const shots = [];
  const add = (t0, t1, o) => shots.push(Object.assign({ t0, t1 }, o));
  const black = (t0, t1) => add(t0, t1, { img: null });

  // ---- 0–1: hook strobe, eight posters, three frames each
  const strobe = ['opp', 'kalP', 'leoP', 'av', 'ps1', 'jw', 'jn', 'f1'];
  strobe.forEach((k, i) => add(i * 0.125, (i + 1) * 0.125, { img: k, z: [1.28, 1.12], r: [i % 2 ? 1.4 : -1.4, i % 2 ? 0.6 : -0.6], x: [(i % 3 - 1) * 0.02, 0], y: [0.015, 0], grade: [1.05, 1.18, 1.05, 1.1], ease: 'out' }));
  // ---- 1–4: the line, on black (then the freeze gag)
  black(1.0, 4.0);
  // ---- 4–8: depth dollies
  add(4.0, 6.0, { img: 'kal', depth: 'kalD', focus: 0.42, z: [1.06, 1.2], cx: [-0.03, 0.025], cy: [0.012, -0.008], cz: 0.02, y: [0.02, 0.0], grade: [1.0, 1.1, 0.95, 1.0], ease: 'linear' });
  add(6.0, 8.0, { img: 'leo', depth: 'leoD', focus: 0.45, z: [1.2, 1.07], cx: [0.028, -0.025], cy: [-0.01, 0.014], cz: 0.02, y: [-0.03, 0.0], grade: [0.88, 1.12, 0.85, 0.5], ease: 'linear' });
  // ---- 8–11.5: the broadcast, on a glowing screen
  add(8.0, 11.5, { tv: 'play', frame: 1, fit: 'device', crt: true, w: 0.94, radius: 0.012, glow: 0.9, z: [0.96, 1.12], y: [-0.07, -0.055], grade: [1.08, 1.06, 1.05, 0.7], ease: 'linear' });
  black(11.5, 12.0);
  // ---- 12–14: "And one did." over the frozen broadcast
  add(12.0, 14.0, { tv: 'freeze', frame: 52, fit: 'device', crt: true, w: 0.94, radius: 0.012, glow: 0.7, z: [1.32, 1.46], y: [0.0, 0.0], grade: [0.42, 1.05, 0.55, 0.6], ease: 'linear' });

  // ---- 14–22: four chapters — slam word on black, then three shots on the half bar
  const chapters = [
    [{ img: 'av', z: [1.16, 1.03] }, { img: 'opp', z: [1.02, 1.12], x: [-0.02, 0.02] }, { img: 'ps1', z: [1.18, 1.06] }],
    [{ img: 'foil', fit: 'band', w: 1.0, z: [1.32, 1.18], grade: [1.15, 1.12, 1, 1] }, { img: 'icon', z: [1.3, 1.42], x: [0.13, 0.17], y: [-0.01, 0.0] }, { img: 'apps', z: [1.04, 1.12], x: [0.02, -0.02] }],
    [{ img: 'en1', z: [1.14, 1.03] }, { img: 'adm', z: [1.03, 1.13] }, { img: 'dtw2', z: [1.15, 1.04] }],
    [{ img: 'sey', fit: 'band', w: 1.0, z: [1.14, 1.04], x: [0.0, 0.0], grade: [1.1, 1.08, 1, 0.8] }, { img: 'seyP', fit: 'device', w: 0.6, radius: 0.03, glow: 0.8, z: [0.96, 1.04] }, { img: 'joey', z: [1.12, 1.02] }],
  ];
  chapters.forEach((list, b) => {
    const T = 14 + b * 2;
    black(T, T + 0.5);
    list.forEach((o, k) => add(T + 0.5 + k * 0.5, T + 1.0 + k * 0.5, Object.assign({ grade: [1.02, 1.12, 1.0, 1.0], ease: 'out' }, o)));
  });
  // ---- 22–24: proof
  add(22.0, 23.0, { img: 'rolex', z: [1.05, 1.15], y: [0.03, 0.0], grade: [0.92, 1.12, 1.0, 0.9], ease: 'out' });
  ['vij', 'lik', 'in2', 'jn', 'en5', 'dtw1', 'lan', 'kalP'].forEach((k, i) => add(23 + i * 0.125, 23 + (i + 1) * 0.125, { img: k, z: [1.2, 1.1], r: [i % 2 ? 1 : -1, 0], grade: [0.55, 1.12, 0.9, 1.0], ease: 'out' }));
  // ---- 24–30: the forge (drawn by the DOM mark and the FX layer)
  black(24.0, 30.0);

  // ---- transitions between neighbouring shots
  const trans = [
    { t: 6.0, d: 0.36, type: 'whip' },
    { t: 8.0, d: 0.7, type: 'leak' },
    { t: 14.0, d: 0.26, type: 'zoom' },
  ];
  for (let b = 0; b < 4; b++) {
    const T = 14 + b * 2;
    trans.push({ t: T + 0.5, d: 0.22, type: 'zoom' }, { t: T + 1.0, d: 0.22, type: b % 2 ? 'whipv' : 'whip' }, { t: T + 1.5, d: 0.22, type: b % 2 ? 'whip' : 'whipv' });
  }
  trans.push({ t: 22.0, d: 0.3, type: 'burn' });

  // ---- post cues
  const flash = [], chroma = [], shake = [];
  strobe.forEach((_, i) => { flash.push({ t: i * 0.125, a: i === 0 ? 0.7 : 0.38, d: 0.035 }); chroma.push({ t: i * 0.125, a: 0.006, d: 0.05 }); });
  flash.push({ t: 1.0, a: 0.65, d: 0.18, c: [1, 0.8, 0.5] }); chroma.push({ t: 1.0, a: 0.012, d: 0.25 }); shake.push({ t: 0.0, a: 0.5, d: 0.12 }, { t: 1.0, a: 0.8, d: 0.22 });
  flash.push({ t: 4.0, a: 0.55, d: 0.08 }); shake.push({ t: 4.0, a: 0.4, d: 0.15 });
  flash.push({ t: 12.0, a: 1.0, d: 0.22, c: [1, 0.97, 0.92] }); chroma.push({ t: 12.0, a: 0.018, d: 0.3 }); shake.push({ t: 12.0, a: 1.0, d: 0.25 });
  [14, 16, 18, 20].forEach((t) => { flash.push({ t, a: 0.6, d: 0.07 }); chroma.push({ t, a: 0.014, d: 0.12 }); shake.push({ t, a: 0.75, d: 0.14 }); });
  for (let b = 0; b < 4; b++) [0.5, 1.0, 1.5].forEach((d) => { chroma.push({ t: 14 + b * 2 + d, a: 0.005, d: 0.06 }); shake.push({ t: 14 + b * 2 + d, a: 0.18, d: 0.08 }); });
  flash.push({ t: 22.0, a: 0.4, d: 0.12, c: [1, 0.85, 0.6] }); shake.push({ t: 22.0, a: 0.5, d: 0.15 });
  for (let k = 0; k < 8; k++) { flash.push({ t: 23 + k * 0.125, a: 0.3, d: 0.03 }); chroma.push({ t: 23 + k * 0.125, a: 0.005, d: 0.04 }); }
  [24.5, 25.0, 25.5].forEach((t, k) => { flash.push({ t, a: 0.32 + k * 0.1, d: 0.08, c: [1, 0.85, 0.6] }); chroma.push({ t, a: 0.01 + k * 0.004, d: 0.12 }); shake.push({ t, a: 0.6 + k * 0.15, d: 0.16 }); });
  flash.push({ t: 26.0, a: 1.0, d: 0.3, c: [1, 0.93, 0.78] }); chroma.push({ t: 26.0, a: 0.024, d: 0.4 }); shake.push({ t: 26.0, a: 1.5, d: 0.35 });

  // ---- particles and lights
  const MX = 540, MY = 860; // forge mark centre (px)
  const embers = [
    { t0: 1.0, t1: 4.0, fin: 0.4, fout: 0.05, n: 46, x0: 0.05, x1: 0.95, y0: 0.1, y1: 1.05, seed: 3, a: 0.8 },
    { t0: 4.0, t1: 6.0, fin: 0.05, fout: 0.15, n: 40, x0: 0.1, x1: 0.9, y0: 0.15, y1: 1.05, seed: 9, a: 0.9 },
    { t0: 12.0, t1: 14.0, fin: 0.1, fout: 0.1, n: 24, x0: 0.1, x1: 0.9, y0: 0.2, y1: 1.05, seed: 13, a: 0.6 },
    { t0: 24.0, t1: 30.0, fin: 0.4, fout: 0.6, n: 90, x0: 0.05, x1: 0.95, y0: 0.0, y1: 1.05, seed: 21, a: 1.0, size: 1.15 },
  ];
  const snow = [{ t0: 6.0, t1: 8.0, fin: 0.12, fout: 0.08, n: 300 }];
  const dust = [{ t0: 4.0, t1: 6.0, fin: 0.1, fout: 0.1, n: 80 }];
  const sparks = [
    { t: 24.5, x: MX, y: MY, n: 70, v: 1100, seed: 1 },
    { t: 25.0, x: MX, y: MY, n: 90, v: 1250, seed: 2 },
    { t: 25.5, x: MX, y: MY, n: 120, v: 1400, seed: 3 },
    { t: 26.0, x: MX, y: MY, n: 260, v: 1900, seed: 4, spread: 2.6 },
    { t: 1.0, x: 540, y: 1060, n: 40, v: 700, seed: 5, spread: 2.4 },
  ];
  [14, 16, 18, 20].forEach((t, i) => sparks.push({ t, x: 540, y: 1000, n: 34, v: 900, seed: 10 + i, spread: 2.2 }));

  const env = (o, t) => { if (t < o.t0 || t >= o.t1) return 0; return Math.min(1, (t - o.t0) / (o.fin || 0.001)) * Math.min(1, (o.t1 - t) / (o.fout || 0.001)); };
  const bell = (t, a, b, peak) => t < a || t > b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)) * peak;
  const dec = (t, t0, a, d) => t < t0 ? 0 : a * Math.exp(-(t - t0) / d);

  window.FORGE_SCRIPT = {
    shots, trans, flash, chroma, shake, embers, snow, dust, sparks,
    envelope: env,
    // the freeze gag stops particle and grain time between 3.25 and 4.0
    fxTime: (t) => (t >= 3.25 && t < 4.0 ? 3.25 : t),
    fade: (t) => (t >= 3.6 && t < 3.97 ? 0.35 : 0) + (t > 29.86 ? Math.min(1, (t - 29.86) / 0.14) : 0),
    bloom: (t) => 0.9 + dec(t, 26.0, 1.6, 0.6) + dec(t, 12.0, 0.8, 0.4) + (t >= 8 && t < 11.5 ? 0.5 : 0),
    grain: (t) => 0.13,
    leak: (t) => {
      if (t >= 7.75 && t < 8.4) return [1.05, 0.0, bell(t, 7.75, 8.4, 0.45)];
      if (t >= 21.8 && t < 23.0) return [0.95, 0.1, bell(t, 21.8, 23.0, 0.55)];
      if (t >= 3.98 && t < 6.0) return [0.95, 0.0, 0.18 + bell(t, 3.98, 4.6, 0.3)];
      if (t >= 26.0 && t < 30) return [0.5, 0.2, dec(t, 26.0, 0.45, 0.7)];
      return [0, 0, 0];
    },
    glow: (t) => {
      if (t >= 24.0 && t < 30) return [MX / 1080, MY / 1920, Math.min(1, (t - 24.0) / 1.6) * 0.3 + dec(t, 24.5, 0.2, 0.18) + dec(t, 25.0, 0.24, 0.18) + dec(t, 25.5, 0.28, 0.18) + dec(t, 26.0, 0.8, 0.6) - (t > 27 ? Math.min(0.12, (t - 27) * 0.08) : 0)];
      if (t >= 1.0 && t < 3.25) return [0.5, 0.62, 0.22 * Math.min(1, (t - 1.0) / 0.6)];
      if (t >= 3.25 && t < 4.0) return [0.5, 0.62, 0.22];
      return [0, 0, 0];
    },
    streaks: (t) => {
      const s = [];
      const add = (t0, y, a, d, x = 0.5) => { const v = dec(t, t0, a, d); if (v > 0.002) s.push([x, y, v, 1 + v]); };
      add(1.0, 0.5, 1.1, 0.35); add(12.0, 0.47, 1.3, 0.4); add(26.0, MY / 1920, 1.6, 0.6);
      [14, 16, 18, 20].forEach((t0) => add(t0, 0.52, 0.8, 0.18));
      [24.5, 25.0, 25.5].forEach((t0, k) => add(t0, MY / 1920, 0.5 + 0.15 * k, 0.15));
      return s;
    },
  };
})();
