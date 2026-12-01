/* FORGE Studio · 02 Behind the poster, "On the anvil".
   The Avengers: Doomsday poster forged in three strikes as the page scrolls. GSAP ScrollTrigger drives one timeline
   across the section, scrubbed (it eases after the scroll for about a second), so every move glides whatever the
   mouse wheel or finger does. Loaded by the home page only when the section is near and motion is allowed.
   - the plate lies on the anvil's face and heats up
   - strike 1: sparks, and the sketch's pencil lines burn into the metal from the hammer's point
   - strike 2: version one floods across the plate, glowing, and cools
   - strike 3: the final comes up white-hot and cools into its colours
   - the plate swings up off the anvil to face you */
(() => {
  const sec = document.getElementById('process');
  if (!sec || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const $ = (q) => sec.querySelector(q), $$ = (q) => [...sec.querySelectorAll(q)];
  const scene = $('.bp-scene'), table = $('.bp-table'), plate = $('.bp-plate'), anvil = $('.bp-anvil'), flash = $('.bp-flash');
  const sk = $('.bp-sk'), v1 = $('.bp-v1'), v2 = $('.bp-v2'), lines = $$('.bp-lines > div'), steps = $$('.bp-steps li');
  const canvas = $('.bp-sparks'), ctx = canvas.getContext('2d');
  sec.classList.add('bp-live');

  // where the hammer lands on the plate for each strike (fractions of the plate), and when (timeline 0..1)
  const HITS = [{ t: 0.10, x: 0.50, y: 0.30 }, { t: 0.36, x: 0.28, y: 0.62 }, { t: 0.62, x: 0.70, y: 0.42 }];
  const at = (h) => `${h.x * 100}% ${h.y * 100}%`;

  gsap.set(table, { rotationX: 60, scale: 1.14, transformOrigin: '50% 55%' });
  gsap.set(scene, { '--glow': 0 });
  gsap.set(lines.slice(1), { autoAlpha: 0, y: 18 });

  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 1.1 } });
  tl.to({}, { duration: 1 }, 0); // the timeline spans 0..1 exactly
  // the plate heats on the anvil
  tl.fromTo(scene, { '--glow': 0 }, { '--glow': 0.85, duration: 0.09, ease: 'power1.in' }, 0);

  const strike = (h, layer, n) => {
    tl.set(plate, { '--hx': `${h.x * 100}%`, '--hy': `${h.y * 100}%` }, h.t - 0.002);
    // the hit: a white flash at the hammer's point, a small jolt of the whole scene
    tl.fromTo(flash, { opacity: 0 }, { opacity: 1, duration: 0.008, ease: 'power2.out' }, h.t)
      .to(flash, { opacity: 0, duration: 0.05, ease: 'power2.in' }, h.t + 0.008);
    tl.fromTo(scene, { x: 0, y: 0 }, { x: -5, y: 4, duration: 0.004 }, h.t)
      .to(scene, { x: 3, y: -2, duration: 0.006 }, h.t + 0.004)
      .to(scene, { x: 0, y: 0, duration: 0.012, ease: 'power2.out' }, h.t + 0.01);
    // the stage spreads out from the hit
    tl.fromTo(layer, { clipPath: `circle(0% at ${at(h)})` }, { clipPath: `circle(150% at ${at(h)})`, duration: n === 0 ? 0.13 : 0.12, ease: 'power2.out' }, h.t);
    const hot = layer.querySelector('.bp-hot');
    if (hot) tl.fromTo(hot, { opacity: 0 }, { opacity: 1, duration: 0.01 }, h.t).to(hot, { opacity: 0, duration: n === 2 ? 0.22 : 0.18, ease: 'power1.out' }, h.t + 0.05);
    // heat surges with each strike, then settles
    tl.to(scene, { '--glow': 1, duration: 0.01 }, h.t).to(scene, { '--glow': n === 2 ? 0 : 0.55, duration: n === 2 ? 0.26 : 0.16, ease: 'power1.out' }, h.t + 0.03);
  };
  strike(HITS[0], sk, 0);
  strike(HITS[1], v1, 1);
  strike(HITS[2], v2, 2);
  // the line for each step changes with it
  [[0, HITS[1].t - 0.02], [1, HITS[2].t - 0.02]].forEach(([i, t]) => {
    tl.to(lines[i], { autoAlpha: 0, y: -18, duration: 0.03, ease: 'power2.in' }, t);
    tl.fromTo(lines[i + 1], { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.04, ease: 'power2.out' }, t + 0.03);
  });
  // the finished plate swings up off the anvil to face you; the anvil sinks into the dark
  tl.to(table, { rotationX: 0, scale: 1, duration: 0.18, ease: 'power2.inOut' }, 0.76);
  tl.to(anvil, { opacity: 0, duration: 0.12, ease: 'power2.in' }, 0.78);

  // the three step marks follow the timeline both ways
  tl.eventCallback('onUpdate', () => {
    const p = tl.progress();
    steps.forEach((li, i) => li.classList.toggle('on', i === 0 || p >= HITS[i].t));
    sparksAt(p);
  });

  // ---- sparks: a burst at the hammer's point whenever a strike is passed going forward
  let last = 0, parts = [], raf = 0;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  function size() { const r = canvas.getBoundingClientRect(); canvas.width = Math.round(r.width * DPR); canvas.height = Math.round(r.height * DPR); }
  size(); addEventListener('resize', size);
  function sparksAt(p) {
    HITS.forEach((h, i) => { if (last < h.t && p >= h.t) burst(h, i); });
    last = p;
  }
  function burst(h, i) {
    const cr = canvas.getBoundingClientRect(), pr = plate.getBoundingClientRect();
    const x = (pr.left + pr.width * h.x - cr.left) * DPR, y = (pr.top + pr.height * h.y - cr.top) * DPR;
    const n = i === 2 ? 150 : 110;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, v = (260 + Math.random() * 900) * DPR;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.75, age: 0, w: (0.8 + Math.random() * 1.6) * DPR });
    }
    if (!raf) { prev = performance.now(); raf = requestAnimationFrame(step); }
  }
  let prev = 0;
  function step(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    parts = parts.filter((s) => (s.age += dt) < s.life);
    for (const s of parts) {
      const px = s.x, py = s.y;
      s.vx *= Math.exp(-2.2 * dt); s.vy = s.vy * Math.exp(-2.2 * dt) + 1500 * DPR * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const u = s.age / s.life, heat = 1 - u;
      ctx.strokeStyle = `rgba(255, ${Math.round(140 + 115 * heat)}, ${Math.round(60 * heat * heat)}, ${Math.pow(1 - u, 1.3)})`;
      ctx.lineWidth = s.w * (1 - u * 0.5);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(s.x, s.y); ctx.stroke();
    }
    raf = parts.length ? requestAnimationFrame(step) : 0;
    if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // pictures and fonts can change the page's height after this runs
  addEventListener('load', () => ScrollTrigger.refresh());
})();
