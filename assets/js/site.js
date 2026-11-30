/* FORGE Studio · the shared script of every page
   Email written in by script, the bar's heat bead, the scroll reveals and the phone menu. Loaded at the end of <body>,
   before each page's own script. */

/* Where this script lives, so its pictures load from any page (the 404 page can sit at any address) */
const FORGE_BASE = ((document.currentScript && document.currentScript.src) || '').replace(/assets\/js\/site\.js.*$/, '');

/* Visits and a few events (GoatCounter: free, cookie-free, privacy-friendly). Dashboard: https://forgestudio.goatcounter.com
   Not counted on this computer's own preview. The Foundry counts with the same code (foundry/foundry.js). */
window.forgeTrack = (name, label) => {
  if (window.goatcounter && window.goatcounter.count) {
    const slug = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    window.goatcounter.count({ path: 'event/' + name + (label ? '/' + slug(label) : ''), title: label || name, event: true });
  }
};
(() => {
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  const gc = document.createElement('script');
  gc.async = true; gc.dataset.goatcounter = 'https://forgestudio.goatcounter.com/count'; gc.src = 'https://gc.zgo.at/count.js';
  document.head.appendChild(gc);
})();

/* Email: the address is never written in the page; it is put together here */
(() => {
  // The studio address, with the personal one copied in on every email written from the site (both kept out of the page source)
  const MAIL = atob('Zm9yZ2VzdHVkaW8ubGtAZ21haWwuY29t'), CC = atob('YW5qYW5hdGhpbnVyYTA3QGdtYWlsLmNvbQ=='), TEL = atob('Kzk0IDcwIDc3NyAxNDA1');
  document.querySelectorAll('[data-mail]').forEach((a) => { a.href = 'mailto:' + MAIL + '?cc=' + CC; });
  document.querySelectorAll('[data-mail-text]').forEach((el) => { el.textContent = MAIL; });
  document.querySelectorAll('[data-tel]').forEach((a) => { a.href = 'tel:' + TEL.replace(/ /g, ''); a.textContent = TEL; });
  const toast = document.querySelector('.toast'); let tt;
  const say = (t) => { toast.textContent = t; toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-on'), 2600); };
  document.querySelectorAll('[data-copy-email]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(MAIL); say('Email copied to your clipboard.'); window.forgeTrack('copy-email'); } catch (e) { say(MAIL); }
  }));
  const since = document.querySelector('[data-since]');
  if (since) { const n = new Date().getFullYear() - +since.dataset.since; const W = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve']; since.textContent = W[n] || String(n); }
})();

/* The heat bead on the bar's lower edge travels with the scroll. Browsers that can tie an animation to the scroll
   do it in CSS with no script; for the others the page height is measured only when it changes, never per frame. */
(() => {
  if (CSS.supports('animation-timeline: scroll()')) return;
  const nav = document.querySelector('.nav'); let q = false, max = 1;
  const measure = () => { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  const set = () => { q = false; nav.style.setProperty('--sp', Math.min(1, scrollY / max).toFixed(4)); };
  new ResizeObserver(() => { measure(); set(); }).observe(document.body);
  addEventListener('resize', measure);
  addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(set); } }, { passive: true });
  measure(); set();
})();

/* Scroll reveals: added only when motion is on; each thing reveals once */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('has-motion') || !('IntersectionObserver' in window)) return;
  // each heading line gets its own slot to rise out of (split at the <br>s; a long heading is one line that wraps)
  document.querySelectorAll('[data-heat]').forEach((h) => {
    h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((part, l) => '<span class="ln" style="--l:' + l + '"><span>' + part + '</span></span>').join('');
  });
  root.classList.add('reveal-on');
  // A label starts fully clipped away, and a fully clipped element never reports that it is on screen,
  // so its parent is watched for it (stand-ins: watched element -> the elements it reveals).
  const stand = new Map();
  const io = new IntersectionObserver((en) => en.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    (stand.get(e.target) || [e.target]).forEach((el) => {
      el.classList.add('is-in');
      if (el.hasAttribute('data-heat')) setTimeout(() => el.classList.add('is-done'), 2700);
    });
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-heat], [data-rise], [data-reveal], [data-in], .card, .rows').forEach((el) => {
    if (!el.matches('.kicker[data-rise]')) { io.observe(el); return; }
    const p = el.parentElement;
    if (!stand.has(p)) { stand.set(p, p.matches('[data-heat], [data-rise], [data-reveal], [data-in]') ? [p] : []); io.observe(p); }
    stand.get(p).push(el);
  });
})();

/* The phone menu */
(() => {
  const btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu'), root = document.documentElement;
  if (!btn || !menu) return;
  menu.inert = true;
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    menu.classList.toggle('is-open', open); menu.inert = !open; root.classList.toggle('menu-open', open);
    if (open) setTimeout(() => menu.querySelector('nav a').focus({ preventScroll: true }), 350); else btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('nav a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') set(false); });
  matchMedia('(min-width: 821px)').addEventListener('change', (m) => { if (m.matches) set(false); });
})();

/* The viewer: pictures marked data-zoom open larger; the arrows step through every such picture on the page */
(() => {
  const items = [...document.querySelectorAll('[data-zoom]')];
  if (!items.length || !('HTMLDialogElement' in window)) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'viewer'; dlg.setAttribute('aria-label', 'Picture viewer');
  dlg.innerHTML = '<div class="viewer-top"><span class="viewer-count"></span><button type="button" class="viewer-close" aria-label="Close">✕</button></div>'
    + '<div class="viewer-stage"><img alt=""></div>'
    + '<div class="viewer-bottom"><button type="button" class="viewer-prev" aria-label="Previous picture">←</button><span class="viewer-title"></span><button type="button" class="viewer-next" aria-label="Next picture">→</button></div>';
  document.body.appendChild(dlg);
  const img = dlg.querySelector('img'), count = dlg.querySelector('.viewer-count'), title = dlg.querySelector('.viewer-title');
  let at = 0;
  const show = (i) => {
    at = (i + items.length) % items.length;
    const src = items[at].querySelector('img');
    img.src = src.currentSrc || src.src; img.alt = src.alt;
    title.textContent = items[at].dataset.title || src.alt;
    count.textContent = (at + 1) + ' / ' + items.length;
  };
  const open = (i) => { show(i); dlg.showModal(); document.documentElement.classList.add('viewer-open'); };
  dlg.addEventListener('close', () => document.documentElement.classList.remove('viewer-open'));
  items.forEach((el, i) => {
    el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.setAttribute('aria-label', 'Open larger: ' + (el.dataset.title || el.querySelector('img').alt));
    el.addEventListener('click', () => { if (!el.closest('.is-dragging')) open(i); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
  });
  dlg.querySelector('.viewer-close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.viewer-prev').addEventListener('click', () => show(at - 1));
  dlg.querySelector('.viewer-next').addEventListener('click', () => show(at + 1));
  dlg.querySelector('.viewer-stage').addEventListener('click', (e) => { if (e.target !== img) dlg.close(); });
  dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
})();

/* The forge plate: the dot grid behind every page, with slow pools of light drifting under it (pure CSS) */
(() => {
  const plate = document.createElement('div');
  plate.className = 'plate'; plate.setAttribute('aria-hidden', 'true');
  plate.innerHTML = '<i></i><i></i><i></i>';
  document.body.prepend(plate);
  // the pools pause while the page scrolls and drift on a moment after it stops
  let t = 0;
  addEventListener('scroll', () => {
    if (!t) plate.classList.add('is-scrolling');
    clearTimeout(t); t = setTimeout(() => { plate.classList.remove('is-scrolling'); t = 0; }, 260);
  }, { passive: true });
})();

/* Seasons (Doomsday, then Christmas): the season's glass mark and tab icon. Originally the page opened in the FORGE
   golds and turned to the season's colours; since 2026-11-30 every season opens in its colours at once.
   The first page of a visit turns slowly (after data-green-delay ms, set by the page; quicker for returning visitors);
   later pages in the same visit open green at once. A 'forge:green' event lets the page join in (the home hero). */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('season')) return;
  // each season has its own glass mark in the nav and its own tab icon (Doomsday: green glass; Christmas: ruby glass)
  const XMAS = root.classList.contains('theme-xmas');
  const MARK = XMAS ? 'assets/img/season/forge-xmas-mark-96.webp' : 'assets/img/season/forge-doomsday-mark-96.webp';
  const ICON = XMAS ? 'assets/img/season/forge-xmas-icon-64.png' : 'assets/img/season/forge-doomsday-icon-64.png';
  document.querySelectorAll('.brand').forEach((b) => {
    const g = new Image(); g.className = 'glass-mark'; g.alt = ''; g.width = 30; g.height = 25;
    g.src = FORGE_BASE + MARK; b.prepend(g);
  });
  const turn = () => {
    root.classList.add('is-green');
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) { icon.type = 'image/png'; icon.href = FORGE_BASE + ICON; }
    try { sessionStorage.setItem('forge-green', '1'); } catch (e) { /* every page turns slowly instead */ }
    dispatchEvent(new Event('forge:green'));
  };
  let done = false;
  try { done = !!sessionStorage.getItem('forge-green'); } catch (e) {}
  // since 2026-11-30 the season opens green on every page (the head script already set it); the slow turn below is kept for later seasons
  if (done || !root.classList.contains('has-motion') || root.classList.contains('green-now')) { root.classList.add('green-now'); turn(); return; }
  const wait = +(root.dataset.greenDelay || 1400) * (root.classList.contains('intro-quick') ? 0.6 : 1);
  setTimeout(turn, wait);
})();

/* Christmas season: soft snow falls from just under the nav on every page. Four kinds, so no two look alike: tiny
   sharp specks, soft uneven flakes, small clumps, and a few slowly turning crystals of two designs. Each falls at its
   own size, speed and sway (transform and opacity only, plain numbers, so it all runs off the main thread). */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('theme-xmas') || !root.classList.contains('has-motion')) return;
  const r = (i, k) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1;
  const N = innerWidth < 700 ? 22 : 38;
  let h = '';
  for (let i = 0; i < N; i++) {
    const depth = r(i, 1);                                   // 0 = far (small, slow, faint), 1 = near (bigger, quicker, softer)
    const k = r(i, 2), kind = k < .38 ? 'fl-speck' : k < .74 ? 'fl-soft' : k < .9 ? 'fl-clump' : (r(i, 3) < .5 ? 'fl-crystal' : 'fl-crystal v2');
    const size = kind === 'fl-speck' ? 1.2 + depth * 1.8 : kind === 'fl-soft' ? 3 + depth * 6 : kind === 'fl-clump' ? 5 + depth * 5 : 6 + depth * 5;
    const op = (kind === 'fl-soft' ? .45 : .6) + r(i, 4) * .3 - depth * .15;
    const dur = 22 - depth * 11 + r(i, 5) * 4, sway = 18 + depth * 46;
    const a = Math.round((r(i, 6) - .5) * 2 * sway), b = Math.round((r(i, 7) - .5) * 2 * sway), c = Math.round((r(i, 8) - .5) * 2 * sway), e = Math.round((r(i, 9) - .5) * 2 * sway);
    h += '<i style="left:' + (r(i, 10) * 100).toFixed(1) + '%" data-f="' + [dur.toFixed(1), (r(i, 11) * dur).toFixed(1), a, b, c, e].join(',') + '">' +
      '<b class="' + kind + '" style="--s:' + size.toFixed(1) + 'px;--o:' + Math.max(.25, Math.min(.9, op)).toFixed(2) + ';--sp:' + (9 + r(i, 12) * 12).toFixed(1) + 's"></b></i>';
  }
  const layer = document.createElement('div');
  layer.className = 'snowfall'; layer.setAttribute('aria-hidden', 'true'); layer.innerHTML = h;
  document.body.appendChild(layer);
  // each flake's fall, in plain numbers (as stylesheet animations reading custom properties they ran on the main thread)
  layer.querySelectorAll('i').forEach((el) => {
    const [d, dl, a, b, c, e] = el.dataset.f.split(',').map(Number);
    el.animate([
      { transform: 'translate3d(0, 0, 0)', opacity: 0 }, { opacity: 1, offset: .06 },
      { transform: 'translate3d(' + a + 'px, 25vh, 0)', offset: .25 }, { transform: 'translate3d(' + b + 'px, 50vh, 0)', offset: .5 },
      { transform: 'translate3d(' + c + 'px, 75vh, 0)', offset: .75 }, { opacity: 1, offset: .94 },
      { transform: 'translate3d(' + e + 'px, 102vh, 0)', opacity: 0 }], { duration: d * 1000, delay: -dl * 1000, iterations: Infinity, easing: 'ease-in-out' });
  });
})();
