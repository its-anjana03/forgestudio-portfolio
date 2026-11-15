const fs=require('fs');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
const rep=(a,b)=>{ if(!s.includes(a)) throw new Error('missing: '+a.slice(0,70)); s=s.replace(a,b); };
// stronger cold open: frame-0 impact + stab, louder strobe ticks, rising tone into the braam
rep("for (let k = 0; k < 8; k++) { const t = k * 0.125; tick(A, t, k % 2 === 0, 0.1 + k * 0.02, k % 2 ? 0.4 : -0.4); hat(A, t, 0.03 + k * 0.006, false, 0); }",
"boom(A, 0.0, 0.5, 1.2); braam(A, 0.0, [D1, D2, A2], 0.55, 0.32, { peak: 2600, floor: 400 });\nfor (let k = 0; k < 8; k++) { const t = k * 0.125; tick(A, t, k % 2 === 0, 0.16 + k * 0.03, k % 2 ? 0.4 : -0.4); hat(A, t, 0.05 + k * 0.01, false, 0); if (k > 0) taiko(A, t, 0.12 + k * 0.035, 90, 60, 0.2); }\nriser(A, 0.15, 1.0, 0.18, { base: 62 });");
rep("braam(A, 1.0, [D1, D2, A2, D3, F3], 3.2, 0.5, { peak: 1900, floor: 240 });","braam(A, 1.0, [D1, D2, A2, D3, F3], 3.2, 0.44, { peak: 1900, floor: 220 });\nboom(A, 1.0, 0.45, 2.2);");
rep("const actII = gate(render(B2, 0.8, 0.35, 0.85), 3.98, 11.5, 0.006, 0.03);","const actII = gate(render(B2, 0.8, 0.35, 0.85), 3.98, 11.5, 0.006, 0.03);\nfor (let i = 0; i < N; i++) { const t = i / SR, g = 0.62 + 0.3 * Math.min(1, Math.max(0, (t - 4) / 7.5)); actII.L[i] *= g; actII.R[i] *= g; }");
rep("const thr = db(-16), ratio = 2.6;","const thr = db(-13), ratio = 2.2;");
fs.writeFileSync(p,s);
