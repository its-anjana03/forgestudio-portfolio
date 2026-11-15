const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
const rep=(a,b)=>{ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,70)); s=s.replace(a,b); };
rep(".label { font-size: 22px; font-weight: 500; letter-spacing: .16em;", ".label { font-size: 28px; font-weight: 500; letter-spacing: .14em;");
rep(".card .label { margin-top: 10px; font-size: 20px; }", ".card .label { margin-top: 10px; font-size: 28px; letter-spacing: 0; text-transform: none; }");
rep("color: transparent; -webkit-text-stroke: 2px rgba(244,239,230,.16);", "color: #0E0D0B; -webkit-text-stroke: 2px rgba(244,239,230,.16);");
rep('<div id="temp"></div>', '<div id="temp" data-layout-ignore></div>');
// visibility windows so masked-off text never sits on top of live text
rep("tl.fromTo('#lock2 .mask > span'", "tl.set('#lock2', { visibility: 'hidden' }, 0); tl.set('#lock2', { visibility: 'visible' }, B.b1); tl.set('#lock2', { visibility: 'hidden' }, B.bar2 + 0.06);\n      tl.set('#head2', { visibility: 'hidden' }, 0); tl.set('#head2', { visibility: 'visible' }, B.bar2 - 0.02);\n      tl.fromTo('#lock2 .mask > span'");
rep("tl.to(['#readout', '#strikes', '#hint'], { opacity: 0, duration: 0.25, ease: 'power2.in' }, W - 0.1);", "tl.to(['#readout', '#strikes', '#hint'], { opacity: 0, duration: 0.25, ease: 'power2.in' }, W - 0.1);\n      tl.set(['#readout', '#strikes', '#hint'], { visibility: 'hidden' }, W + 0.2);");
fs.writeFileSync(p,s);
