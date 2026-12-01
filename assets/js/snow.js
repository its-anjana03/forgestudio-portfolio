/* Christmas season (25 December to the end of 1 January): soft snow falls from just under the top bar on every page,
   the Foundry included. Four kinds, so no two look alike: tiny sharp specks, soft uneven flakes, small clumps, and a
   few slowly turning crystals of two designs; each falls at its own size, speed and sway. It never catches a click.
   The falls run on the Web Animations API with plain numbers (transform and opacity only), so they stay off the main
   thread on slow computers. Off for computers that ask for less motion, and outside the season.
   The page's head script adds html.theme-xmas in the season (?season=xmas to preview). */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('theme-xmas') || !root.classList.contains('has-motion') || !('animate' in Element.prototype)) return;

  const svg = (d, extra) => "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-10 -10 20 20'%3E%3Cg fill='none' stroke='%23fff' stroke-width='1' stroke-linecap='round'%3E%3Cpath d='" + d + "'/%3E" + (extra || '') + "%3C/g%3E%3C/svg%3E\")";
  const CRYSTAL_A = svg('M0-9V9M-7.8-4.5L7.8 4.5M-7.8 4.5L7.8-4.5M0-9l-2-2M0-9l2-2M0 9l-2 2M0 9l2 2M-7.8-4.5l-.3-2.8M-7.8-4.5l-2.5 1.2M7.8 4.5l.3 2.8M7.8 4.5l2.5-1.2M7.8-4.5l.3-2.8M7.8-4.5l2.5 1.2M-7.8 4.5l-.3 2.8M-7.8 4.5l-2.5-1.2');
  const CRYSTAL_B = svg('M0-9V9M-7.8-4.5L7.8 4.5M-7.8 4.5L7.8-4.5M0-5l-2.5-2M0-5l2.5-2M0 5l-2.5 2M0 5l2.5 2M-4.3-2.5l-.5-3.2M-4.3-2.5l-3 .9M4.3 2.5l.5 3.2M4.3 2.5l3-.9M4.3-2.5l.5-3.2M4.3-2.5l3 .9M-4.3 2.5l-.5 3.2M-4.3 2.5l-3-.9', "%3Ccircle r='1.4' fill='%23fff' stroke='none'/%3E");
  const style = document.createElement('style');
  style.textContent = `
.snowfall { position: fixed; left: 0; right: 0; bottom: 0; pointer-events: none; overflow: hidden; }
.snowfall i { position: absolute; top: -14px; opacity: 0; }
.snowfall b { display: block; width: var(--s); height: var(--s); opacity: var(--o); }
.snowfall .fl-speck { border-radius: 50%; background: #FFFFFF; }
.snowfall .fl-soft { border-radius: 46% 54% 52% 48%; background: radial-gradient(ellipse 58% 50% at 46% 54%, rgba(255, 255, 255, .95), rgba(255, 255, 255, .5) 45%, rgba(255, 255, 255, 0) 72%); }
.snowfall .fl-clump { border-radius: 50%;
  background: radial-gradient(circle at 35% 40%, rgba(255, 255, 255, .95) 0 20%, transparent 33%), radial-gradient(circle at 64% 56%, rgba(255, 255, 255, .85) 0 18%, transparent 31%),
              radial-gradient(circle at 46% 70%, rgba(255, 255, 255, .7) 0 14%, transparent 27%), radial-gradient(closest-side, rgba(255, 255, 255, .3), transparent); }
.snowfall .fl-crystal { background: ${CRYSTAL_A} center / contain no-repeat; }
.snowfall .fl-crystal.v2 { background-image: ${CRYSTAL_B}; }
@media print { .snowfall { display: none; } }`;
  document.head.appendChild(style);

  const r = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  const N = innerWidth < 700 ? 22 : 38;
  const layer = document.createElement('div');
  layer.className = 'snowfall'; layer.setAttribute('aria-hidden', 'true');
  const flakes = [];
  for (let i = 0; i < N; i++) {
    const depth = r(i, 1);                                   // 0 = far (small, slow, faint), 1 = near (bigger, quicker, softer)
    const k = r(i, 2), kind = k < .38 ? 'fl-speck' : k < .74 ? 'fl-soft' : k < .9 ? 'fl-clump' : (r(i, 3) < .5 ? 'fl-crystal' : 'fl-crystal v2');
    const size = kind === 'fl-speck' ? 1.2 + depth * 1.8 : kind === 'fl-soft' ? 3 + depth * 6 : kind === 'fl-clump' ? 5 + depth * 5 : 6 + depth * 5;
    const op = Math.max(.25, Math.min(.9, (kind === 'fl-soft' ? .45 : .6) + r(i, 4) * .3 - depth * .15));
    const dur = 22 - depth * 11 + r(i, 5) * 4, sway = 18 + depth * 46;
    const sw = (n) => Math.round((r(i, n) - .5) * 2 * sway);
    const el = document.createElement('i'); el.style.left = (r(i, 10) * 100).toFixed(1) + '%';
    const b = document.createElement('b'); b.className = kind; b.style.setProperty('--s', size.toFixed(1) + 'px'); b.style.setProperty('--o', op.toFixed(2));
    el.appendChild(b); layer.appendChild(el);
    flakes.push({ el, b, kind, dur, delay: r(i, 11) * dur, a: sw(6), bb: sw(7), c: sw(8), e: sw(9), spin: 9 + r(i, 12) * 12 });
  }
  document.body.appendChild(layer);
  // start just under the page's top bar, one step below it
  const place = () => {
    const bar = document.querySelector('.nav, .top');
    layer.style.top = (bar ? Math.round(bar.getBoundingClientRect().bottom) : 0) + 'px';
    layer.style.zIndex = bar ? Math.max(1, (parseInt(getComputedStyle(bar).zIndex, 10) || 10) - 1) : 9;
  };
  place(); addEventListener('resize', place);
  flakes.forEach((f) => {
    f.el.animate([
      { transform: 'translate3d(0, 0, 0)', opacity: 0 }, { opacity: 1, offset: .06 },
      { transform: 'translate3d(' + f.a + 'px, 25vh, 0)', offset: .25 }, { transform: 'translate3d(' + f.bb + 'px, 50vh, 0)', offset: .5 },
      { transform: 'translate3d(' + f.c + 'px, 75vh, 0)', offset: .75 }, { opacity: 1, offset: .94 },
      { transform: 'translate3d(' + f.e + 'px, 102vh, 0)', opacity: 0 }], { duration: f.dur * 1000, delay: -f.delay * 1000, iterations: Infinity, easing: 'ease-in-out' });
    if (f.kind.indexOf('fl-crystal') === 0) f.b.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: f.spin * 1000, iterations: Infinity });
  });
})();
