// Exporta las diez escenas del tutor: gif (escala 4) y hoja de sprites (8 cuadros por fila)
// uso: node exportar3.js ..   (escribe en la carpeta animaciones-newton)
const fs = require('fs'), path = require('path');
const { gif, png, hoja } = require('./motor.js'), sal = process.argv[2] || '..', CS = 8;
let fig = '';
for (const [n, fn] of require('./escenas3.js')) {
  const cs = fn(), w = cs[0].w, h = cs[0].h, g = gif(cs, CS, 4), hj = hoja(cs, 8), fil = cs.length / 8, p = png(hj.w, hj.h, hj.d);
  if (!Number.isInteger(fil)) throw new Error(n + ': los cuadros deben ser múltiplo de 8');
  fs.writeFileSync(path.join(sal, n + '.gif'), g); fs.writeFileSync(path.join(sal, n + '-sprites.png'), p);
  fig += `<figure><img src="${n}.gif" width="${w * 4}" height="${h * 4}" alt=""><figcaption>${n} · ${cs.length} cuadros · gif ${(g.length / 1024 | 0)} KB · sprites ${(p.length / 1024 | 0)} KB · --w:${w};--h:${h};--f:${fil}</figcaption></figure>\n`;
  console.log(n, `${w}x${h}`, cs.length, 'gif', (g.length / 1024 | 0) + 'KB', 'png', (p.length / 1024 | 0) + 'KB');
}
fs.writeFileSync(path.join(sal, 'tutor-vista-previa.html'), `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Newton profesor</title>
<style>body{margin:0;padding:24px;background:#252f2d;color:#dfe5e3;font:14px/1.5 system-ui,sans-serif}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(460px,1fr));gap:28px}img{image-rendering:pixelated;max-width:100%;height:auto;background:#f4f6f5}figure{margin:0}</style></head>
<body><main>
${fig}</main></body></html>
`);
