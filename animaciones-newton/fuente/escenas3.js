// Newton profesor: diez escenas junto a la pizarra para la página TutorIA
const { Lienzo } = require('./motor.js');
const N = require('./newton.js');
const { lerp, sua } = require('./escenas.js').util;
const R = Math.round, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// letra de tiza de 3 x 5
const F3 = {};
Object.entries({
  A: '.X./X.X/XXX/X.X/X.X', B: 'XX./X.X/XX./X.X/XX.', C: '.XX/X../X../X../.XX', D: 'XX./X.X/X.X/X.X/XX.', E: 'XXX/X../XX./X../XXX',
  F: 'XXX/X../XX./X../X..', G: '.XX/X../X.X/X.X/.XX', H: 'X.X/X.X/XXX/X.X/X.X', I: 'XXX/.X./.X./.X./XXX', J: '..X/..X/..X/X.X/.X.',
  K: 'X.X/X.X/XX./X.X/X.X', L: 'X../X../X../X../XXX', M: 'X...X/XX.XX/X.X.X/X...X/X...X', N: 'X..X/XX.X/X.XX/X..X/X..X', O: '.X./X.X/X.X/X.X/.X.',
  P: 'XX./X.X/XX./X../X..', Q: '.X./X.X/X.X/XX./.XX', R: 'XX./X.X/XX./X.X/X.X', S: '.XX/X../.X./..X/XX.', T: 'XXX/.X./.X./.X./.X.',
  U: 'X.X/X.X/X.X/X.X/XXX', V: 'X.X/X.X/X.X/X.X/.X.', W: 'X...X/X...X/X.X.X/XX.XX/X...X', X: 'X.X/X.X/.X./X.X/X.X', Y: 'X.X/X.X/.X./.X./.X.', Z: 'XXX/..X/.X./X../XXX',
  0: 'XXX/X.X/X.X/X.X/XXX', 1: '.X./XX./.X./.X./XXX', 2: 'XX./..X/.X./X../XXX', 3: 'XX./..X/.X./..X/XX.', 4: 'X.X/X.X/XXX/..X/..X',
  5: 'XXX/X../XX./..X/XX.', 6: '.XX/X../XXX/X.X/XXX', 7: 'XXX/..X/.X./.X./.X.', 8: 'XXX/X.X/XXX/X.X/XXX', 9: 'XXX/X.X/XXX/..X/XX.',
  '=': '.../XXX/.../XXX/...', '/': '..X/..X/.X./X../X..', '?': 'XX./..X/.X./.../.X.', '!': 'X/X/X/./X', '+': '.../.X./XXX/.X./...',
  '-': '.../.../XXX/.../...', '.': './././././X', ',': './././X/X', ':': './X/./X/.', '±': '.X./XXX/.X./.../XXX', '²': 'XX/.X/X./XX/..',
  '·': './././X/./', ' ': '../../../../..', '≠': '..X/XXX/.X./XXX/X..', '(': '.X/X./X./X./.X', ')': 'X./.X/.X/.X/X.'
}).forEach(([k, v]) => F3[k] = v.split('/'));
const ancho = s => [...s].reduce((a, ch) => a + (F3[ch] || F3[' '])[0].length + 1, -1);
function txt(c, s, x, y, k, n = 1e9, e = 1) {
  let i = 0;
  for (const ch of s) {
    if (i++ >= n) break;
    const g = F3[ch] || F3[' '];
    g.forEach((r, j) => { for (let q = 0; q < r.length; q++) if (r[q] === 'X') c.rect(x + q * e, y + j * e, e, e, k); });
    x += (g[0].length + 1) * e;
  }
}
const VISTO = ['....X', '...X.', 'X.X..', '.X...'], CRUZ = ['X...X', '.X.X.', '..X..', '.X.X.', 'X...X'];
const marca = (c, m, x, y, k) => m.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'X') c.px(x + i, y + j, k); });
const FOCO = ['.XYY.', 'XYYYY', 'XYYYY', 'YYYYY', '.YYy.', '.yyy.', '.MMM.', '.mmm.'];

// el aula: Newton a la izquierda mira a la pizarra de la derecha
const W = 112, H = 72, SUELO = 68, NX = 6, NY = 30, BX = 30, BY = 4, BW = 78, BH = 46;
const HOMBRO = [NX + 12, NY + 21], REPOSO = [[NX + 4, NY + 21], [NX, NY + 27], [NX, NY + 30]];
const fila = i => BY + 5 + i * 8;            // renglones de la pizarra
function aula() {
  const c = new Lienzo(W, H);
  c.capa(l => l.rect(2, SUELO, W - 4, 3, 'T').rect(2, SUELO + 2, W - 4, 1, 't'));
  c.capa(l => l.line(BX + 8, BY + BH, BX + 3, SUELO - 1, 'O', 2).line(BX + BW - 8, BY + BH, BX + BW - 3, SUELO - 1, 'O', 2));
  c.capa(l => l.rect(BX, BY, BW, BH, 'O').rect(BX, BY, BW, 1, 'G').rect(BX + 2, BY + 2, BW - 4, BH - 4, 'D').rect(BX + 2, BY + BH - 3, BW - 4, 1, 'D'));
  c.capa(l => l.rect(BX + 6, BY + BH, BW - 12, 2, 'o').rect(BX + BW - 18, BY + BH - 1, 5, 1, 'X'));
  return c;
}
// Newton de pie; el brazo cercano señala con el puntero hacia T (o se coloca donde diga o.mano)
function profe(c, o = {}) {
  let cerca = o.brazo;
  if (o.T) {
    const [tx, ty] = o.T, dx = tx - HOMBRO[0], dy = ty - HOMBRO[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
    const m = [HOMBRO[0] + ux * 9, HOMBRO[1] + uy * 9];
    c.capa(l => l.line(m[0] + ux * 3, m[1] + uy * 3, tx - ux * 2, ty - uy * 2, o.k || 'O', 1), false);
    if (o.k) c.px(tx - ux * 2, ty - uy * 2, 'K');   // punta del lápiz
    cerca = [HOMBRO, [HOMBRO[0] + ux * 4 + 2, HOMBRO[1] + uy * 4 + 3], m];
  }
  N.dePie(c, NX, NY, { lejos: o.lejos || REPOSO, cerca, ojos: o.ojos || 'der', boca: o.boca || 'normal', cabezaY: o.cy || 0 });
}
const parpadeo = (f, n) => f % n === n - 3;
const globo = (c, x, y, w, h, cola) => c.capa(l => { l.rect(x + 1, y, w - 2, h, 'X').rect(x, y + 1, w, h - 2, 'X'); cola.forEach(([i, j]) => l.px(i, j, 'X')); });

/* 1. Saludo: escribe quién es y saluda */
function saludo() {
  const cs = [], lineas = [['HOLA!', 'X'], ['SOY NEWTON,', 'X'], ['TU TUTOR', 'Y'], ['DE FISICA', 'Y']];
  for (let f = 0; f < 48; f++) {
    const c = aula(); let resto = f * 1.1;
    lineas.forEach(([s, k], i) => { const n = lim(R(resto), 0, s.length); txt(c, s, BX + 6, fila(i) + 2, k, n); resto -= s.length; });
    const ola = Math.sin(f * 0.8) * 3;
    profe(c, { brazo: [HOMBRO, [HOMBRO[0] + 4, HOMBRO[1] - 5], [HOMBRO[0] + 5 + ola, HOMBRO[1] - 13]], ojos: parpadeo(f, 24) ? 'cerrados' : f < 36 ? 'der' : 'feliz', boca: 'sonrisa' });
    cs.push(c);
  }
  return cs;
}

/* 2. Paso a paso: un paso cada vez, sin saltar al resultado */
function pasos() {
  const cs = [], ps = ['1 DATOS', '2 DIBUJO', '3 ECUACION', '4 RESULTADO'];
  for (let f = 0; f < 64; f++) {
    const c = aula(), act = Math.min(3, f / 13 | 0);
    txt(c, 'PASO A PASO', BX + 6, BY + 4, 'Y');
    for (let i = 0; i <= act; i++) {
      const n = i < act ? 99 : R((f - i * 13) * 1.4);
      txt(c, ps[i], BX + 10, fila(i + 1) + 1, 'X', n);
      if (i < act || f >= 58) marca(c, VISTO, BX + 12 + ancho(ps[i]), fila(i + 1) + 1, 'e');
    }
    const T = [BX + 8, fila(act + 1) + 3];
    profe(c, { T: f >= 58 ? null : T, brazo: f >= 58 ? [HOMBRO, [HOMBRO[0] + 3, HOMBRO[1] + 6], [HOMBRO[0] + 3, HOMBRO[1] + 9]] : null, ojos: parpadeo(f, 21) ? 'cerrados' : f >= 58 ? 'feliz' : 'der', boca: f >= 58 ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 3. Explícalo tú: el estudiante explica, Newton escucha y pregunta */
function explica() {
  const cs = [];
  for (let f = 0; f < 48; f++) {
    const c = aula();
    txt(c, 'EXPLICALO TU', BX + 6, BY + 4, 'Y');
    // globo del estudiante, que habla desde fuera de la escena
    globo(c, BX + 22, BY + 14, 50, 22, [[BX + 72, BY + 30], [BX + 73, BY + 31], [BX + 74, BY + 32]]);
    const hab = f < 16 ? f : f < 28 ? 16 : f < 40 ? 16 + (f - 28) : 28;
    for (let r = 0; r < 3; r++) { const w = lim(hab * 3.2 - r * 40, 0, 42); if (w > 0) c.rect(BX + 26, BY + 18 + r * 5, R(w), 2, 'M'); }
    const pregunta = f >= 16 && f < 28, listo = f >= 40;
    if (pregunta) { globo(c, NX + 14, NY - 13, 9, 9, [[NX + 15, NY - 4], [NX + 14, NY - 3]]); txt(c, '?', NX + 17, NY - 11, 'A'); }
    if (listo) { globo(c, NX + 14, NY - 13, 9, 9, [[NX + 15, NY - 4], [NX + 14, NY - 3]]); marca(c, VISTO, NX + 16, NY - 10, 'D'); }
    const asiente = !pregunta && !listo && (f >> 2) % 2;
    profe(c, { brazo: [HOMBRO, [HOMBRO[0] + 3, HOMBRO[1] + 4], [HOMBRO[0] - 1, HOMBRO[1] - 5]], cy: asiente ? 1 : 0, ojos: listo ? 'feliz' : pregunta ? 'arriba' : parpadeo(f, 15) ? 'cerrados' : 'der', boca: listo ? 'sonrisa' : pregunta ? 'o' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 4. Quiz: una pregunta a la vez, y la tarjeta se voltea */
function quiz() {
  const cs = [];
  for (let f = 0; f < 64; f++) {
    const c = aula(), q = Math.min(4, f / 12 | 0), p = f - q * 12, fin = f >= 60;
    txt(c, 'PREGUNTA ' + (q + 1) + '/5', BX + 6, BY + 4, 'Y');
    txt(c, '?', BX + 33, BY + 13, 'X', 1, 3);
    for (let i = 0; i < 5; i++) {
      const x = BX + 10 + i * 12, y = BY + 34;
      txt(c, String(i + 1), x, y, i === q && !fin ? 'Y' : 'C');
      if (i < q || (i === q && p >= 8) || fin) marca(c, VISTO, x + 4, y, 'e');
    }
    // la tarjeta en la mano: se encoge y vuelve a abrirse con el visto
    const giro = p >= 6 && p < 8, ab = giro ? 1 : 5, hx = HOMBRO[0] + 7, hy = HOMBRO[1] - 12;
    profe(c, { brazo: [HOMBRO, [HOMBRO[0] + 5, HOMBRO[1] - 3], [hx - 2, hy + 6]], ojos: parpadeo(f, 12) ? 'cerrados' : p >= 8 ? 'feliz' : 'der', boca: p >= 8 ? 'sonrisa' : 'normal' });
    c.capa(l => l.rect(hx + 3 - ab, hy - 4, ab * 2 + 1, 10, 'X'));
    if (!giro) { if (p >= 8 || fin) marca(c, VISTO, hx + 1, hy - 1, 'E'); else txt(c, '?', hx + 2, hy - 2, 'A'); }
    cs.push(c);
  }
  return cs;
}

/* 5. Revisa mi solución: recorre los pasos y marca el primer error */
function revisa() {
  const cs = [], ls = ['F = M A', 'A = 20 / 4', 'A = 6', 'V = A T'];
  for (let f = 0; f < 64; f++) {
    const c = aula(), r = Math.min(2, f / 12 | 0), hallado = f >= 30;
    txt(c, 'MI SOLUCION', BX + 6, BY + 4, 'Y');
    ls.forEach((s, i) => txt(c, s, BX + 10, fila(i + 1) + 1, i === 3 && hallado ? 'm' : 'X'));
    if (hallado) {
      const x0 = BX + 25.5, y0 = fila(3) + 3;
      for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283; c.px(x0 + 6 * Math.cos(t), y0 + 4 * Math.sin(t), 'A'); }
      if ((f >> 2) % 2 || f > 44) txt(c, '1ER ERROR', BX + 40, fila(3) + 1, 'H');
    }
    const T = hallado ? [BX + 24, fila(3) + 3] : [BX + 8, fila(r + 1) + 3];
    profe(c, { T, ojos: f >= 30 && f < 36 ? 'sorpresa' : parpadeo(f, 17) ? 'cerrados' : 'der', boca: f >= 30 && f < 36 ? 'o' : hallado ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 6. Variantes: el mismo problema con otro ángulo */
function variantes() {
  const cs = [], ang = [15, 30, 45], L = 42, x0 = BX + 8, y0 = BY + BH - 7;
  for (let f = 0; f < 64; f++) {
    const c = aula(), v = Math.min(2, f / 21 | 0), p = f - v * 21, th = ang[v] * Math.PI / 180;
    const bx = L * Math.cos(th), by = L * Math.sin(th);
    txt(c, 'VARIANTE ' + (v + 1), BX + BW - 6 - ancho('VARIANTE 1'), BY + 4, 'Y');
    c.line(x0, y0, x0 + bx, y0, 'X').line(x0, y0, x0, y0 - by, 'X').line(x0, y0 - by, x0 + bx, y0, 'X');
    txt(c, String(ang[v]), R(x0 + bx) + 5, y0 - 6, 'C');
    for (let a = 0; a <= 6; a++) { const t = Math.PI - th * a / 6; c.px(x0 + bx + 9 * Math.cos(t), y0 - 9 * Math.sin(t), 'C'); }
    const s = lim(0.5 * Math.sin(th) * (Math.max(0, p - 5) / 3.2) ** 2 / 6, 0, 0.82);
    const px = x0 + bx * s, py = y0 - by + by * s, nx = Math.sin(th), ny = -Math.cos(th);
    c.capa(l => { for (let a = -2; a <= 2; a++) for (let b = 0; b <= 4; b++) l.px(px + 2 + a * Math.cos(th) + (b + 1) * nx + 2, py + a * Math.sin(th) + (b + 1) * ny + 1, 'F'); });
    profe(c, { T: [R(px) + 3, R(py) - 4], ojos: parpadeo(f, 21) ? 'cerrados' : 'der', boca: p > 14 ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 7. Comprobar con física: las unidades delatan la ecuación equivocada */
function unidades() {
  const cs = [];
  for (let f = 0; f < 48; f++) {
    const c = aula(), b = f >= 24;
    txt(c, 'UNIDADES', BX + 6, BY + 4, 'Y');
    txt(c, 'F = M A', BX + 8, fila(1) + 1, 'X', R(f * 0.8));
    if (f >= 9) txt(c, 'N = KG M/S²', BX + 8, fila(2) + 1, 'C', R((f - 9) * 0.9));
    if (f >= 19) marca(c, VISTO, BX + 12 + ancho('N = KG M/S²'), fila(2) + 1, 'e');
    if (b) txt(c, 'F = M V', BX + 8, fila(3) + 1, 'X', R((f - 24) * 0.8));
    if (f >= 33) txt(c, 'N ≠ KG M/S', BX + 8, fila(4) + 1, 'C', R((f - 33) * 0.9));
    if (f >= 43) marca(c, CRUZ, BX + 12 + ancho('N ≠ KG M/S'), fila(4), 'A');
    const T = [BX + 8, fila(f < 9 ? 1 : f < 24 ? 2 : f < 33 ? 3 : 4) + 3];
    profe(c, { T, ojos: f >= 43 ? 'sorpresa' : parpadeo(f, 19) ? 'cerrados' : f >= 19 && f < 24 ? 'feliz' : 'der', boca: f >= 43 ? 'o' : f >= 19 && f < 24 ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 8. El laboratorio: datos con barras de error y la recta de ajuste */
function lab() {
  const cs = [], ox = BX + 12, oy = BY + BH - 8, pts = [[8, 5, 2], [20, 10, 2], [32, 15, 3], [44, 19, 2], [56, 25, 2]];
  for (let f = 0; f < 64; f++) {
    const c = aula(), n = Math.min(5, f / 8 | 0);
    txt(c, 'DATOS ± ERROR', BX + 6, BY + 4, 'Y');
    c.line(ox, oy, ox + 60, oy, 'X').line(ox, oy, ox, oy - 29, 'X');
    pts.slice(0, n).forEach(([x, y, e]) => { c.line(ox + x, oy - y - e, ox + x, oy - y + e, 'C').line(ox + x - 1, oy - y - e, ox + x + 1, oy - y - e, 'C').line(ox + x - 1, oy - y + e, ox + x + 1, oy - y + e, 'C'); c.rect(ox + x - 1, oy - y - 1, 2, 2, 'Y'); });
    if (f >= 42) { const t = lim((f - 42) / 10); c.line(ox + 2, oy - 2, ox + 2 + 60 * t, oy - 2 - 25 * t, 'H'); }
    const [x, y] = pts[Math.min(4, Math.max(0, n - 1))], T = f >= 42 ? [ox + 2 + 60 * lim((f - 42) / 10), oy - 2 - 25 * lim((f - 42) / 10)] : [ox + x, oy - y + 5];
    profe(c, { T: [R(T[0]), R(T[1]) + 3], ojos: parpadeo(f, 23) ? 'cerrados' : f >= 54 ? 'feliz' : 'der', boca: f >= 54 ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

/* 9. El plan: estudia en días seguidos y repasa a los 1, 3 y 7 días */
function plan() {
  const cs = [], rep = [2, 4, 8, 11, 15, 18], est = [1, 3, 6, 9, 13, 16, 20], cw = 9, ch = 8, gx = BX + 8, gy = BY + 13;
  for (let f = 0; f < 64; f++) {
    const c = aula(), hoy = Math.min(20, f / 3 | 0);
    txt(c, 'PLAN DE REPASO', BX + 6, BY + 4, 'Y');
    for (let d = 0; d < 21; d++) {
      const x = gx + (d % 7) * cw, y = gy + (d / 7 | 0) * ch;
      c.rect(x, y, cw - 1, 1, 'E').rect(x, y, 1, ch - 1, 'E');
      if (d <= hoy) {
        if (est.includes(d)) c.rect(x + 2, y + 2, cw - 4, ch - 4, 'C');
        if (rep.includes(d)) { c.rect(x + 3, y + 2, 3, 4, 'Y').rect(x + 2, y + 3, 5, 2, 'Y'); }
      }
    }
    c.rect(gx, gy + 3 * ch, 7 * cw, 1, 'E').rect(gx + 7 * cw - 1, gy, 1, 3 * ch, 'E');
    // el prontuario en la mano lejana
    profe(c, { T: [gx + (hoy % 7) * cw + 4, gy + (hoy / 7 | 0) * ch + 4], lejos: [[NX + 4, NY + 21], [NX - 1, NY + 25], [NX + 2, NY + 23]], ojos: parpadeo(f, 22) ? 'cerrados' : f >= 60 ? 'feliz' : 'der', boca: f >= 60 ? 'sonrisa' : 'normal' });
    c.capa(l => l.rect(NX - 3, NY + 18, 7, 9, 'n').rect(NX - 2, NY + 19, 5, 7, 'N').rect(NX - 1, NY + 21, 3, 1, 'X'));
    cs.push(c);
  }
  return cs;
}

/* 10. Intenta primero: piensa con el reloj y luego llega la idea */
function intenta() {
  const cs = [], cx = BX + BW / 2 + 12, cy = BY + 24, r = 11;
  for (let f = 0; f < 64; f++) {
    const c = aula(), t = lim(f / 46), idea = f >= 46;
    txt(c, 'INTENTA PRIMERO', BX + 6, BY + 4, 'Y');
    for (let a = 0; a < 48; a++) { const q = a / 48 * 6.283; c.px(cx + r * Math.cos(q), cy + r * Math.sin(q), 'X'); }
    for (let a = 0; a < 12; a++) { const q = a / 12 * 6.283; c.px(cx + (r - 2) * Math.cos(q), cy + (r - 2) * Math.sin(q), 'C'); }
    for (let a = 0; a <= R(t * 30); a++) { const q = -Math.PI / 2 + a / 30 * 6.283; for (let rr = 3; rr < r - 3; rr += 2) c.px(cx + rr * Math.cos(q), cy + rr * Math.sin(q), 'E'); }
    const q = -Math.PI / 2 + t * 6.283; c.line(cx, cy, cx + (r - 3) * Math.cos(q), cy + (r - 3) * Math.sin(q), 'Y');
    txt(c, '10 MIN', cx - 11, cy + r + 4, 'C');
    // a la izquierda, su propio intento en papel
    txt(c, 'MI', BX + 8, fila(2), 'X'); txt(c, 'INTENTO', BX + 8, fila(3) - 1, 'X');
    for (let i = 0; i < 3; i++) { const w = lim(f * 0.9 - i * 12, 0, 18); if (w > 0) c.rect(BX + 8, fila(4) - 2 + i * 3, R(w), 1, 'M'); }
    if (idea) { const y = NY - 11 + ((f >> 2) % 2); c.capa(l => l.spr(FOCO, NX + 14, y)); if ((f >> 1) % 2) [[-3, 2], [7, 2], [2, -3]].forEach(([i, j]) => c.px(NX + 14 + i, y + j, 'Y')); }
    profe(c, { brazo: idea ? [HOMBRO, [HOMBRO[0] + 4, HOMBRO[1] - 5], [HOMBRO[0] + 5, HOMBRO[1] - 13]] : [HOMBRO, [HOMBRO[0] + 3, HOMBRO[1] + 4], [HOMBRO[0] - 1, HOMBRO[1] - 5]], ojos: idea ? 'feliz' : parpadeo(f, 14) ? 'cerrados' : 'arriba', boca: idea ? 'sonrisa' : 'plana' });
    cs.push(c);
  }
  return cs;
}


/* 11. Tu informe: tú escribes; Newton marca con lápiz rojo y tú corriges */
function informe() {
  const cs = [], sx = BX + 6, sy = BY + 11, sw = 48, sh = 31, fy = i => sy + 4 + i * 6, ancho0 = [38, 30, 40, 11, 34];
  for (let f = 0; f < 64; f++) {
    const c = aula(), esc = lim(f / 14), q1 = f >= 16, ok1 = f >= 30, q2 = f >= 36, ok2 = f >= 50;
    txt(c, 'MI INFORME', BX + 6, BY + 4, 'Y');
    c.rect(sx, sy, sw, sh, 'X').rect(sx, sy, sw, 1, 'x');
    ancho0.forEach((w, i) => {
      let k = 'M', ww = w;
      if (i === 1 && ok1) { k = 'm'; ww = R(lim((f - 30) / 5) * 22); }
      const v = lim(esc * 5 - i, 0, 1); if (v > 0 && ww > 0) c.rect(sx + 4, fy(i), R(ww * v), 2, k);
    });
    if (q1) {  // frase vaga: interrogación roja en el margen, luego visto
      if (ok1) marca(c, VISTO, sx + sw + 3, fy(1) - 1, 'e'); else txt(c, '?', sx + sw + 4, fy(1) - 2, 'A');
      if (!ok1) c.rect(sx + 4, fy(1) + 3, 28, 1, 'A');
    }
    if (q2) {  // número sin unidades: círculo rojo; luego aparecen las unidades
      txt(c, '9.8', sx + 18, fy(3) - 1, 'K');
      if (!ok2) { for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283; c.px(sx + 22 + 8 * Math.cos(t), fy(3) + 1 + 5 * Math.sin(t), 'A'); } txt(c, '?', sx + sw + 4, fy(3) - 2, 'A'); }
      else { txt(c, 'M/S²', sx + 29, fy(3) - 1, 'n', R((f - 50) * 0.6)); marca(c, VISTO, sx + sw + 3, fy(3) - 1, 'e'); }
    }
    const T = f < 16 ? [sx + 4 + R(esc * 30), fy(Math.min(4, esc * 5 | 0)) + 1] : !ok1 ? [sx + sw + 5, fy(1)] : !q2 ? [sx + 20, fy(1) + 1] : !ok2 ? [sx + 22, fy(3) + 1] : [sx + sw + 5, fy(3)];
    const lee = f < 16 || (ok1 && !q2) || ok2;
    profe(c, { T: f >= 52 ? null : T, brazo: f >= 52 ? [HOMBRO, [HOMBRO[0] + 3, HOMBRO[1] + 6], [HOMBRO[0] + 3, HOMBRO[1] + 9]] : null, k: 'A', ojos: f >= 58 ? 'feliz' : parpadeo(f, 19) ? 'cerrados' : (f >= 16 && f < 20) || (f >= 36 && f < 40) ? 'sorpresa' : 'der', boca: f >= 58 || (lee && f >= 30) ? 'sonrisa' : 'normal' });
    cs.push(c);
  }
  return cs;
}

module.exports = [['tutor-saludo', saludo], ['tutor-pasos', pasos], ['tutor-explica', explica], ['tutor-quiz', quiz], ['tutor-revisa', revisa],
  ['tutor-variantes', variantes], ['tutor-unidades', unidades], ['tutor-lab', lab], ['tutor-plan', plan], ['tutor-intenta', intenta], ['tutor-informe', informe]];
