const fs=require('fs');
const ed=(p,pairs)=>{let s=fs.readFileSync(p,'utf8');for(const [a,b] of pairs){ if(!s.includes(a)) throw new Error(p+' missing: '+a.slice(0,80)); s=s.replace(a,b);} fs.writeFileSync(p,s);};
ed('assets/script.js',[
 ["{ img: 'icon', z: [1.04, 1.14], x: [-0.45, -0.41], y: [0.02, 0.0] }","{ img: 'icon', z: [1.3, 1.42], x: [0.13, 0.17], y: [-0.01, 0.0] }"],
 ["if (t >= 7.6 && t < 8.6) return [1.05, 0.05, bell(t, 7.6, 8.6, 1.1)];","if (t >= 7.75 && t < 8.4) return [1.05, 0.0, bell(t, 7.75, 8.4, 0.45)];"],
 ["if (t >= 26.0 && t < 30) return [0.5, 0.2, dec(t, 26.0, 0.9, 0.9)];","if (t >= 26.0 && t < 30) return [0.5, 0.2, dec(t, 26.0, 0.45, 0.7)];"],
 ["Math.min(1, (t - 24.0) / 1.6) * 0.55 + dec(t, 24.5, 0.25, 0.2) + dec(t, 25.0, 0.3, 0.2) + dec(t, 25.5, 0.35, 0.2) + dec(t, 26.0, 1.2, 0.7) - (t > 27 ? Math.min(0.3, (t - 27) * 0.15) : 0)",
  "Math.min(1, (t - 24.0) / 1.6) * 0.3 + dec(t, 24.5, 0.2, 0.18) + dec(t, 25.0, 0.24, 0.18) + dec(t, 25.5, 0.28, 0.18) + dec(t, 26.0, 0.8, 0.6) - (t > 27 ? Math.min(0.12, (t - 27) * 0.08) : 0)"],
]);
ed('assets/engine.js',[
 ["c += vec3(1.,.45,.1)*exp(-d*3.2)*uGlow.z","c += vec3(1.,.45,.1)*exp(-d*4.6)*uGlow.z"],
 ["  const cam = document.getElementById('cam');","  const cams = [document.getElementById('cam'), document.getElementById('forge')];"],
 ["    cam.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(1.03)`;","    const tf = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(1.03)`;\n    cams.forEach((c) => { c.style.transform = tf; });"],
]);
// move #forge out of the text layer to sit above the FX canvas
let h=fs.readFileSync('index.html','utf8');
const a=h.indexOf('          <div id="forge">'), b=h.indexOf('        </div>\n      </div>\n\n      <canvas id="fx"');
if(a<0||b<0) throw new Error('forge block not found');
const block=h.slice(a,b);
h=h.slice(0,a)+h.slice(b);
h=h.replace('      <canvas id="grain"', block.replace('<div id="forge">','<div id="forge">')+'      <canvas id="grain"');
h=h.replace('#forge { position: absolute; inset: 0; opacity: 0; }','#forge { position: absolute; inset: 0; opacity: 0; z-index: 6; transform-origin: 540px 960px; pointer-events: none; }');
fs.writeFileSync('index.html',h);
