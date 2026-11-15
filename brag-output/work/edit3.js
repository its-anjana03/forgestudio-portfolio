const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
const rep=(a,b,all)=>{ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,70)); s=all? s.split(a).join(b) : s.replace(a,b); };
rep("tl.set(mpos, { attr: { transform: place(960, 430, S1) } }, 0);","tl.set(mpos, { attr: { transform: place(960, 385, S1) } }, 0);");
rep("{ x: 960, y: 430, rotation: deg","{ x: 960, y: 385, rotation: deg");
rep("y: 430 + Math.sin(a) * dist + 120","y: 385 + Math.sin(a) * dist + 120");
rep("#kick { position: absolute; inset: 0; transform-origin: 960px 430px; }","#kick { position: absolute; inset: 0; transform-origin: 960px 385px; }");
rep("#readout { position: absolute; left: 0; right: 0; top: 700px;","#readout { position: absolute; left: 0; right: 0; top: 770px;");
rep('cx="960" cy="460" rx="900" ry="620"','cx="960" cy="420" rx="900" ry="620"');
fs.writeFileSync(p,s);
