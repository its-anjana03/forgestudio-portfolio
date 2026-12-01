/* FORGE Studio · 02 In colour, the depth gallery.
   After Codrops' "Atmospheric Depth Gallery" by Houmahani Kane (2026): pieces hang one behind the other along the
   depth; the scroll moves a camera toward them, and the camera follows softly (it eases toward the scroll, so a jumpy
   wheel or a quick flick still glides). The room blends from one piece's palette to the next; the label and the colour
   chip show the piece in front. Scroll speed is kept as a signal: fast scrolling tilts the pieces and lets them breathe,
   and the mouse leans them a little. Pure CSS 3D transforms, one loop that runs only while the section is on screen.
   Loaded by the home page near the section, and only when the visitor's computer allows motion. */
(() => {
  const sec = document.getElementById('palette');
  if (!sec) return;
  const stage = sec.querySelector('.dg-stage'), figs = [...sec.querySelectorAll('.dg-p')], N = figs.length;
  const head = sec.querySelector('.dg-head');
  const el = (q) => sec.querySelector(q);
  const L = { n: el('.dg-n'), t: el('.dg-t'), k: el('.dg-k'), cn: el('.dg-cn'), hex: el('.dg-hex'), rgb: el('.dg-rgb'), cmyk: el('.dg-cmyk'), sw: el('.dg-chip .sw i') };
  const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const cmykOf = ([r, g, b]) => { const R = r / 255, G = g / 255, B = b / 255, k = 1 - Math.max(R, G, B); if (k >= 1) return [0, 0, 0, 100];
    return [(1 - R - k) / (1 - k), (1 - G - k) / (1 - k), (1 - B - k) / (1 - k), k].map((v) => Math.round(v * 100)); };
  const D = figs.map((f) => ({ f, x: parseFloat(f.dataset.x) || 0, bg: rgbOf(f.dataset.bg), b1: rgbOf(f.dataset.b1), b2: rgbOf(f.dataset.b2), c: f.dataset.c, n: f.dataset.n, t: f.dataset.t, k: f.dataset.k }));
  figs.forEach((f) => { const im = f.querySelector('img'); if (im) im.loading = 'eager'; });
  sec.classList.add('dg-live');

  const GAP = 1100; // px of depth between two pieces
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  let cur = 0, prev = 0, vel = 0, px = 0, py = 0, tpx = 0, tpy = 0, shown = 0, last = performance.now(), raf = 0, swapT = 0;
  const target = () => { const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight; return clamp(-r.top / Math.max(1, span), 0, 1) * (N - 1); };
  addEventListener('pointermove', (e) => { tpx = (e.clientX / innerWidth) * 2 - 1; tpy = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

  function show(i) {
    const d = D[i];
    L.n.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    L.t.textContent = d.t; L.k.textContent = d.k; L.cn.textContent = d.n; L.hex.textContent = d.c;
    const rgb = rgbOf(d.c); L.rgb.textContent = rgb.join(', '); L.cmyk.textContent = cmykOf(rgb).join(', ');
    L.sw.style.setProperty('--c', d.c);
  }
  show(0);

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016; last = now;
    cur += (target() - cur) * (1 - Math.exp(-dt * 4.2));
    const raw = (cur - prev) / dt; prev = cur;
    vel += (raw - vel) * (1 - Math.exp(-dt * 6)); vel = clamp(vel, -3, 3);
    if (Math.abs(vel) < 0.002) vel = 0;
    const breath = Math.min(1, Math.abs(vel) / 2.2);
    px += (tpx - px) * (1 - Math.exp(-dt * 3)); py += (tpy - py) * (1 - Math.exp(-dt * 3));
    const W = innerWidth;
    for (let i = 0; i < N; i++) {
      const d = i - cur, f = D[i].f;
      const o = d >= 0 ? 1 - smooth(1.7, 3.6, d) : 1 - smooth(0, 0.55, -d);
      if (o <= 0.002) { if (f.style.opacity !== '0') f.style.opacity = '0'; continue; }
      const z = -d * GAP;
      const x = D[i].x * W * (1 + Math.max(0, -d) * 1.6) + px * 18 * (1 + Math.max(0, d));
      const y = -vel * 22 * (1 + Math.max(0, d) * 0.3) + py * 12 * (1 + Math.max(0, d));
      const rx = clamp(-vel * 7, -10, 10) + py * -3, ry = px * (3 + breath * 6), sc = 1 + breath * 0.035;
      f.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      f.style.opacity = o.toFixed(3);
      f.style.zIndex = String(Math.round(200 - d * 20));
    }
    // the title steps back once you are moving through the pieces
    const ho = 1 - smooth(0.2, 0.8, cur);
    head.style.opacity = ho.toFixed(3); head.style.transform = `translateY(${(-(1 - ho) * 24).toFixed(1)}px)`;
    // the room takes on the colours of the piece in front, blending into the next
    const i0 = clamp(Math.floor(cur), 0, N - 1), i1 = Math.min(i0 + 1, N - 1), t = clamp(cur - i0, 0, 1);
    stage.style.setProperty('--bg', mix(D[i0].bg, D[i1].bg, t).join(', '));
    stage.style.setProperty('--b1', mix(D[i0].b1, D[i1].b1, t).join(', '));
    stage.style.setProperty('--b2', mix(D[i0].b2, D[i1].b2, t).join(', '));
    // the label and the chip change to the piece in front
    const a = clamp(Math.round(cur), 0, N - 1);
    if (a !== shown) {
      shown = a; sec.classList.add('is-swap'); clearTimeout(swapT);
      swapT = setTimeout(() => { show(shown); sec.classList.remove('is-swap'); }, 200);
    }
    raf = requestAnimationFrame(frame);
  }
  // run only while the section is on screen
  new IntersectionObserver((es) => {
    const on = es.some((e) => e.isIntersecting);
    if (on && !raf) { last = performance.now(); cur = prev = target(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(sec);
})();
