/* FORGE trailer engine: every frame is a pure function of time t.
   Scene GL : shot (image, camera, depth parallax, motion blur, grade, CRT) -> transition -> post (bloom, chroma, flash, vignette)
   FX GL    : particles (embers, dust, snow, sparks), light leaks, furnace glow, anamorphic streaks  (screen blend)
   Grain GL : film grain                                                                         (overlay blend) */
(function () {
  'use strict';
  const W = 1080, H = 1920, ASP = W / H;
  const S = window.FORGE_SCRIPT; // shots, transitions and effect cues

  // ------------------------------------------------------------------ helpers
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = {
    linear: (u) => u,
    out: (u) => 1 - Math.pow(1 - u, 2.2),
    inout: (u) => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2,
    expoInOut: (u) => u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2,
  };
  const hash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
  const vnoise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, 9), hash(i + 1, 9), u) * 2 - 1; };

  function compile(gl, vs, fs) {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s), src.slice(0, 200)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }
  const QUAD_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = vec2(aPos.x*.5+.5, .5-aPos.y*.5); gl_Position = vec4(aPos,0.,1.); }`;
  function quad(gl) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); return b; }
  function drawQuad(gl, prog, buf) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); const l = gl.getAttribLocation(prog.p, 'aPos'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  // ------------------------------------------------------------------ scene GL
  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  const qb = quad(gl);

  const SHOT_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uImg, uDep;
uniform float uHasImg, uHasDep, uImgAsp, uFit, uW, uZoom, uRot, uFocus, uCamZ, uZBlur, uCRT, uTime, uRadius, uGlow;
uniform vec2 uOff, uCam, uBlur;
uniform vec4 uGrade;
const float SA = ${ASP.toFixed(6)};
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }

vec2 toImg(vec2 s, out float sd){
  vec2 p = s - .5; p.x *= SA;
  float c = cos(uRot), n = sin(uRot);
  p = mat2(c,-n,n,c)*p / uZoom + uOff;
  vec2 sz;
  if (uFit < .5) sz = uImgAsp > SA ? vec2(uImgAsp, 1.) : vec2(SA, SA/uImgAsp);
  else sz = vec2(uW*SA, uW*SA/uImgAsp);
  vec2 q = abs(p) - (sz*.5 - uRadius);
  sd = length(max(q,0.)) + min(max(q.x,q.y),0.) - uRadius;
  return p/sz + .5;
}
vec2 parallax(vec2 base){
  vec2 dir = uCam + (base-.5)*uCamZ;
  const float steps = 18.; float stepH = 1./steps; float h = 1.;
  vec2 p = base - dir*(h-uFocus); float d = texture(uDep,p).r; float ph=h, pd=d;
  for (int i=0;i<18;i++){ if (d>=h) break; ph=h; pd=d; h-=stepH; p = base-dir*(h-uFocus); d = texture(uDep,p).r; }
  float a = pd-ph, b = d-h; float hh = mix(ph,h,clamp(a/(a-b-1e-5),0.,1.));
  return clamp(base-dir*(hh-uFocus), vec2(.001), vec2(.999));
}
vec3 crt(vec2 uv){
  vec2 d = uv-.5; uv = .5 + d*(1. + .05*dot(d,d));
  vec3 c = texture(uImg, clamp(uv,0.,1.)).rgb;
  c.r = texture(uImg, clamp(uv+vec2(.0012,0.),0.,1.)).r;
  c.b = texture(uImg, clamp(uv-vec2(.0012,0.),0.,1.)).b;
  float sl = .9 + .1*sin(uv.y*260.*6.2832);
  c *= sl * (1. - .55*smoothstep(.3,.75,length(d*vec2(1.,1.1))));
  c += vec3(.06,.05,.04)*smoothstep(.25,0.,abs(uv.x+uv.y-.55-fract(uTime*.07)*1.6))*.6; // glass glare
  return c*1.12;
}
vec3 sampleAt(vec2 s){
  if (uHasImg < .5) return vec3(0.);
  float sd; vec2 iuv = toImg(s, sd);
  if (uFit < .5) { if (uHasDep > .5) iuv = parallax(iuv); return texture(uImg, clamp(iuv,0.,1.)).rgb; }
  float inside = 1. - smoothstep(-.0012,.0012,sd);
  vec3 img = uCRT > .5 ? crt(iuv) : texture(uImg, clamp(iuv,0.,1.)).rgb;
  vec3 bg = textureLod(uImg, clamp(iuv,0.,1.), 7.).rgb * uGlow * exp(-max(sd,0.)*7.);
  return mix(bg, img, inside);
}
vec3 grade(vec3 c){
  c *= uGrade.x;
  float l = dot(c, vec3(.2126,.7152,.0722));
  c = mix(vec3(l), c, uGrade.z);
  c += (vec3(-.035,.0,.04)*(1.-smoothstep(0.,.45,l)) + vec3(.05,.014,-.045)*smoothstep(.45,1.,l))*uGrade.w;
  c = clamp((c-.48)*uGrade.y+.48, 0., 1.);
  return c*.965 + vec3(.016,.013,.011);
}
void main(){
  int n = (length(uBlur) > .0005 || uZBlur > .0005) ? 14 : 1;
  vec3 acc = vec3(0.);
  for (int i=0;i<14;i++){
    if (i>=n) break;
    float f = n==1 ? 0. : float(i)/float(n-1)-.5;
    acc += sampleAt(vUv + uBlur*f + (vUv-.5)*uZBlur*f);
  }
  acc /= float(n);
  o = vec4(uHasImg > .5 ? grade(acc) : vec3(0.), 1.);
}`;

  const TRANS_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uA, uB; uniform float uP, uType;
vec3 A(vec2 u){ return texture(uA, vec2(clamp(u.x,0.,1.), 1.-clamp(u.y,0.,1.))).rgb; }
vec3 B(vec2 u){ return texture(uB, vec2(clamp(u.x,0.,1.), 1.-clamp(u.y,0.,1.))).rgb; }
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x), mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*nz(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return v; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 whip(vec2 dir){
  float s = uP; float w = .32*sin(3.14159*uP);
  vec3 c = vec3(0.);
  for (int i=0;i<16;i++){
    float f = float(i)/15.-.5;
    float x = dot(vUv, dir) + s + w*f;
    vec2 u = vUv + dir*(s + w*f);
    c += x < 1. ? A(u) : B(u - dir);
  }
  return c/16.;
}
void main(){
  vec3 c;
  if (uType < .5) c = mix(A(vUv), B(vUv), uP);
  else if (uType < 1.5) c = whip(vec2(1.,0.));
  else if (uType < 2.5) c = whip(vec2(0.,1.));
  else if (uType < 3.5) {             // zoom-blur punch through
    float k = smoothstep(.0,1.,uP);
    vec3 a = vec3(0.), b = vec3(0.);
    for (int i=0;i<14;i++){ float f=float(i)/13.;
      a += A(.5 + (vUv-.5)/(1.+k*1.6) * (1.-uP*.35*f));
      b += B(.5 + (vUv-.5)*(1.5-.5*k) * (1.-(1.-uP)*.35*f)); }
    c = mix(a/14., b/14., smoothstep(.4,.6,uP));
    c += vec3(1.,.92,.8)*exp(-pow((uP-.5)*7.,2.))*.55;
  } else if (uType < 4.5) {           // light leak burn-out
    vec2 lp = vec2(1.15,-.1); float d = length((vUv-lp)*vec2(1.,.6));
    float leak = clamp(exp(-d*2.4)*sin(3.14159*uP)*2.2,0.,1.) + .12*sin(3.14159*uP)*fbm(vUv*3.+uP);
    vec3 warm = mix(vec3(1.,.48,.12), vec3(1.,.88,.7), clamp(d*.8,0.,1.));
    vec3 a = A(vUv) + warm*leak*1.1;
    vec3 b = B(vUv) + warm*leak*0.9;
    c = mix(a, b, smoothstep(.35,.85,uP));
  } else if (uType < 5.5) {           // ember burn
    float n = fbm(vUv*vec2(3.,5.)+vec2(0.,uP*.5));
    float e = uP*1.25-.12;
    float m = smoothstep(e-.035, e, n);
    c = mix(B(vUv), A(vUv), m);
    float edge = exp(-abs(n-e)*55.);
    c += vec3(1.,.42,.08)*edge*2.2*(1.-uP*.3) + vec3(1.,.85,.5)*exp(-abs(n-e)*180.)*1.5;
  } else if (uType < 6.5) {           // dip through black
    c = uP < .5 ? A(vUv)*(1.-uP*2.) : B(vUv)*((uP-.5)*2.);
  } else {                            // flash through white
    vec3 w = vec3(1.,.97,.9);
    c = uP < .5 ? mix(A(vUv), w, uP*2.) : mix(w, B(vUv), (uP-.5)*2.);
  }
  o = vec4(c,1.);
}`;

  const POST_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uS; uniform float uChroma, uBloom, uFade, uVig, uTime; uniform vec4 uFlash; uniform vec2 uShift;
vec3 S(vec2 u, float l){ return textureLod(uS, vec2(u.x, 1.-u.y), l).rgb; }
void main(){
  vec2 d = vUv-.5;
  vec2 u = .5 + d*(1. + .025*dot(d,d)) + uShift;
  vec2 cd = d*vec2(1.,.56);
  vec3 c = vec3(S(u + cd*uChroma, 0.).r, S(u, 0.).g, S(u - cd*uChroma, 0.).b);
  vec3 b = S(u,3.)*.3 + S(u,4.5)*.4 + S(u,6.)*.3;
  c += max(b - .42, 0.) * uBloom * vec3(1.,.9,.75);
  c = 1. - (1.-c)*(1.-uFlash.rgb*clamp(uFlash.a,0.,1.));
  c *= 1. - uVig*smoothstep(.3,.95,length(d*vec2(1.,.62))*1.25);
  c *= 1. - uFade;
  o = vec4(c,1.);
}`;

  const shotP = compile(gl, QUAD_VS, SHOT_FS);
  const transP = compile(gl, QUAD_VS, TRANS_FS);
  const postP = compile(gl, QUAD_VS, POST_FS);

  function makeFbo() {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb };
  }
  const fA = makeFbo(), fB = makeFbo(), fC = makeFbo();

  // 1x1 black texture so no sampler is ever left pointing at a framebuffer being drawn into
  const blackTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blackTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  // textures, uploaded lazily once their <img> has decoded
  const texCache = {};
  function tex(key) {
    if (!key) return null;
    if (texCache[key]) return texCache[key];
    const img = document.querySelector(`img[data-key="${key}"]`);
    if (!img || !img.complete || !img.naturalWidth) return null;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texCache[key] = { t, asp: img.naturalWidth / img.naturalHeight };
    return texCache[key];
  }

  // value of a [from, to] param at progress u
  const pv = (v, u, def) => v === undefined ? def : Array.isArray(v) ? lerp(v[0], v[1], u) : v;

  function drawShot(shot, t, fbo, extraBlur) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fb);
    gl.viewport(0, 0, W, H);
    gl.useProgram(shotP.p);
    const u = shotP.u;
    const raw = (t - shot.t0) / (shot.t1 - shot.t0);
    const e = ease[shot.ease || 'out'];
    const uu = raw < 0 ? raw * 0.6 : raw > 1 ? 1 + (raw - 1) * 0.6 : e(raw);
    let key = shot.img;
    if (shot.tv) { const f = shot.tv === 'freeze' ? shot.frame : clamp(Math.floor((t - shot.t0) * 24) + (shot.frame || 1), 1, 101); key = 'tv' + String(f).padStart(3, '0'); }
    const im = tex(key), dp = tex(shot.depth);
    gl.uniform1f(u.uHasImg, im ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im ? im.t : blackTex); gl.uniform1i(u.uImg, 0);
    gl.uniform1f(u.uImgAsp, im ? im.asp : 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dp ? dp.t : blackTex); gl.uniform1i(u.uDep, 1);
    gl.uniform1f(u.uHasDep, dp ? 1 : 0);
    gl.uniform1f(u.uFit, shot.fit === 'band' ? 1 : shot.fit === 'device' ? 2 : 0);
    gl.uniform1f(u.uW, shot.w || 1);
    gl.uniform1f(u.uRadius, shot.radius || 0);
    gl.uniform1f(u.uGlow, shot.glow === undefined ? (shot.fit === 'device' ? 0.6 : 0) : shot.glow);
    gl.uniform1f(u.uZoom, pv(shot.z, uu, 1));
    gl.uniform1f(u.uRot, pv(shot.r, uu, 0) * Math.PI / 180);
    gl.uniform2f(u.uOff, pv(shot.x, uu, 0), pv(shot.y, uu, 0));
    gl.uniform2f(u.uCam, pv(shot.cx, uu, 0), pv(shot.cy, uu, 0));
    gl.uniform1f(u.uCamZ, shot.cz || 0);
    gl.uniform1f(u.uFocus, shot.focus || 0.45);
    gl.uniform2f(u.uBlur, extraBlur ? extraBlur[0] : 0, extraBlur ? extraBlur[1] : 0);
    gl.uniform1f(u.uZBlur, extraBlur ? extraBlur[2] : 0);
    gl.uniform1f(u.uCRT, shot.crt ? 1 : 0);
    gl.uniform1f(u.uTime, t);
    const g = shot.grade || [1, 1.08, 0.95, 1];
    gl.uniform4f(u.uGrade, pv(g[0], uu, 1), g[1], g[2], g[3]);
    drawQuad(gl, shotP, qb);
  }

  function shotAt(t) { for (let i = 0; i < S.shots.length; i++) { const s = S.shots[i]; if (t >= s.t0 && t < s.t1) return i; } return S.shots.length - 1; }
  // cue envelopes: each cue {t, a, d} -> a * exp decay after t
  const decay = (list, t, k = 'a') => { let v = 0; for (const c of list) { const dt = t - c.t; if (dt >= 0 && dt < c.d * 5) v += c[k] * Math.exp(-dt / c.d); } return v; };

  function renderScene(t) {
    // which transition (if any) is active
    let tr = null;
    for (const x of S.trans) { if (t >= x.t - x.d / 2 && t < x.t + x.d / 2) { tr = x; break; } }
    let out;
    if (tr) {
      const iB = S.shots.findIndex((s) => Math.abs(s.t0 - tr.t) < 1e-6);
      const sA = S.shots[iB - 1], sB = S.shots[iB];
      const p = ease.inout((t - (tr.t - tr.d / 2)) / tr.d);
      drawShot(sA, t, fA); drawShot(sB, t, fB);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fC.fb); gl.viewport(0, 0, W, H);
      gl.useProgram(transP.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fA.tex); gl.uniform1i(transP.u.uA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fB.tex); gl.uniform1i(transP.u.uB, 1);
      gl.uniform1f(transP.u.uP, p);
      gl.uniform1f(transP.u.uType, { mix: 0, whip: 1, whipv: 2, zoom: 3, leak: 4, burn: 5, dip: 6, flash: 7 }[tr.type]);
      drawQuad(gl, transP, qb);
      out = fC;
    } else {
      drawShot(S.shots[shotAt(t)], t, fA);
      out = fA;
    }
    gl.bindTexture(gl.TEXTURE_2D, out.tex); gl.generateMipmap(gl.TEXTURE_2D);
    // post to screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(postP.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, out.tex); gl.uniform1i(postP.u.uS, 0);
    gl.uniform1f(postP.u.uChroma, 0.0025 + decay(S.chroma, t));
    gl.uniform1f(postP.u.uBloom, S.bloom(t));
    gl.uniform1f(postP.u.uFade, S.fade(t));
    gl.uniform1f(postP.u.uVig, 0.55);
    gl.uniform1f(postP.u.uTime, t);
    let fr = 0, fg = 0, fb = 0, fa = 0;
    for (const c of S.flash) { const dt = t - c.t; if (dt >= 0 && dt < c.d * 6) { const a = c.a * Math.exp(-dt / c.d); fa = Math.max(fa, a); const col = c.c || [1, 0.95, 0.85]; fr = col[0]; fg = col[1]; fb = col[2]; } }
    gl.uniform4f(postP.u.uFlash, fr, fg, fb, fa);
    gl.uniform2f(postP.u.uShift, 0, 0);
    drawQuad(gl, postP, qb);
  }

  // ------------------------------------------------------------------ FX GL (particles, leaks, streaks)
  const fxc = document.getElementById('fx');
  const fx = fxc.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: true, alpha: true });
  const fqb = quad(fx);
  const PART_VS = `#version 300 es
in vec2 aPos; in vec2 aUv; in vec4 aCol; out vec2 vUv; out vec4 vCol;
void main(){ vUv = aUv; vCol = aCol; gl_Position = vec4(aPos.x/${W}.*2.-1., 1.-aPos.y/${H}.*2., 0., 1.); }`;
  const PART_FS = `#version 300 es
precision mediump float; in vec2 vUv; in vec4 vCol; out vec4 o;
void main(){ float a = pow(max(0.,1.-vUv.y*vUv.y),2.)*pow(max(0.,1.-vUv.x*vUv.x),1.6)*vCol.a; o = vec4(vCol.rgb*a, a); }`;
  const LIGHT_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform vec4 uLeak; uniform vec4 uGlow; uniform vec4 uSt[3]; uniform float uTime;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x), mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*nz(p); p=p*2.1+3.1; a*=.5; } return v; }
void main(){
  vec2 q = vUv*vec2(${(ASP).toFixed(4)},1.);
  vec3 c = vec3(0.);
  // light leak from a corner
  if (uLeak.z > 0.) {
    vec2 lp = uLeak.xy*vec2(${(ASP).toFixed(4)},1.);
    float d = length(q-lp);
    float f = fbm(q*2.2 + vec2(uTime*.15, -uTime*.1));
    c += mix(vec3(1.,.38,.08), vec3(1.,.8,.55), f) * exp(-d*2.4) * (.55+.6*f) * uLeak.z;
  }
  // furnace glow
  if (uGlow.z > 0.) {
    vec2 gp = uGlow.xy*vec2(${(ASP).toFixed(4)},1.);
    float d = length((q-gp)*vec2(1.,.8));
    c += vec3(1.,.45,.1)*exp(-d*4.6)*uGlow.z*(.85+.15*fbm(q*4.+uTime*.6)) + vec3(1.,.8,.5)*exp(-d*9.)*uGlow.z*.5;
  }
  // anamorphic streaks
  for (int i=0;i<3;i++){
    vec4 s = uSt[i]; if (s.z <= 0.) continue;
    float dy = abs(vUv.y - s.y), dx = abs(vUv.x - s.x);
    float line = exp(-dy*1920./ (2.5 + 9.*s.w)) * exp(-dx*1.1);
    float core = exp(-length(vec2(dx*1.2, dy*3.))*14.);
    c += (vec3(1.,.72,.36)*line*1.3 + vec3(.55,.7,1.)*line*exp(-dx*4.)*.5 + vec3(1.,.95,.85)*core) * s.z;
  }
  o = vec4(c, max(c.r,max(c.g,c.b)));
}`;
  const partP = compile(fx, PART_VS, PART_FS), lightP = compile(fx, QUAD_VS, LIGHT_FS);
  const pbuf = fx.createBuffer();
  let verts = new Float32Array(8 * 6 * 3000);

  function particles(t) {
    let n = 0;
    const quadPush = (x, y, ax, ay, len, wid, r, g, b, a) => {
      if (a <= 0.003 || n >= 2990) return;
      const l = Math.hypot(ax, ay) || 1, dx = ax / l, dy = ay / l, px = -dy, py = dx, hl = len / 2, hw = wid / 2;
      const c = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
      for (let k = 0; k < 6; k++) {
        const su = c[k][0], sv = c[k][1], o = (n * 6 + k) * 8;
        verts[o] = x + dx * hl * su + px * hw * sv; verts[o + 1] = y + dy * hl * su + py * hw * sv;
        verts[o + 2] = su; verts[o + 3] = sv; verts[o + 4] = r; verts[o + 5] = g; verts[o + 6] = b; verts[o + 7] = a;
      }
      n++;
    };
    const ft = S.fxTime(t);
    for (const em of S.embers) {
      const k = S.envelope(em, t); if (k <= 0) continue;
      for (let i = 0; i < em.n; i++) {
        const P = 2.6 + 3.4 * hash(i, em.seed), ph = (ft / P + hash(i, em.seed + 1)) % 1;
        const x = (em.x0 + (em.x1 - em.x0) * hash(i, em.seed + 2)) * W + Math.sin(ft * 0.8 + i) * 30 + ph * 60 * (hash(i, 7) - 0.5);
        const y = (em.y1 - ph * (em.y1 - em.y0)) * H;
        const sz = (3 + 7 * Math.pow(hash(i, em.seed + 3), 2)) * (em.size || 1);
        const fl = 0.55 + 0.45 * Math.sin(ft * 11 + i * 3.7);
        quadPush(x, y, 0.3, -1, sz * 1.6, sz, 1, 0.5 + 0.25 * hash(i, 5), 0.16, Math.sin(ph * Math.PI) * fl * k * (em.a || 0.9));
      }
    }
    for (const sn of S.snow) {
      const k = S.envelope(sn, t); if (k <= 0) continue;
      for (let i = 0; i < sn.n; i++) {
        const z = hash(i, 31), sp = 0.05 + 0.12 * z, ph = (ft * sp + hash(i, 32)) % 1;
        const x = ((hash(i, 33) + ft * (0.02 + 0.03 * z) + Math.sin(ft * 0.9 + i) * 0.01) % 1) * W;
        const y = (ph * 1.1 - 0.05) * H, sz = 2 + 12 * z * z * z;
        quadPush(x, y, 0.2, 1, sz * 1.1, sz, 0.95, 0.97, 1, (0.35 + 0.5 * z) * k);
      }
    }
    for (const du of S.dust) {
      const k = S.envelope(du, t); if (k <= 0) continue;
      for (let i = 0; i < du.n; i++) {
        const x = ((hash(i, 41) + ft * 0.012 * (1 + hash(i, 42))) % 1) * W, y = (hash(i, 43) + Math.sin(ft * 0.3 + i) * 0.01) * H;
        const sz = 2 + 4 * hash(i, 44);
        quadPush(x, y, 1, 0, sz, sz, 1, 0.8, 0.55, (0.12 + 0.2 * hash(i, 45)) * k * (0.6 + 0.4 * Math.sin(ft * 2 + i)));
      }
    }
    for (const b of S.sparks) {
      const dt = t - b.t; if (dt < 0 || dt > 2.2) continue;
      for (let i = 0; i < b.n; i++) {
        const life = 0.45 + 1.1 * hash(i, b.seed); if (dt > life) continue;
        const ang = -Math.PI / 2 + (hash(i, b.seed + 1) - 0.5) * Math.PI * (b.spread || 2.0);
        const v = b.v * (0.35 + 0.9 * Math.pow(hash(i, b.seed + 2), 0.7));
        const g = 1700, drag = 1.6;
        const vx = Math.cos(ang) * v * Math.exp(-drag * dt), vy = Math.sin(ang) * v * Math.exp(-drag * dt) + g * dt;
        const x = b.x + Math.cos(ang) * v * (1 - Math.exp(-drag * dt)) / drag;
        const y = b.y + Math.sin(ang) * v * (1 - Math.exp(-drag * dt)) / drag + 0.5 * g * dt * dt;
        const age = dt / life, sp = Math.hypot(vx, vy);
        quadPush(x, y, vx, vy, Math.max(6, sp / 40), 3.2, 1, 0.9 - 0.45 * age, 0.6 - 0.5 * age, Math.pow(1 - age, 1.4));
      }
    }
    return n;
  }

  function renderFx(t) {
    fx.viewport(0, 0, W, H);
    fx.clearColor(0, 0, 0, 0); fx.clear(fx.COLOR_BUFFER_BIT);
    fx.enable(fx.BLEND); fx.blendFunc(fx.ONE, fx.ONE);
    // lights
    fx.useProgram(lightP.p);
    const lk = S.leak(t), gw = S.glow(t), st = S.streaks(t);
    fx.uniform4f(lightP.u.uLeak, lk[0], lk[1], lk[2], 0);
    fx.uniform4f(lightP.u.uGlow, gw[0], gw[1], gw[2], 0);
    const arr = new Float32Array(12); st.slice(0, 3).forEach((s, i) => arr.set(s, i * 4));
    fx.uniform4fv(lightP.u.uSt, arr);
    fx.uniform1f(lightP.u.uTime, t);
    drawQuad(fx, lightP, fqb);
    // particles
    const n = particles(t);
    if (n) {
      fx.useProgram(partP.p);
      fx.bindBuffer(fx.ARRAY_BUFFER, pbuf);
      fx.bufferData(fx.ARRAY_BUFFER, verts.subarray(0, n * 48), fx.DYNAMIC_DRAW);
      const a = (name, size, off) => { const l = fx.getAttribLocation(partP.p, name); fx.enableVertexAttribArray(l); fx.vertexAttribPointer(l, size, fx.FLOAT, false, 32, off); };
      a('aPos', 2, 0); a('aUv', 2, 8); a('aCol', 4, 16);
      fx.drawArrays(fx.TRIANGLES, 0, n * 6);
    }
    fx.disable(fx.BLEND);
  }

  // ------------------------------------------------------------------ grain GL
  const gc = document.getElementById('grain');
  const gg = gc.getContext('webgl2', { preserveDrawingBuffer: true });
  const gqb = quad(gg);
  const GRAIN_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform float uSeed, uAmt;
float hsh(vec2 p){ p = fract(p*vec2(443.897,441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
void main(){ vec2 p = floor(gl_FragCoord.xy); float n = hsh(p + uSeed*vec2(17.13, 31.71));
  float n2 = hsh(p*.5 + uSeed*vec2(7.7, 3.3)); float g = (n*.6 + n2*.4) - .5; o = vec4(vec3(.5 + g*uAmt), 1.); }`;
  const grainP = compile(gg, QUAD_VS, GRAIN_FS);
  function renderGrain(t) {
    gg.viewport(0, 0, gc.width, gc.height);
    gg.useProgram(grainP.p);
    gg.uniform1f(grainP.u.uSeed, Math.floor(S.fxTime(t) * 24) % 97);
    gg.uniform1f(grainP.u.uAmt, S.grain(t));
    drawQuad(gg, grainP, gqb);
  }

  // ------------------------------------------------------------------ camera shake on the whole stage
  const cams = [document.getElementById('cam'), document.getElementById('forge')];
  function shake(t) {
    let x = 0, y = 0, r = 0;
    for (const h of S.shake) {
      const dt = t - h.t; if (dt < 0 || dt > h.d * 6) continue;
      const k = h.a * Math.exp(-dt / h.d);
      x += vnoise(t * 38 + h.t * 10) * k * 22; y += vnoise(t * 41 + h.t * 7 + 50) * k * 22; r += vnoise(t * 29 + h.t * 3 + 90) * k * 0.6;
    }
    // breathing handheld
    x += vnoise(t * 0.9 + 3) * 3; y += vnoise(t * 0.7 + 8) * 3;
    const tf = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(1.03)`;
    cams.forEach((c) => { c.style.transform = tf; });
  }

  window.FORGE_RENDER = function (t) {
    renderScene(t);
    renderFx(t);
    renderGrain(t);
    shake(t);
  };
})();
