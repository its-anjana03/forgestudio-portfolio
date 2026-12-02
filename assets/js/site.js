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
    img.src = src.closest('picture') ? src.src : src.currentSrc || src.src;   // (the viewer always shows the full-size poster) img.alt = src.alt;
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
  // each season has its own glass mark in the nav and its own tab icon (Doomsday: green glass; Christmas: ruby glass).
  // The New Year keeps FORGE's own gold mark and icon: its artwork's mark is the gold FORGE mark itself.
  const XMAS = root.classList.contains('theme-xmas'), NY = root.classList.contains('theme-ny');
  const MARK = XMAS ? 'assets/img/season/forge-xmas-mark-96.webp' : 'assets/img/season/forge-doomsday-mark-96.webp';
  const ICON = XMAS ? 'assets/img/season/forge-xmas-icon-64.png' : 'assets/img/season/forge-doomsday-icon-64.png';
  if (!NY) document.querySelectorAll('.brand').forEach((b) => {
    const g = new Image(); g.className = 'glass-mark'; g.alt = ''; g.width = 30; g.height = 25;
    g.src = FORGE_BASE + MARK; b.prepend(g);
  });
  const turn = () => {
    root.classList.add('is-green');
    const icon = document.querySelector('link[rel="icon"]');
    if (icon && !NY) { icon.type = 'image/png'; icon.href = FORGE_BASE + ICON; }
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

