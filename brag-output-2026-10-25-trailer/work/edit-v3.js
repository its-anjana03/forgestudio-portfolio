const fs=require('fs');
const ed=(p,pairs)=>{let s=fs.readFileSync(p,'utf8');for(const [a,b] of pairs){ if(!s.includes(a)) throw new Error(p+' missing: '+a.slice(0,80)); s=s.replace(a,b);} fs.writeFileSync(p,s);};
ed('assets/engine.js',[
 ["float leak = clamp(exp(-d*1.6)*uP*5.,0.,1.) + .25*sin(3.14159*uP)*fbm(vUv*3.+uP);","float leak = clamp(exp(-d*2.4)*sin(3.14159*uP)*2.2,0.,1.) + .12*sin(3.14159*uP)*fbm(vUv*3.+uP);"],
 ["vec3 a = aces(A(vUv) + warm*leak*3.);\n    vec3 b = aces(B(vUv) + warm*max(0.,1.-uP)*leak*2.);","vec3 a = A(vUv) + warm*leak*1.1;\n    vec3 b = B(vUv) + warm*leak*0.9;"],
]);
ed('assets/script.js',[["flash.push({ t: 26.0, a: 1.0, d: 0.45, c: [1, 0.93, 0.78] });","flash.push({ t: 26.0, a: 1.0, d: 0.3, c: [1, 0.93, 0.78] });"]]);
ed('index.html',[["tl.fromTo('#markwrap .wh', { opacity: 0.95 }, { opacity: 0, duration: 0.3,","tl.fromTo('#markwrap .wh', { opacity: 0.95 }, { opacity: 0, duration: 0.18,"]]);
