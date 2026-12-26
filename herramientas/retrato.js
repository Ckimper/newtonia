// Retrato en pixel art (48 x 48) para el directorio de profesores
// uso: node herramientas/retrato.js      (escribe herramientas/retrato-frank.svg; todavía no se usa en el sitio)
const fs = require('fs'), path = require('path');
const N = 48;
const PAL = {
  F: '#f2d39b', f: '#e3bd7c',                               // fondo
  K: '#14110f', h: '#2b2725', H: '#4a4441',                 // contorno y pelo
  S: '#eab98f', L: '#f6cda6', s: '#cf9468', d: '#a96f4c',   // piel
  W: '#f4efe6', e: '#2a1b12', P: '#c2806a', p: '#96604f',   // ojos y labios
  b: '#8a6a55',                                             // barba corta
  c: '#232528', C: '#3a3e43', m: '#111214', M: '#8b9298'    // camiseta y mochila
};

const lienzo = () => Array.from({ length: N }, () => Array(N).fill(null));
const g = lienzo();
const put = (l, x, y, k) => { if (x >= 0 && y >= 0 && x < N && y < N) l[y][x] = k; };
const run = (y, x1, x2, k, l = g) => { for (let x = x1; x <= x2; x++) put(l, x, y, k); };
function poli(l, pts, k) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + .5, py = y + .5; let dentro = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) dentro = !dentro;
    }
    if (dentro) l[y][x] = k;
  }
}
function capa(fn) {                       // dibuja aparte, contornea y pega
  const l = lienzo(); fn(l);
  const s = l.map(f => f.slice()), q = (x, y) => y >= 0 && y < N && x >= 0 && x < N && s[y][x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    if (!s[y][x] && (q(x - 1, y) || q(x + 1, y) || q(x, y - 1) || q(x, y + 1))) l[y][x] = 'K';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (l[y][x]) g[y][x] = l[y][x];
}

// fondo con un círculo más oscuro
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) g[y][x] = (x - 24) ** 2 + (y - 22) ** 2 < 500 ? 'F' : 'f';

// camiseta
capa(l => poli(l, [[2, 49], [5, 42], [11, 39], [18, 37], [31, 37], [38, 39], [44, 43], [47, 49]], 'c'));
poli(g, [[7, 48], [8, 43], [13, 41], [12, 48]], 'C');
// cuello
capa(l => poli(l, [[18, 32], [30, 30], [30, 39], [27, 41], [22, 41], [18, 38]], 's'));
run(39, 21, 27, 'S'); run(40, 22, 26, 'S');
for (const [x, y] of [[17, 38], [18, 39], [19, 40], [20, 41], [21, 41], [22, 42], [23, 42], [24, 42], [25, 42], [26, 42], [27, 41], [28, 41], [29, 40], [30, 39], [31, 38]]) put(g, x, y, 'C');
// correa de la mochila
capa(l => poli(l, [[33, 38], [38, 39], [38, 49], [32, 49]], 'm'));
run(41, 34, 37, 'M');

// oreja
capa(l => poli(l, [[33, 22], [36, 23], [37, 26], [35, 29], [33, 30]], 'S'));
put(g, 34, 24, 's'); put(g, 35, 25, 's'); put(g, 34, 26, 's'); put(g, 34, 27, 's');

// cara
capa(l => poli(l, [[13, 13], [33, 13], [34, 24], [32, 30], [29, 35], [24, 38], [19, 38], [15, 34], [13, 28], [12, 22]], 'S'));
// sombra del lado derecho y luz de la frente
poli(g, [[31, 17], [34, 17], [34, 24], [32, 30], [28, 36], [26, 36], [30, 30], [31, 25]], 's');
run(15, 17, 22, 'L'); run(16, 16, 21, 'L'); run(27, 16, 17, 'L');

// pelo
capa(l => {
  poli(l, [[11, 17], [11, 9], [13, 6], [17, 3], [22, 2], [24, 1], [26, 2], [29, 2], [33, 4], [37, 8], [38, 14], [38, 19], [36, 23], [34, 26], [33, 21], [31, 19], [30, 15], [28, 12], [24, 14], [19, 14], [15, 13], [13, 16], [12, 22]], 'h');
  for (const [x, y] of [[15, 3], [20, 1], [27, 1], [31, 2], [35, 5], [38, 11], [14, 14], [17, 14], [21, 14], [22, 14]]) put(l, x, y, 'h');
});
for (const [x, y] of [[16, 6], [17, 5], [18, 5], [19, 4], [22, 6], [23, 5], [24, 4], [25, 4], [29, 6], [30, 7], [31, 7], [14, 10], [15, 9], [20, 9], [21, 8], [26, 8], [27, 9], [33, 11], [34, 12], [35, 16], [35, 17], [18, 11], [19, 11]]) put(g, x, y, 'H');

// cejas
run(20, 15, 19, 'h'); run(21, 14, 15, 'h');
run(20, 25, 29, 'h'); run(21, 29, 31, 'h');
// ojos (mira un poco hacia abajo)
run(23, 16, 19, 'd'); run(24, 16, 19, 'W'); put(g, 17, 24, 'e'); put(g, 18, 24, 'e'); run(25, 17, 18, 's');
run(23, 26, 29, 'd'); run(24, 26, 29, 'W'); put(g, 26, 24, 'e'); put(g, 27, 24, 'e'); run(25, 27, 28, 's');
// nariz
for (const [x, y] of [[23, 24], [23, 25], [23, 26], [23, 27], [23, 28]]) put(g, x, y, 's');
run(29, 20, 23, 's'); put(g, 20, 29, 'd'); put(g, 23, 29, 'd'); put(g, 21, 28, 'L'); put(g, 21, 27, 'L');
// bigote ralo, boca con media sonrisa y lunar
for (const x of [18, 20, 23, 25]) put(g, x, 31, 'b');
run(33, 19, 25, 'p'); put(g, 18, 32, 's'); put(g, 26, 32, 'p'); run(34, 20, 24, 'P');
put(g, 27, 33, 'K');
// barba corta en el mentón
for (const [x, y] of [[20, 36], [22, 36], [24, 36], [21, 37], [23, 37], [19, 35], [25, 35], [17, 33], [28, 32]]) put(g, x, y, 'b');

let rects = '';
for (let y = 0; y < N; y++) for (let x = 0; x < N;) {
  const k = g[y][x]; let w = 1;
  while (x + w < N && g[y][x + w] === k) w++;
  rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${PAL[k]}"/>`;
  x += w;
}
const sal = __dirname;
fs.writeFileSync(path.join(sal, 'retrato-frank.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="384" height="384" shape-rendering="crispEdges">${rects}</svg>\n`);
console.log('listo');
