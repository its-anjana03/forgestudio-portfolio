// Reads each piece in the home page's depth gallery and prints its palette: the colour that fills most of it, the
// strongest accent, and a second accent, with HEX / RGB / CMYK for the colour chip. node tools/palettes.cjs
const path = require('path');
const sharp = require(path.join(__dirname, 'node_modules', 'sharp'));
const ROOT = path.resolve(__dirname, '..');
const PIECES = [
  'foundry/img/movies/jana-nayagan/jana-nayagan-roaring.webp',
  'foundry/img/movies/john-wick/john-wick-main-01.webp',
  'foundry/img/movies/oppenheimer/oppenheimer-main-01.webp',
  'foundry/img/concepts/concept-whale-dance.webp',
  'foundry/img/movies/kalki/kalki-main-01.webp',
  'foundry/img/concepts/concept-rolex-day-date.webp',
  'assets/img/avengers-doomsday/avengers-doomsday-v2.webp',
];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const cmyk = ([r, g, b]) => { const R = r / 255, G = g / 255, B = b / 255, k = 1 - Math.max(R, G, B); if (k >= 1) return [0, 0, 0, 100];
  return [(1 - R - k) / (1 - k), (1 - G - k) / (1 - k), (1 - B - k) / (1 - k), k].map((v) => Math.round(v * 100)); };
function hsv([r, g, b]) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255]; }
(async () => {
  const out = [];
  for (const f of PIECES) {
    const { data, info } = await sharp(path.join(ROOT, f)).resize(48, 72, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const bins = new Map();
    for (let i = 0; i < data.length; i += 3) {
      const c = [data[i], data[i + 1], data[i + 2]], [h, s, v] = hsv(c);
      const key = Math.round(h / 24) + ':' + Math.round(s * 3) + ':' + Math.round(v * 3);
      const b = bins.get(key) || { n: 0, r: 0, g: 0, b: 0, s: 0, v: 0, h };
      b.n++; b.r += c[0]; b.g += c[1]; b.b += c[2]; b.s += s; b.v += v; bins.set(key, b);
    }
    const list = [...bins.values()].map((b) => ({ n: b.n, c: [b.r / b.n, b.g / b.n, b.b / b.n], s: b.s / b.n, v: b.v / b.n, h: b.h }));
    const body = list.slice().sort((a, b) => b.n - a.n)[0];
    // accents: vivid and not too dark, weighted by how much of the picture they cover
    const vivid = list.filter((b) => b.v > 0.3 && b.s > 0.22).sort((a, b) => b.n * b.s * b.v - a.n * a.s * a.v);
    const a1 = vivid[0] || body, a2 = vivid.find((b) => Math.min(Math.abs(b.h - a1.h), 360 - Math.abs(b.h - a1.h)) > 40) || vivid[1] || a1;
    out.push({ file: f, body: hex(body.c), accent: hex(a1.c), accent2: hex(a2.c), rgb: a1.c.map(Math.round).join(', '), cmyk: cmyk(a1.c).join(', ') });
  }
  console.log(JSON.stringify(out, null, 1));
})();
