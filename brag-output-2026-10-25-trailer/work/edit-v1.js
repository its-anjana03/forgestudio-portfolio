const fs=require('fs');
const ed=(p,pairs)=>{let s=fs.readFileSync(p,'utf8');for(const [a,b] of pairs){ if(!s.includes(a)) throw new Error(p+' missing: '+a.slice(0,80)); s=s.replace(a,b);} fs.writeFileSync(p,s);};
ed('assets/engine.js',[
 ["  // textures, uploaded lazily once their <img> has decoded","  // 1x1 black texture so no sampler is ever left pointing at a framebuffer being drawn into\n  const blackTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blackTex);\n  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));\n  // textures, uploaded lazily once their <img> has decoded"],
 ["    gl.uniform1f(u.uHasImg, im ? 1 : 0);\n    if (im) {\n      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im.t); gl.uniform1i(u.uImg, 0);\n      gl.uniform1f(u.uImgAsp, im.asp);\n    }\n    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dp ? dp.t : (im ? im.t : null)); gl.uniform1i(u.uDep, 1);",
  "    gl.uniform1f(u.uHasImg, im ? 1 : 0);\n    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im ? im.t : blackTex); gl.uniform1i(u.uImg, 0);\n    gl.uniform1f(u.uImgAsp, im ? im.asp : 1);\n    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dp ? dp.t : blackTex); gl.uniform1i(u.uDep, 1);"],
]);
ed('index.html',[
 ["tl.fromTo('#play', { opacity: 1, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.05 }, 3.95);","tl.fromTo('#play', { opacity: 1, scale: 1.25 }, { opacity: 1, scale: 1, duration: 0.05, immediateRender: false }, 3.95);\n      tl.set('#play', { opacity: 0 }, 0);"],
 ["background: linear-gradient(180deg, rgba(0,0,0,.82) 0%, rgba(0,0,0,.55) 45%, rgba(0,0,0,0) 100%);","background: linear-gradient(180deg, rgba(0,0,0,.9) 0%, rgba(0,0,0,.78) 38%, rgba(0,0,0,.35) 70%, rgba(0,0,0,0) 100%);"],
]);
ed('assets/script.js',[["grade: [1.0, 1.08, 0.85, 0.5], ease: 'linear' });","grade: [0.88, 1.12, 0.85, 0.5], ease: 'linear' });"]]);
