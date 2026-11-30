/* FORGE Studio · the portrait burns through its glass
   The About portrait waits behind a pane of smoked glass. When it scrolls into view the glass catches at one point
   and a hole burns outward: a ragged ring with a bright beading thread, a narrow ember zone and a thin torn rim of
   char, the glass warming and scorching just ahead of it, and burned flakes thrown off that glow, cool and drift.
   The photo, sharp, shows through the hole until it fills the frame; then the canvas is removed.

   Cost: one WebGL pass for about four seconds, on the graphics chip. The noise is baked once into a texture,
   and pixels far from the edge return the glass or the photo without doing the fire's work.
   The burning edge (NOISE, EDGE) comes from the paper-cinder-transition skill (KIBORI's own GLSL).

   Without WebGL 2 with float render targets, or with motion off, the portrait keeps the plain reveal. */
(() => {
  const root = document.documentElement;
  const fig = document.querySelector('.portrait');
  if (!fig || !root.classList.contains('has-motion') || !('IntersectionObserver' in window)) return;
  const frame = fig.querySelector('.portrait-frame'), photo = frame && frame.querySelector('img');
  if (!photo) return;

  const NOISE = String.raw`  vec2 hash2(vec2 p){
    p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)));
    return fract(sin(p)*43758.5453123)*2.0-1.0;
  }
  vec3 hash3(vec3 p){
    p = vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));
    return fract(sin(p)*43758.5453123)*2.0-1.0;
  }
  float hash1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
  float gnoise(vec2 x){
    vec2 p = floor(x), w = fract(x);
    vec2 u = w*w*w*(w*(w*6.0-15.0)+10.0);
    float a = dot(hash2(p+vec2(0,0)), w-vec2(0,0));
    float b = dot(hash2(p+vec2(1,0)), w-vec2(1,0));
    float c = dot(hash2(p+vec2(0,1)), w-vec2(0,1));
    float d = dot(hash2(p+vec2(1,1)), w-vec2(1,1));
    return mix(mix(a,b,u.x), mix(c,d,u.x), u.y)*0.7+0.5;
  }
  float gnoise3(vec3 x){
    vec3 p = floor(x), w = fract(x);
    vec3 u = w*w*w*(w*(w*6.0-15.0)+10.0);
    float n = 0.0;
    for(int k=0;k<2;k++)for(int j=0;j<2;j++)for(int i=0;i<2;i++){
      vec3 o = vec3(float(i),float(j),float(k));
      float wgt = mix(1.0-u.x,u.x,o.x)*mix(1.0-u.y,u.y,o.y)*mix(1.0-u.z,u.z,o.z);
      n += wgt * dot(hash3(p+o), w-o);
    }
    return n*0.8+0.5;
  }
  float fbm(vec2 p, int oct){
    float s=0.0,a=0.5,n=0.0;
    for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*gnoise(p); n+=a; p=p*2.03+11.7; a*=0.5; }
    return s/max(n,1e-4);
  }
  float fbm3(vec3 p, int oct){
    float s=0.0,a=0.5,n=0.0;
    for(int i=0;i<6;i++){ if(i>=oct) break; s+=a*gnoise3(p); n+=a; p=p*2.07+7.3; a*=0.5; }
    return s/max(n,1e-4);
  }
  float ridged3(vec3 p, int oct){
    float s=0.0,a=0.5,n=0.0;
    for(int i=0;i<6;i++){ if(i>=oct) break;
      s+=a*(1.0-abs(gnoise3(p)*2.0-1.0)); n+=a; p=p*2.11+5.7; a*=0.5; }
    return s/max(n,1e-4);
  }
  float ridged(vec2 p, int oct){
    float s=0.0,a=0.5,n=0.0;
    for(int i=0;i<8;i++){ if(i>=oct) break; s+=a*(1.0-abs(gnoise(p)*2.0-1.0)); n+=a; p=p*2.11+5.3; a*=0.5; }
    return s/max(n,1e-4);
  }
`;
  const EDGE = String.raw`    /* ---- The burning edge: one look for the loader's ring, the intro and
       every burn (the page's burn pass reads this same text). It is drawn in
       CSS pixels: xc is the distance to the front (+ ahead of it, - burnt), g
       the paper's own coordinates, so the grain, the embers and the splits
       stay put on the paper while the front passes over them, and aa is a
       device pixel in CSS px, so every hard edge is crisp to the pixel.
       wht: how wide it burns here (0.3-2.6, it swells and pinches), how hot
       (0-1, high only in a few stretches), a scale on the whole band (1;
       less on a ring still small, which must stay a rim with black inside
       it, never a glowing disc), and how alive (0.15-1: some stretches all
       but out), each wandering along the edge and over time. ---- */
    /* the loader's ring is drawn at about two-thirds size while the page
       loads, and opens out to full size over the intro's first stretch;
       the loader and the intro both draw it through this, so the hand-off
       is the same ring at the same size */
    float kbScale(float u){ return mix(0.67, 1.0, smoothstep(0.335, 0.55, u)); }
    float kbGrad(float f, float pxH, float nominal){
    #ifdef KB_NO_DERIV
      return nominal;
    #else
      return clamp(length(vec2(dFdx(f), dFdy(f)))*pxH, 0.35*nominal, 3.0*nominal);
    #endif
    }
    /* distance in pixels to where v crosses zero: a line drawn this way is
       a pixel wide wherever it runs, never a soft blotch */
    float kbLinePx(float v, float nominalPerPx){
    #ifdef KB_NO_DERIV
      return abs(v)/nominalPerPx;
    #else
      return abs(v)/max(length(vec2(dFdx(v), dFdy(v))), 0.25*nominalPerPx);
    #endif
    }
    vec4 kbEdgeWHT(vec2 e, float t){
      /* one slow field decides what each stretch is doing, so the edge never
         reads as a stroke: some arcs burn wide and hot, others narrow and
         dull, and some are all but out; it drifts slowly as it burns */
      float b = fbm(e*2.6 + vec2(t*0.24, -t*0.17) + 13.0, 3);
      float life = 0.03 + 0.97*smoothstep(0.42, 0.60, b);
      float w = (0.20 + 2.60*smoothstep(0.40, 0.66, b + 0.14*(gnoise(e*6.0 + vec2(t*0.70, 1.0)) - 0.5)))
              * (0.80 + 0.40*gnoise(e*1.6 + vec2(t*0.95, 3.0)));
      float hn = gnoise(e*4.1 + 31.0 + vec2(0.0, -t*0.08));
      float h = smoothstep(0.55, 0.80, b + 0.35*(hn - 0.5))*(0.75 + 0.25*sin(t*2.1 + hn*9.0));
      return vec4(w, h, 1.0, life);
    }
    /* hashes and a value noise with no sin in them, for the pixel-sized
       grain (fixed on the paper, so it never swims) */
    float kbHash(vec2 p){ vec3 q = fract(p.xyx*0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    vec2 kbHash2(vec2 p){ vec3 q = fract(p.xyx*vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz)*q.zy); }
    float kbVN(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f);
      return mix(mix(kbHash(i), kbHash(i + vec2(1.0, 0.0)), f.x), mix(kbHash(i + vec2(0.0, 1.0)), kbHash(i + vec2(1.0, 1.0)), f.x), f.y); }
    /* The page's burn pass has its noise baked (KB_BAKED), made once at
       load: a tileable texture of fbm and ridged of three octaves, one
       gradient octave and ridged of two on a 16-cell period, so an octave stack costs a
       texture tap (the lines take it; the ring keeps its own noise, so it
       stays the loader's ring); and kbHash's own values for 2048 x 2048
       cells round the origin, which give kbVN exactly — the same grain as
       the loader's, in one tap: filtered between cell centres, at the
       smoothstep of the fraction */
    #ifdef KB_BAKED
    uniform sampler2D uKbN;
    float kbFbmT(vec2 x){ return texture2D(uKbN, x*0.0625).r; }
    float kbRidT(vec2 x){ return texture2D(uKbN, x*0.0625).g; }
    float kbGnT(vec2 x){ return texture2D(uKbN, x*0.0625).b; }
    float kbRid2T(vec2 x){ return texture2D(uKbN, x*0.0625).a; }   /* ridged, two octaves */
    float kbV(vec2 x){ return kbVN(x); }
    #define KBGN(x) kbGnT(x)
    #define KBFBM(x) kbFbmT(x)
    #define KBRID(x) kbRidT(x)
    /* a line's width, heat and life, as kbEdgeWHT but off the baked noise */
    vec4 kbEdgeWHTb(vec2 e, float t){
      float b = kbFbmT(e*2.6 + vec2(t*0.24, -t*0.17) + 13.0);
      float life = 0.03 + 0.97*smoothstep(0.42, 0.60, b);
      float w = (0.20 + 2.60*smoothstep(0.40, 0.66, b + 0.14*(kbGnT(e*6.0 + vec2(t*0.70, 1.0)) - 0.5)))
              * (0.80 + 0.40*kbGnT(e*1.6 + vec2(t*0.95, 3.0)));
      float hn = kbGnT(e*4.1 + 31.0 + vec2(0.0, -t*0.08));
      float h = smoothstep(0.55, 0.80, b + 0.35*(hn - 0.5))*(0.75 + 0.25*sin(t*2.1 + hn*9.0));
      return vec4(w, h, 1.0, life);
    }
    #else
    float kbV(vec2 x){ return kbVN(x); }
    #define KBGN(x) gnoise(x)
    #define KBFBM(x) fbm(x, 2)
    #define KBRID(x) ridged(x, 3)
    #endif
    /* coverage of v > 0 over w, the change in v across a device pixel,
       worked out from v's own scale rather than taken with derivatives:
       the page skips whole regions before these run, and a derivative
       taken past such a branch came back as 2x2 blocks — stair-steps and
       loose flecks along the skipped region's edge */
    float kbAA(float v, float w){ return clamp(0.5 + v/max(w, 1e-5), 0.0, 1.0); }
    /* the ember zone's width, px: 12-66 on a line, wide where it burns hot,
       narrow where it is dying, and on a small ring never under 3.5-7 px
       (as wide as it burns there): thinner, the rim read as a drawn outline,
       and even, as a drawn 'o' */
    float kbZoneW(vec4 wht){ return max((18.0 + 20.0*min(wht.x, 2.6))*wht.z*(0.55 + 0.45*wht.w), 3.5 + 3.5*smoothstep(0.3, 2.0, wht.x)); }
    /* The ember ramp every colour of the fire keeps to, before the tone
       curve: deep red, red-orange, orange, warm yellow-orange; nothing on it
       is pale or grey (the old yellow went cream at full heat and khaki when
       dimmed), and nothing is bright enough to bloom, so the flame keeps a
       hard edge on the frame ahead of it. A dim stretch goes down the ramp,
       never just darker. */
    vec3 kbRamp(float h){
      vec3 c = mix(vec3(0.11, 0.006, 0.0007), vec3(0.34, 0.032, 0.0025), smoothstep(0.00, 0.33, h));
      c = mix(c, vec3(0.90, 0.13, 0.012), smoothstep(0.33, 0.66, h));
      return mix(c, vec3(1.13, 0.30, 0.036), smoothstep(0.66, 1.00, h));
    }
    /* where the ember zone ends: its lip, W px back, torn */
    float kbLipD(float W, vec2 g){
      vec2 gr = mat2(0.80, -0.60, 0.60, 0.80)*g;
      return W*(0.78 + 0.30*kbV(gr*0.035 + 6.0)) + 1.5*(kbV(gr*0.22 + 1.0) - 0.5);
    }
    /* The front, as the footer's paper burns: a bright thread of ember that
       beads and pinches along its length (an even stroke read as neon), gold
       where it runs hot and dull red where it is nearly out, with a tight
       glow a few px round it; behind it the ember zone, packed solid and
       graded smoothly by its heat — yellow at the front, orange, deep red
       at a crisp torn lip, the hot stretches carrying the yellow further
       back (hard steps read as a poster). All of it alive: heat pulses run
       along it both ways and roll back through the zone, patches flicker,
       the beads drift. sA runs along the edge, px. */
    vec3 kbFlame(float xc, float xb, float sA, vec4 wht, vec2 g, float t, float aa){
      float hot = wht.y, life = wht.w, dist = max(-xc, 0.0);
      float W = kbZoneW(wht);
      float behind = clamp(0.5 - xc/aa, 0.0, 1.0);          /* burnt, to the pixel */
      float run = 0.5*kbV(vec2(sA*0.018 - t*1.30, 2.0)) + 0.5*kbV(vec2(sA*0.027 + t*1.70, 5.0));
      float flk = kbV(vec2(sA*0.110, t*7.0) + 3.0);
      float roll = kbV(vec2(sA*0.060, dist*0.090 - t*2.6) + 11.0);
      float heat = clamp(0.30 + 0.55*hot + 0.50*(run - 0.5) + 0.22*(flk - 0.5), 0.0, 1.0)*(0.30 + 0.70*life);
      float bead = 0.50 + 1.00*kbV(vec2(sA*0.085 - t*0.8, 7.0));
      float wc = max(0.7, (0.9 + 2.6*heat)*bead*min(1.0, wht.z*2.5));   /* the thread, ~1-5 px */
      float core = behind*exp(-dist/wc) + (1.0 - behind)*exp(-max(xc, 0.0)/0.35)*0.35;
      float glow = exp(-abs(xc + 0.5*wc)/(2.0 + 2.8*heat))*heat*min(1.0, wht.z*2.0);
      float k = dist/W;
      vec2 gr = mat2(0.80, -0.60, 0.60, 0.80)*g, ga = mat2(0.94, 0.34, -0.34, 0.94)*g;
      float gT = kbV(g*0.045 + vec2(t*0.90, -t*0.50));
      /* a few holes drawn out along the grain, drifting */
      float cl = kbV(ga*vec2(0.12, 0.42) + vec2(t*0.5, -t*0.8) + 4.0)*0.6 + kbV(gr*0.50 + 9.0)*0.4;
      float lit = kbAA(cl - (0.10 + 0.40*k*k + 0.12*(0.5 - life)), 0.45*aa)*behind;
      lit *= kbAA(kbLipD(W, g) - dist, aa);
      float tau = clamp(1.0 - k*(1.05 - 0.40*hot) + 0.22*(gT - 0.5) + 0.34*(run - 0.5) + 0.24*(roll - 0.5) + 0.12*(flk - 0.5) - 0.30*(1.0 - life), 0.0, 1.0);
      vec3 ember = mix(vec3(0.34, 0.022, 0.003), vec3(0.86, 0.20, 0.024), smoothstep(0.05, 0.42, tau));
      ember = mix(ember, vec3(1.02, 0.38, 0.055), smoothstep(0.42, 0.76, tau));
      ember = mix(ember, vec3(1.10, 0.64, 0.17), smoothstep(0.86, 1.0, tau)*(0.30 + 0.70*hot));
      float band = lit*(0.20 + 0.82*tau*tau)*(1.0 + mix(0.16, 0.50, k)*(kbV(gr*0.60) - 0.5))*(0.35 + 0.65*life);
      vec3 coreC = mix(vec3(1.40, 0.56, 0.09), vec3(1.85, 1.02, 0.30), heat);
      coreC = mix(vec3(0.38, 0.05, 0.008), coreC, smoothstep(0.06, 0.55, life));
      return coreC*core + ember*band + vec3(0.95, 0.20, 0.022)*glow*0.60;
    }
    /* the char's crust behind the lip: 3-6 px of it, hard and flaky, before
       the black: rgb its colour, a its cover */
    vec4 kbCrust(float xc, float sA, vec4 wht, vec2 g, float aa){
      float dist = max(-xc, 0.0), W = kbZoneW(wht), lipD = kbLipD(W, g);
      float cw = 3.0 + 3.0*kbV(vec2(sA*0.12, 1.7));
      float cov = kbAA(dist - lipD, aa)*kbAA(lipD + cw - dist, aa);
      float flake = kbAA(kbV(g*0.55 + 2.0) - 0.52, 0.30*aa);
      return vec4(mix(vec3(0.0030, 0.0022, 0.0016), vec3(0.022, 0.016, 0.011), flake), cov);
    }
    /* the char: near black with a fibrous grain, and, where it lies behind a
       burning line, a dim ash-grey mottling and flecks drawn out along the
       grain (ash 1); the loader's hole is quiet char with neither (ash 0) */
    vec3 kbCharCol(vec2 g, float ash){
      vec2 gr = mat2(0.80, -0.60, 0.60, 0.80)*g;
      float f = 0.55*kbV(gr*0.85 + 3.1) + 0.45*kbV(vec2(g.x*0.22 + g.y*0.10, g.y*0.95 - g.x*0.35) + 7.7);
      vec3 c = vec3(0.0085, 0.0062, 0.0048)*(0.60 + 0.80*f);   /* sumi charcoal, as the footer's */
      if (ash <= 0.0) return c;
      vec2 ga = mat2(0.94, 0.34, -0.34, 0.94)*g;
      float mott = kbV(g*0.09 + 6.0)*0.6 + kbV(gr*0.33 + 2.0)*0.4;
      float fl = kbAA(kbV(ga*vec2(0.17, 0.60) + 11.0) - 0.80, 0.30)*smoothstep(0.45, 0.70, kbV(g*0.045 + 2.0));
      return c + (vec3(0.010, 0.0085, 0.0068)*smoothstep(0.50, 0.90, mott) + vec3(0.010, 0.0085, 0.007)*fl*(0.35 + 0.85*kbV(g*0.21 + 5.0)))*ash;
    }
    /* the char burning through, never a flat slab: pores open in it as it
       ages (a: 0 at the ember zone's lip, 1 at its far edge), ragged, down
       to whatever lies beneath (no glowing rims: round the pores they
       joined into one drawn line along the edge); they open while you
       watch, as the fire moves on and in their own slow breathing. Its cover */
    float kbPores(vec2 g, float a, float t, float aa){
      vec2 gr = mat2(0.80, -0.60, 0.60, 0.80)*g;
      float n = 0.50*kbV(gr*0.060 + 21.0) + 0.32*kbV(g*0.17 + 4.0) + 0.18*kbV(gr*0.46 + 8.0);
      float thr = -0.12 + 0.95*a + 0.16*(kbV(g*0.022 + vec2(t*0.45, -t*0.30) + 2.0) - 0.5);
      float v = n - thr, w = 0.08*aa;
      return kbAA(v, w);
    }
    /* the char's far edge, a noise along the edge only (a 2-D noise cut
       loose islands of char that floated on the new frame): a line's, by
       its height, px */
    float kbEdgeNLine(float s){
      return 0.60*kbV(vec2(s*0.026, 3.1)) + 0.40*(1.0 - abs(2.0*kbV(vec2(s*0.072, 7.3)) - 1.0));
    }
    /* a ring's, round it: noise on a circle, so it closes on itself */
    float kbEdgeNRing(vec2 dir){
      return 0.60*kbV(dir*6.0 + 3.1) + 0.40*(1.0 - abs(2.0*kbV(dir*17.0 + 7.3) - 1.0));
    }
    /* how charred: from the front, through the ember zone, then a band of
       char bedW px more (as its edge noise n says), to the char's own torn
       edge, a pixel wide. xb is the distance to the broad front at its
       nominal slope, smooth and never blowing up where the field runs flat
       (the true slope, constant over each 2x2 block, stair-stepped the edge
       and opened holes in the char there), and the fine terms move the
       front off it by at most fs px: the far edge is taken from it, so no
       island of char is ever cut loose; and it always covers the embers */
    float kbBed(float xc, float xb, float fs, float n, float zoneW, float bedW, float aa, vec2 g){
      /* and a tear of a few px on it, at two scales, together gentler than
         the front's own slope, so it frays without cutting a piece loose */
      vec2 gt = mat2(0.80, -0.60, 0.60, 0.80)*g;
      float edge = zoneW + fs + bedW*(0.35 + 1.10*n) + 8.0*(kbV(gt*0.08 + 4.0) - 0.5) + 3.0*(kbV(gt*0.25 + 9.0) - 0.5);
      return clamp(0.5 - xc/aa, 0.0, 1.0)*max(kbAA(edge + min(xb, 0.0), aa), kbAA(zoneW*1.12 + 3.0 + xc, aa));
    }
    /* what still glows in the char just behind the ember zone: thin grain
       drawn out along its fibres, each thread at its own brightness,
       cooling and thinning within 20-40 px (patches read as leopard spots) */
    vec3 kbCharGlow(float xc, vec2 g, vec4 wht, float aa, float t, float specks){
      float dist = -xc, W = kbZoneW(wht);
      if (dist < 0.85*W || dist > W + 40.0) return vec3(0.0);
      vec2 ga = mat2(0.94, 0.34, -0.34, 0.94)*g;
      float fade = exp(-max(dist - 0.92*W, 0.0)/11.0)*smoothstep(0.85*W, 0.98*W, dist);
      float thread = kbV(ga*vec2(0.075, 0.75) + 17.0);
      float st = kbAA(thread - 0.78 + 0.08*fade, 0.10*aa)*smoothstep(0.45, 0.65, kbV(ga*vec2(0.03, 0.10) + 3.0));
      float br = (0.30 + 0.70*kbV(ga*vec2(0.025, 0.22) + vec2(t*0.8, -t*0.5) + 9.0))*(0.60 + 0.40*kbV(ga*vec2(0.05, 0.3) + vec2(0.0, t*4.0) + 23.0));
      return kbRamp(0.12 + 0.45*fade)*st*fade*br*(0.35 + 0.65*wht.w);
    }`;

  const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\nout vec4 fragColor;\n#define texture2D texture\n';
  const VS = '#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';

  const BAKE = HEAD + NOISE + String.raw`
in vec2 vUv;
float gnP(vec2 x, float per, vec2 off){
  vec2 i = floor(x), w = fract(x), u = w*w*w*(w*(w*6.0 - 15.0) + 10.0);
  vec2 i0 = mod(i, per) + off, i1 = mod(i + 1.0, per) + off;
  float a = dot(hash2(i0), w), b = dot(hash2(vec2(i1.x, i0.y)), w - vec2(1.0, 0.0));
  float c = dot(hash2(vec2(i0.x, i1.y)), w - vec2(0.0, 1.0)), d = dot(hash2(i1), w - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)*0.7 + 0.5;
}
float fbmP(vec2 x, float per, vec2 off){
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 3; i++){ s += a*gnP(x, per, off + float(i)*17.0); n += a; x *= 2.0; per *= 2.0; a *= 0.5; }
  return s/n;
}
float ridP(vec2 x, float per, vec2 off, int oct){
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < 3; i++){ if (i >= oct) break; s += a*(1.0 - abs(gnP(x, per, off + float(i)*23.0)*2.0 - 1.0)); n += a; x *= 2.0; per *= 2.0; a *= 0.5; }
  return s/n;
}
void main(){
  vec2 x = vUv*16.0;
  fragColor = vec4(fbmP(x, 16.0, vec2(0.0)), ridP(x, 16.0, vec2(301.0, 17.0), 3), gnP(x, 16.0, vec2(57.0, 211.0)), ridP(x, 16.0, vec2(113.0, 419.0), 2));
}`;

  /* The pass: a hole catches at one point of the glass and burns outward. Its edge is a ragged ring: a bright
     beading thread, a narrow ember zone and a thin torn rim of char, a warm glow and scorch on the glass just
     ahead of it, and burned flakes thrown off it that glow, cool to char and drift up. The photo shows inside. */
  const COMP = HEAD + NOISE + '#define KB_BAKED\n' + EDGE + String.raw`
in vec2 vUv;
uniform sampler2D uPhoto;
uniform float uTime, uSeed, uPxS, uLod, uProg, uRmax, uDur;
uniform vec2 uSize, uOrigin;   // frame in css px; where it caught, in uv (y up)
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
/* an explicit level: past the early returns the GPU cannot work one out, and guessed wrong in a dashed line */
vec3 photoAt(vec2 uv){ return lin(textureLod(uPhoto, uv, uLod).rgb); }
/* the smoked glass: the photo far out of focus, dark and warm, a fine frost, a gloss across the upper left */
vec3 glassAt(vec2 uv){
  vec3 b = lin(textureLod(uPhoto, uv, 5.0).rgb)*0.55 + lin(textureLod(uPhoto, uv, 6.5).rgb)*0.45;
  vec3 c = b*0.16 + vec3(0.0105, 0.0072, 0.0046);
  float gloss = smoothstep(0.62, 0.0, uv.x*0.85 + (1.0 - uv.y)*0.55);
  c += vec3(1.0, 0.80, 0.56)*0.022*gloss;
  c *= 0.90 + 0.20*kbHash(floor(gl_FragCoord.xy*0.5));
  return c;
}
vec3 enc(vec3 c){
  c = max(c, 0.0);
  c = mix(c, 0.8 + 0.2*(1.0 - exp(-(c - 0.8)/0.2)), step(0.8, c));   /* a soft shoulder for the fire only; the photo stays exact */
  return pow(c, vec3(1.0/2.2));
}
float growth(float f){ return f*f*(3.0 - 2.0*f); }   /* the same curve as the page script's */
/* Burned flakes: each leaves the edge where the hole was when it broke off, flies out and up, tumbling,
   glowing ember at first, then a dark curl of char that fades. rgb its colour, a its cover, plus its glow. */
vec4 flakes(vec2 pp, out vec3 glow){
  vec4 acc = vec4(0.0); glow = vec3(0.0);
  for (int i = 0; i < 36; i++){
    float fi = float(i);
    vec2 h = kbHash2(vec2(fi*7.13 + uSeed, fi*3.7 + 1.0));
    float born = mix(0.04, 0.82, h.x)*uDur, life = mix(0.9, 1.7, h.y), age = uTime - born;
    if (age < 0.0 || age > life) continue;
    float k = age/life;
    float a = kbHash(vec2(fi, uSeed*2.0))*6.2832;
    vec2 d = vec2(cos(a), sin(a));
    float rb = growth(clamp(born/uDur, 0.0, 1.0))*uRmax;
    vec2 v = d*mix(22.0, 64.0, h.y) + vec2(0.0, mix(28.0, 60.0, h.x));
    vec2 c = d*(rb + 4.0) + v*age + vec2(sin(age*3.0 + fi)*6.0, 0.0);
    vec2 q = pp - c;
    if (dot(q, q) > 160.0) continue;               /* far from this flake: skip the rest */
    float rot = fi + age*mix(-5.0, 5.0, h.x);
    q = mat2(cos(rot), -sin(rot), sin(rot), cos(rot))*q;
    float sz = mix(2.4, 6.0, kbHash(vec2(fi, 9.0)))*(1.0 - 0.35*k);
    vec2 s = q/vec2(sz, sz*mix(0.45, 0.9, h.x));
    float m = 1.0 - smoothstep(0.75, 1.15, length(s) + 0.35*(kbV(q*1.7 + fi) - 0.5));
    m *= smoothstep(1.0, 0.7, k);
    if (m <= 0.0) continue;
    float hot = exp(-age*2.6);
    vec3 col = mix(vec3(0.012, 0.008, 0.006), vec3(1.05, 0.42, 0.06), hot);
    acc.rgb = mix(acc.rgb, col, m); acc.a = max(acc.a, m);
    glow += vec3(1.0, 0.38, 0.05)*hot*exp(-length(q)/(sz*2.2))*0.55;
  }
  return acc;
}
void main(){
  if (uProg <= 0.0){ fragColor = vec4(enc(glassAt(vUv)), 1.0); return; }   /* not lit yet: all glass */
  vec2 pp = (vUv - uOrigin)*uSize;                 /* css px from where it caught, y up */
  float R = growth(uProg)*uRmax, r = length(pp);
  vec3 fg; vec4 fl = vec4(0.0); fg = vec3(0.0);
  if (abs(r - R) < 260.0 || uProg >= 1.0) fl = flakes(pp, fg);   /* flakes only fly near the edge */
  float aaC = 1.0/uPxS;
  vec3 col;
  float d0 = r - R;
  if (d0 > 130.0) col = glassAt(vUv);
  else if (d0 < -160.0) col = photoAt(vUv);
  else {
    vec2 dir = pp/max(r, 1e-3);
    float sm = smoothstep(10.0, 160.0, R);           /* a hole just caught is nearly round; it grows ragged */
    vec2 gp = pp + uSeed*vec2(31.0, 17.0);
    /* its shape comes from noise laid on the glass itself, never from the angle (that drew rays, a starburst) */
    float xb = d0 + ((kbFbmT(pp*0.0085 + uSeed) - 0.5)*80.0 + (kbFbmT(pp*0.022 + uSeed*1.7 + 9.0) - 0.5)*18.0)*sm;
    float fine = (kbRidT(mat2(0.87, 0.49, -0.49, 0.87)*pp*0.040 + uSeed*7.7) - 0.62)*14.0
               + (kbRid2T(mat2(0.62, -0.78, 0.78, 0.62)*pp*0.11 + 13.0) - 0.62)*6.0
               + (kbGnT(pp*0.05 + vec2(0.0, -uTime*1.1)) - 0.5)*7.0*sm;
    float xc = xb + fine*mix(0.4, 1.0, sm);
    float reveal = clamp(0.5 - xc/aaC, 0.0, 1.0);
    vec2 ruv = vUv;
    float heat = exp(-abs(xc)/18.0);
    if (heat > 0.03){
      vec2 flw = vec2(gp.x*0.070 + uSeed, gp.y*0.055 - uTime*2.2);
      ruv = clamp(vUv + (vec2(kbGnT(flw), kbGnT(flw + 7.3)) - 0.5)*heat*(1.8/(uSize.y*uPxS)), vec2(0.001), vec2(0.999));
    }
    col = mix(glassAt(ruv), photoAt(ruv), reveal);
    vec4 wh = kbEdgeWHTb(gp*0.0045 + uSeed*0.37, uTime);
    wh.z = 0.55;                                      /* a narrower band than a chapter burn: this is one picture */
    float sA = dot(gp, vec2(0.71, 0.71));
    /* ahead of it: the glass warms and scorches */
    float tw = 18.0 + 16.0*kbV(vec2(sA*0.034, 5.0));
    float brk = kbV(gp*0.06 + 8.0)*0.6 + kbV(mat2(0.28, 0.96, -0.96, 0.28)*gp*0.19 + 1.0)*0.4;
    float tk = clamp(1.0 - xc/(tw*(0.65 + 0.70*brk)), 0.0, 1.0);
    col = mix(col, col*mix(vec3(0.80, 0.62, 0.42), vec3(0.20, 0.10, 0.045), tk), step(0.0, xc)*tk*tk*0.8);
    col += vec3(1.0, 0.56, 0.16)*exp(-max(xc, 0.0)/15.0)*step(0.0, xc)*0.34*(0.55 + 0.45*wh.w);
    /* behind it: the ember zone, a thin torn rim of char, then the photo */
    float bed = kbBed(xc, xb, 6.0, kbV(gp*0.03 + 2.0), kbZoneW(wh), 6.0, aaC, gp);
    float po = kbPores(gp, clamp((-xc - 1.05*kbZoneW(wh))/12.0, 0.0, 1.0), uTime, aaC);
    col = mix(col, kbCharCol(gp, 1.0), bed*po);
    vec4 crust = kbCrust(xc, sA, wh, gp, aaC);
    col = mix(col, crust.rgb, crust.a);
    col += kbFlame(xc, xb, sA, wh, gp, uTime, aaC) + kbCharGlow(xc, gp, wh, aaC, uTime, 0.0);
  }
  col = mix(col, fl.rgb, fl.a) + fg;
  fragColor = vec4(enc(col), 1.0);
}`;

  let gl = null, cv = null, P = {}, tex = {}, fb = null, armed = false, started = false;
  const fallback = () => {
    fig.classList.remove('burns');
    if (cv) cv.remove();
    if (gl) { try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {} }
    gl = null;
  };
  /* Compiling the fire's shader is the heaviest step, so it is started here and only checked once the graphics
     chip says it is done (KHR_parallel_shader_compile); asking straight away would make the page wait for it. */
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const program = async (fs) => {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    const par = gl.getExtension('KHR_parallel_shader_compile');
    if (par) for (let i = 0; i < 400 && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR); i++) await nextFrame();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  let W = 0, H = 0, dpr = 1, lod = 0;
  const DUR = 3.2;   // how long the hole takes to clear the picture; the last flakes drift on a moment more
  const seed = (1 + Math.floor(Math.random() * 6)) * 17.3;
  // where it catches: low on the left of the picture, a little different each visit
  const origin = [0.30 + Math.random() * 0.12, 0.26 + Math.random() * 0.1];
  let rmax = 0;
  const draw = (prog, t) => {
    const c = P.comp; gl.useProgram(c.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.photo); gl.uniform1i(c.u.uPhoto, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.noise); gl.uniform1i(c.u.uKbN, 1);
    gl.uniform1f(c.u.uTime, t); gl.uniform1f(c.u.uSeed, seed); gl.uniform1f(c.u.uProg, prog);
    gl.uniform1f(c.u.uRmax, rmax); gl.uniform1f(c.u.uDur, DUR); gl.uniform2f(c.u.uSize, W, H); gl.uniform2f(c.u.uOrigin, origin[0], origin[1]);
    gl.uniform1f(c.u.uPxS, dpr); gl.uniform1f(c.u.uLod, lod);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Set up while the portrait is still below the screen, so it is already glass when it arrives.
  // Each step waits for the next frame, so no single moment of scrolling has to carry the setup.
  const arm = async () => {
    if (armed) return; armed = true;
    try {
      // The photo is decoded and turned upright for WebGL from its file, off the main thread
      // (made from the <img> itself, the browser decodes it on the main thread). Plain decode as the fallback.
      const src = photo.currentSrc || photo.src;
      let pic = null, flip = false, nw = 0;
      try { const blob = await (await fetch(src)).blob(); pic = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' }); nw = pic.width; }
      catch (e) { const img = new Image(); img.src = src; await img.decode(); pic = img; flip = true; nw = img.naturalWidth; }
      const r = frame.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
      if (!W || !H) throw new Error('no size');
      lod = Math.max(0, Math.log2(nw / (W * dpr)) - 0.25);
      // far enough to clear every corner, with room for the ragged edge and the char behind it
      rmax = Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => Math.hypot((x - origin[0]) * W, (y - origin[1]) * H))) + 210;
      cv = document.createElement('canvas'); cv.className = 'portrait-burn'; cv.setAttribute('aria-hidden', 'true');
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'low-power' });
      if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
      gl.bindVertexArray(gl.createVertexArray());
      const comp = program(COMP);   // the big one compiles while the noise is baked
      comp.catch(() => {});         // (a failure is handled where it is awaited)
      P.bake = await program(BAKE);
      await nextFrame();
      // bake the noise once: 1024 x 1024, half float, tiling
      tex.noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.noise);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1024, 1024, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.noise, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo');
      gl.viewport(0, 0, 1024, 1024); gl.useProgram(P.bake.p); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
      await nextFrame();
      // the photo, with its mip levels (they are the glass's blur)
      tex.photo = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.photo);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flip);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      if (pic.close) pic.close();
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      P.comp = await comp;
      await nextFrame();
      draw(0, 0);
      frame.appendChild(cv);
      fig.classList.add('burns');
      if (fig.classList.contains('is-lit')) burn();
    } catch (err) { fallback(); }
  };

  const burn = () => {
    if (started || !gl) return; started = true;
    let t = 0, last = performance.now();
    const step = (now) => {
      t += Math.min(1 / 30, (now - last) / 1000); last = now;   // a hidden tab simply pauses the fire
      draw(Math.min(1, t / DUR), t);
      if (t < DUR + 1.2) { requestAnimationFrame(step); return; }
      // done: the plain photo takes over and the graphics memory is given back
      fig.classList.add('burnt');
      setTimeout(() => { cv.remove(); try { gl.deleteTexture(tex.photo); gl.deleteTexture(tex.noise); gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {} gl = null; }, 120);
    };
    requestAnimationFrame(step);
  };

  new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { io.disconnect(); arm(); } }, { rootMargin: '0px 0px 60% 0px' }).observe(fig);
  new IntersectionObserver((en, io) => {
    if (!en[0].isIntersecting) return;
    io.disconnect(); fig.classList.add('is-lit');
    if (fig.classList.contains('burns')) burn(); else arm();
  }, { rootMargin: '0px 0px -22% 0px', threshold: 0.3 }).observe(fig);
})();
