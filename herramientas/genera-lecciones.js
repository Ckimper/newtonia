// Genera las lecciones web (lecciones/<carpeta>/<id>.html) a partir de los .tex de los repasos
// y enlaza los títulos en cursos.html. Se puede correr las veces que haga falta.
//   node herramientas/genera-lecciones.js            todas
//   node herramientas/genera-lecciones.js I3.1 F4.2  solo esas
// Necesita MiKTeX (pdflatex y pdftocairo). No publicar la carpeta herramientas\.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');

const SITIO = path.join(__dirname, '..');
const REPASOS = 'D:/ClaudeLand/02-Academico/Repasos-UPR6';
const CACHE = path.join(os.tmpdir(), 'newtonia-figuras');
const YA_ESCRITAS = { 'I2-4': 'mecanica-segunda-ley.html', 'F3-1': 'mecanica-segunda-ley.html' };
fs.mkdirSync(CACHE, { recursive: true });

/* ---------- utilidades de LaTeX ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sinComentarios = s => s.replace(/(^|[^\\])((?:\\\\)*)%.*$/gm, '$1$2');
function grupo(s, i) {                      // s[i] es '{' (o hay espacios antes): devuelve [contenido, fin]
  while (/\s/.test(s[i])) i++;
  if (s[i] !== '{') throw new Error('se esperaba { en: ' + s.slice(i - 30, i + 30));
  let n = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '{') n++;
    else if (s[j] === '}' && --n === 0) return [s.slice(i + 1, j), j + 1];
  }
  throw new Error('llave sin cerrar: ' + s.slice(i, i + 60));
}
function entorno(s, i, nombre) {            // i apunta justo después de \begin{nombre}
  const re = new RegExp('\\\\(begin|end)\\{' + nombre.replace('*', '\\*') + '\\}', 'g');
  re.lastIndex = i; let n = 1, m;
  while ((m = re.exec(s))) { n += m[1] === 'begin' ? 1 : -1; if (!n) return [s.slice(i, m.index), re.lastIndex]; }
  throw new Error('entorno sin cerrar: ' + nombre);
}
function mate(t) {                          // macros propias -> KaTeX
  for (const [mac, f] of [['unit', x => '\\,\\mathrm{' + x + '}'], ['dimn', x => '[\\,' + x + '\\,]'], ['vec', x => '\\boldsymbol{' + x + '}']]) {
    let k;
    while ((k = t.search(new RegExp('\\\\' + mac + '(?![a-zA-Z])'))) >= 0) {
      let i = k + mac.length + 1; while (t[i] === ' ') i++;
      let arg, fin;
      if (t[i] === '{') [arg, fin] = grupo(t, i);
      else { const m = /^(\\[a-zA-Z]+|.)/.exec(t.slice(i)); arg = m[1]; fin = i + arg.length; }
      t = t.slice(0, k) + f(arg) + t.slice(fin);
    }
  }
  return t.replace(/(\\[,;:!])(?=\s*[\^'_])/g, '$1{}');   // KaTeX no admite ^ ni ' tras un espacio
}

/* ---------- texto -> HTML ---------- */
const COLOR = { azul: 'nwt-azul', verde: 'nwt-verde', naranja: 'nwt-naranja', rojo: 'nwt-rojo' };
function convertidor(figs) {
  const guard = [], mates = [];
  const guarda = h => '\u0001' + (guard.push(h) - 1) + '\u0002';
  const repone = h => { while (/\u0001\d+\u0002/.test(h)) h = h.replace(/\u0001(\d+)\u0002/g, (_, i) => guard[+i]); return h; };

  function prepara(s) {                     // saca figuras y fórmulas antes de leer el texto
    s = s.replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g, x => guarda('\u0003' + (figs.push(x) - 1) + '\u0004'));
    s = s.replace(/\\\$/g, '\u0005');
    const m = (t, disp) => {
      const tex = mate(t.replace(/\u0005/g, '\\$').trim());
      mates.push([tex, disp]);
      return guarda(disp ? '<div class="nw-eq">\\[' + esc(tex) + '\\]</div>' : '\\(' + esc(tex) + '\\)');
    };
    s = s.replace(/(?<!\\)\\\[([\s\S]*?)\\\]/g, (a, t) => m(t, true));
    s = s.replace(/(?<!\\)\$((?:\\[\s\S]|[^$\\])+)\$/g, (a, t) => m(t, false));
    return s;
  }

  function tabla(cuerpo) {
    let [, fin] = grupo(cuerpo, 0);
    const filas = cuerpo.slice(fin).split(/\\\\(?:\[[^\]]*\])?/);
    let h = '', cab = false;
    for (let f of filas) {
      const linea = /\\hline/.test(f); f = f.replace(/\\hline/g, '').trim();
      if (linea && h) { h = h.replace(/<tr>(?![\s\S]*<tr)/, '<tr class="nwt-cab">'); cab = true; }
      if (!f) continue;
      h += '<tr>' + f.split(/(?<!\\)&/).map(c => {
        let span = '';
        const mc = /^\s*\\multicolumn/.exec(c);
        if (mc) { let n, a, t, i = mc[0].length; [n, i] = grupo(c, i);[a, i] = grupo(c, i);[t] = grupo(c, i); span = ' colspan="' + n + '"'; c = t; }
        return '<td' + span + '>' + enLinea(c) + '</td>';
      }).join('') + '</tr>';
    }
    return '<div class="nw-tablewrap"><table class="nw-table nwt-tabla">' + h + '</table></div>';
  }

  function bloque(s) {
    let out = '', par = '';
    const cierra = () => { if (par.replace(/<br>|\s/g, '')) out += '<p>' + par.trim().replace(/(<br>\s*)+$/, '') + '</p>'; par = ''; };
    const blq = h => { cierra(); out += h; };
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\n') { if (/^\n[ \t]*\n/.test(s.slice(i))) cierra(); else par += ' '; i++; continue; }
      if (c === '{') { const [t, f] = grupo(s, i); const d = bloque(t); i = f;
        if (/^<p>[\s\S]*<\/p>$/.test(d) && d.indexOf('<p>', 1) < 0) par += d.slice(3, -4); else blq(d); continue; }
      if (c === '~') { par += '&nbsp;'; i++; continue; }
      if (c === '\u0001') {
        const f = s.indexOf('\u0002', i), h = guard[+s.slice(i + 1, f)];
        if (h[0] === '\u0003') blq('<div class="nwt-fig">' + h + '</div>');
        else if (h.startsWith('<div')) blq(h); else par += h;
        i = f + 1; continue;
      }
      if (c !== '\\') {
        const m = /^[^\\{}\n~\u0001]+/.exec(s.slice(i)) || [c];
        par += esc(m[0]).replace(/---/g, '—').replace(/--/g, '–').replace(/``/g, '“').replace(/''/g, '”'); i += m[0].length; continue;
      }
      const m = /^\\([a-zA-Z]+\*?|[\s\S])/.exec(s.slice(i)); const cmd = m[1]; i += m[0].length;
      const arg = () => { const [t, f] = grupo(s, i); i = f; return t; };
      const opcional = () => { const o = /^\s*\[[^\]]*\]/.exec(s.slice(i)); if (o) i += o[0].length; };
      if (cmd === 'begin') {
        const env = arg();
        let titulo = null; if (env === 'ejemplo') titulo = arg();
        opcional();
        const [t, f] = entorno(s, i, env); i = f;
        if (env === 'itemize' || env === 'enumerate') {
          const tag = env === 'itemize' ? 'ul' : 'ol';
          blq('<' + tag + '>' + t.split(/\\item(?![a-zA-Z])/).slice(1).map(x => '<li>' + desenvuelve(bloque(x.trim())) + '</li>').join('') + '</' + tag + '>');
        } else if (env === 'center') blq('<div class="nwt-centro">' + bloque(t) + '</div>');
        else if (env === 'tabular') blq(tabla(t));
        else if (env === 'ejemplo') blq('<div class="nwt-caja nwt-ejemplo"><h4>Ejemplo resuelto: ' + enLinea(titulo) + '</h4>' + bloque(t) + '</div>');
        else if (env === 'ideaclave') blq('<div class="nwt-caja nwt-idea"><h4>Idea clave</h4>' + bloque(t) + '</div>');
        else if (env === 'errores') blq('<div class="nwt-caja nwt-errores"><h4>Errores comunes</h4>' + bloque(t) + '</div>');
        else if (env === 'tcolorbox') blq('<div class="nwt-caja">' + bloque(t) + '</div>');
        else throw new Error('entorno no previsto: ' + env);
        continue;
      }
      if (cmd === 'seccion') blq('<h3>' + enLinea(arg()).replace(/^\d+\.\s*/, '') + '</h3>');
      else if (cmd === 'textbf') par += '<b>' + enLinea(arg()) + '</b>';
      else if (cmd === 'textit' || cmd === 'emph') par += '<i>' + enLinea(arg()) + '</i>';
      else if (cmd === 'texttt') par += '<code>' + enLinea(arg()) + '</code>';
      else if (cmd === 'textcolor') { const col = arg(); par += '<span class="' + (COLOR[col] || '') + '">' + enLinea(arg()) + '</span>'; }
      else if (cmd === 'text' || cmd === 'mbox') par += enLinea(arg());
      else if (cmd === 'textsuperscript') par += '<sup>' + enLinea(arg()) + '</sup>';
      else if (cmd === 'color') arg();
      else if (cmd === 'vspace' || cmd === 'hspace' || cmd === 'vspace*' || cmd === 'hspace*' || cmd === 'needspace') arg();
      else if (cmd === 'setlength') { arg(); arg(); }
      else if (cmd === '\\') { opcional(); par += '<br>'; }
      else if (cmd === 'par' || cmd === 'medskip' || cmd === 'smallskip' || cmd === 'bigskip') cierra();
      else if (cmd === 'quad') par += '&emsp;';
      else if (cmd === 'qquad') par += '&emsp;&emsp;';
      else if (cmd === 'textbullet') par += '•';
      else if (cmd === 'textdegree') par += '°';
      else if (cmd === 'ldots' || cmd === 'dots') par += '…';
      else if (cmd === 'textbackslash') par += '\\';
      else if (cmd === 'AA') par += 'Å';
      else if (cmd === 'checkmark') par += '✓';
      else if (cmd === 'S') par += '§';
      else if ('%&#_{}'.includes(cmd)) par += esc(cmd);
      else if (cmd === ',' || cmd === ';' || cmd === ':') par += '&thinsp;';
      else if (cmd === '@' || cmd === '-' || cmd === '/' || cmd === '!') { }
      else if (/^\s$/.test(cmd)) par += ' ';
      else if (/^(small|footnotesize|large|Large|normalsize|centering|noindent|bfseries|itshape|scriptsize|linewidth|hfill)$/.test(cmd)) { if (cmd === 'hfill') par += ' '; }
      else throw new Error('comando no previsto: \\' + cmd + ' en «' + s.slice(i - 40, i + 40) + '»');
    }
    cierra();
    return out.replace(/\u0005/g, '$');
  }
  const desenvuelve = h => h.replace(/^<p>([\s\S]*?)<\/p>/, '$1');
  const enLinea = s => bloque(s).replace(/<\/p><p>/g, '<br>').replace(/<\/?p>/g, '');

  return { prepara, bloque, enLinea, repone, mates };
}

/* paquetes y estilos de figura del preámbulo del curso de la lección */
function estilos(id) {
  const curso = path.join(carpetas[id], '..', '..');
  const p = fs.readFileSync(path.join(curso, 'comun', 'preambulo.tex'), 'utf8').replace(/\r/g, '');
  return (p.match(/^\\(usetikzlibrary|usepackage\[american\]\{circuitikz\}).*$/mg) || []).join('\n') + '\n' +
    p.slice(p.indexOf('% Estilos de figura comunes'));
}

/* ---------- figuras TikZ -> SVG (todas las de una lección en un solo PDF) ---------- */
function figuras(figs, extra, id) {
  if (!figs.length) return [];
  const doc = '\\documentclass[11pt,tikz,border=2pt]{standalone}\n\\usepackage[utf8]{inputenc}\\usepackage[T1]{fontenc}\n' +
    '\\usepackage[spanish,es-noshorthands]{babel}\\usepackage{lmodern,amsmath,amssymb,xcolor,cancel}\n' +
        '\\definecolor{azul}{RGB}{20,60,120}\\definecolor{verde}{RGB}{0,110,60}\\definecolor{naranja}{RGB}{200,100,0}\\definecolor{rojo}{RGB}{170,20,20}\n' +
    '\\newcommand{\\unit}[1]{\\,\\mathrm{#1}}\\renewcommand{\\vec}[1]{\\boldsymbol{#1}}\\newcommand{\\dimn}[1]{[\\,#1\\,]}\n' +
    estilos(id) + '\n' +
    extra + '\n\\begin{document}\n' + figs.join('\n') + '\n\\end{document}\n';
  const dir = path.join(CACHE, id + '-' + crypto.createHash('md5').update(doc).digest('hex').slice(0, 10));
  const svg = k => path.join(dir, k + '.svg');
  if (!fs.existsSync(svg(figs.length))) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'f.tex'), doc);
    execFileSync('pdflatex', ['-interaction=nonstopmode', '-halt-on-error', 'f.tex'], { cwd: dir, stdio: 'ignore' });
    const pags = +(/\((\d+) pages?/.exec(fs.readFileSync(path.join(dir, 'f.log'), 'latin1')) || [])[1];
    if (pags !== figs.length) throw new Error(id + ': ' + figs.length + ' figuras y ' + pags + ' páginas');
    for (let k = 1; k <= figs.length; k++) execFileSync('pdftocairo', ['-svg', '-f', '' + k, '-l', '' + k, 'f.pdf', k + '.svg'], { cwd: dir });
  }
  return figs.map((_, n) => {
    const p = 'f' + id + '-' + (n + 1) + '-';
    return fs.readFileSync(svg(n + 1), 'utf8').replace(/<\?xml[^>]*>\s*/, '')
      .replace(/\bid="/g, 'id="' + p).replace(/href="#/g, 'href="#' + p).replace(/url\(#/g, 'url(#' + p)
      .replace(/-?\d+\.\d{3,}/g, x => String(Math.round(x * 100) / 100))
      .replace(/<svg([^>]*?) width="([\d.]+)(?:pt)?" height="([\d.]+)(?:pt)?"/, (a, r, w, h) =>
        '<svg' + r + ' width="' + Math.round(w * 1.5) + '" height="' + Math.round(h * 1.5) + '" role="img" aria-label="Figura"');
  });
}

/* ---------- lectura de los .tex de una lección ---------- */
const CURSOS = ['FISI3171_Repasos', 'FISI3172_Repasos', 'Newtonia_Fisica_Repasos'];
const carpetas = {};
for (const c of CURSOS) for (const d of fs.readdirSync(path.join(REPASOS, c, 'Lecciones')))
  carpetas[d.split('_')[0].replace('.', '-')] = path.join(REPASOS, c, 'Lecciones', d);

function lee(id, tipo) {
  const s = fs.readFileSync(path.join(carpetas[id], tipo + '_' + id + '.tex'), 'utf8').replace(/\r/g, '');
  const [pre, resto] = s.split('\\begin{document}');
  return { extra: pre.replace(/\\documentclass[^\n]*|\\input\{[^}]*\}|\\newcommand\{\\cursoenc\}[^\n]*/g, '').trim(),
    cuerpo: sinComentarios(resto.split('\\end{document}')[0]) };
}
function ejercicios(cuerpo) {
  const L = [], re = /\\(problemafig|problema)(?![a-zA-Z])/g;
  let m;
  while ((m = re.exec(cuerpo))) {
    let i = re.lastIndex, texto, fig = '', f = '';
    if (m[1] === 'problemafig') { [, i] = grupo(cuerpo, i);[texto, i] = grupo(cuerpo, i);[fig, i] = grupo(cuerpo, i); }
    const resto = cuerpo.slice(i), corte = resto.search(/\\(problemafig|problema|basico|intermedio|avanzado)(?![a-zA-Z])/);
    let zona = corte < 0 ? resto : resto.slice(0, corte);
    const k = zona.indexOf('\\begin{formulas}');
    if (k >= 0) { [f] = entorno(zona, k + 16, 'formulas'); zona = zona.slice(0, k); }
    L.push({ t: (texto === undefined ? zona : texto).trim(), fig, f: f.trim() });
  }
  return L;
}
function respuestas(cuerpo) {
  const L = [], re = /\\resp\{/g;
  let m;
  while ((m = re.exec(cuerpo))) { let [, i] = grupo(cuerpo, m.index + 5); const [t] = grupo(cuerpo, i); L.push(t); }
  return L;
}

/* ---------- datos del temario (cursos.html) ---------- */
let cursos = fs.readFileSync(path.join(SITIO, 'cursos.html'), 'utf8');
const temas = [];
{
  const re = /<(?:details|section)[^>]*class="nw-area[^"]*"[^>]*id="([if]\d+)"|<h2[^>]*?(?:data-en="([^"]*)")?[^>]*>([\s\S]*?)<\/h2>|<li class="ready[^"]*">([\s\S]*?)<\/li>/g;
  let m, modulo = null;
  while ((m = re.exec(cursos))) {
    if (m[1]) modulo = { id: m[1] };
    else if (m[3] !== undefined && modulo && !modulo.es) { const h = /data-en="([^"]*)"[^>]*>([^<]*)</.exec(m[0]); if (h) { modulo.en = h[1]; modulo.es = h[2].trim(); } }
    else if (m[4]) {
      const li = m[4], id = (/data-pdf="([^"]+)"/.exec(li) || [])[1];
      if (!id) continue;
      const tit = /<(?:span|a)\b[^>]*?data-en="([^"]*)"[^>]*>([^<]*)</.exec(li);
      const pdfs = li.slice(li.indexOf('<span class="nw-pdfs"'));
      const car = /repasos\/((?:ing|fis)-\d+)\//.exec(pdfs)[1];
      temas.push({ id, en: tit[1], es: tit[2], modulo, pdfs, car, url: YA_ESCRITAS[id] || 'lecciones/' + car + '/' + id + '.html' });
    }
  }
}

/* ---------- plantilla: menú y pie salen de la lección modelo ---------- */
const modelo = fs.readFileSync(path.join(SITIO, 'mecanica-segunda-ley.html'), 'utf8').replace(/\r/g, '');
const local = h => h.replace(/\b(href|src)="(?!https?:|#|mailto:|\.\.\/)([^"]*)"/g, '$1="../../$2"');
const trozo = (a, b) => modelo.slice(modelo.indexOf(a), modelo.indexOf(b));
const menu = local(trozo('<div class="header_section', '<nav class="lab-subnav"'))
  .replace('class="nav-item"><a class="nav-link" href="../../cursos.html"', 'class="nav-item active"><a class="nav-link" href="../../cursos.html"');
const pie = local(trozo('<footer class="footer_section', '<script src="js/jquery.min.js">'));
const cabeza = local(modelo.slice(modelo.indexOf('<link rel="icon"'), modelo.indexOf('</head>')));
const attr = s => s.replace(/"/g, '&quot;');
const T = (tag, en, es, cls) => '<' + tag + (cls ? ' class="' + cls + '"' : '') + ' data-en="' + attr(en) + '">' + es + '</' + tag + '>';

function pagina(t, i) {
  const figs = [], cv = convertidor(figs);
  const teo = lee(t.id, 'Teoria'), bas = lee(t.id, 'Basicos'), pra = lee(t.id, 'Practica'), res = lee(t.id, 'Respuestas');
  const extra = [...new Set([teo, bas, pra].map(x => x.extra).filter(Boolean))].join('\n').replace(/\\newcommand/g, '\\providecommand');
  const quita = s => s.replace(/\\titulor?\{[^\n]*/, '');
  const prep = s => cv.prepara(s);
  const B = ejercicios(prep(bas.cuerpo)), P = ejercicios(prep(pra.cuerpo));
  const R = respuestas(prep(res.cuerpo));
  if (B.length !== 12 || P.length !== 20 || R.length !== 32) throw new Error(t.id + ': cantidades ' + [B.length, P.length, R.length]);

  let teoria = prep(quita(teo.cuerpo)).replace(/\\titulor?(\{[^{}]*\}){4}/, '');
  teoria = cv.bloque(teoria.slice(teoria.indexOf('\\seccion')));
  const bc = prep(bas.cuerpo);
  const k = bc.indexOf('\\begin{formulario}');
  const formulario = cv.bloque(entorno(bc, k + 18, 'formulario')[0]);
  const datos = /\\begin\{tcolorbox\}\[[\s\S]*?Datos[\s\S]*?\]\n([\s\S]*?)\\end\{tcolorbox\}/.exec(prep(pra.cuerpo));

  const ej = (p, n, r) => '<article class="nwt-ej"><h4>' + T('span', 'Exercise ' + n, 'Ejercicio ' + n) + '</h4>' +
    cv.bloque(p.t) + (p.fig ? cv.bloque(p.fig) : '') +
    (p.f ? '<details><summary data-en="Formulas you need">Fórmulas necesarias</summary><div>' + cv.bloque(p.f) + '</div></details>' : '') +
    '<details class="nwt-resp"><summary data-en="Show answer">Ver respuesta</summary><div>' + cv.bloque(r) + '</div></details></article>';

  const niveles = [['Basic', 'Básico', 'nwt-verde', 0], ['Intermediate', 'Intermedio', 'nwt-naranja', 7], ['Advanced', 'Avanzado', 'nwt-rojo', 14]];
  const hrefT = x => x ? (YA_ESCRITAS[x.id] ? '../../' + x.url : '../' + x.car + '/' + x.id + '.html') : '';
  const prev = temas[i - 1] && temas[i - 1].id[0] === t.id[0] ? temas[i - 1] : null;
  const next = temas[i + 1] && temas[i + 1].id[0] === t.id[0] ? temas[i + 1] : null;
  const num = t.id.replace('-', '.');
  const desc = 'Lección ' + num + ' de Newtonia: ' + t.es + '. Teoría, ejercicios y respuestas.';

  let html = '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title data-en="' + attr(t.en) + ' | Newtonia">' + t.es + ' | Newtonia</title>\n<meta name="description" content="' + attr(desc) + '">\n' +
    cabeza + '</head>\n<body>\n' + menu +
    '<nav class="lab-subnav" aria-label="En esta lección" data-en-aria-label="In this lesson"><div class="container">' +
    '<a href="#teoria" data-en="Theory">Teoría</a><a href="#basicos" data-en="Basics">Básicos</a><a href="#practica" data-en="Practice">Práctica</a><a href="#final" data-en="PDF and next">PDF y siguiente</a></div></nav>\n' +
    '<main class="nw-main">\n<header class="nw-head nw-lesson-head"><div class="container"><div class="nw-head-text">' +
    '<p class="nw-crumb no-print"><a href="../../cursos.html" data-en="Courses">Cursos</a> <span aria-hidden="true">/</span> <a href="../../cursos.html#' + t.modulo.id + '" data-en="' + attr(t.modulo.en || '') + '">' + (t.modulo.es || '') + '</a></p>' +
    '<h1 class="frsm-title" data-en="' + attr(t.en) + '">' + t.es + '</h1>' +
    '<p class="frsm-lead">' + T('span', 'Lesson ' + num, 'Lección ' + num) + '</p></div>' + escena(t.modulo.id) + '</div></header>\n' +
    '<div class="container nw-lesson"><div class="nw-body" lang="es">\n' +
    '<p class="nw-state" data-only="en">The text of this lesson is available in Spanish only.</p>\n' +
    '<section id="teoria"><h2 data-en="Theory">Teoría</h2>' + teoria + '</section>\n' +
    '<section id="basicos"><h2 data-en="Basic exercises">Ejercicios básicos</h2>' +
    '<p data-en="Each one uses a single idea. Solve it before opening the answer.">Cada uno usa una sola idea. Resuélvelo antes de abrir la respuesta.</p>' +
    '<div class="nwt-caja nwt-idea"><h4 data-en="Formula sheet">Formulario</h4>' + formulario + '</div>' +
    B.map((p, n) => ej(p, n + 1, R[n])).join('\n') + '</section>\n' +
    '<section id="practica"><h2 data-en="Practice">Práctica</h2>' +
    '<p data-en="Twenty exercises without formulas: decide which equations to use.">Veinte ejercicios sin fórmulas: decide tú qué ecuaciones usar.</p>' +
    (datos ? '<div class="nwt-caja"><h4 data-en="Data">Datos</h4>' + cv.bloque(datos[1]) + '</div>' : '') +
    niveles.map(([en, es, cls, a]) => T('h3', en, es, cls) + P.slice(a, a + (a === 14 ? 6 : 7)).map((p, n) => ej(p, a + n + 1, R[12 + a + n])).join('\n')).join('\n') + '</section>\n' +
    '<section id="final"><h2 data-en="PDF and next lesson">PDF y lección siguiente</h2>' +
    '<p>' + local(t.pdfs) + '</p>' +
    '<div class="no-print"><div class="nw-actions"><button type="button" class="pub-btn" data-mark="' + t.id + '"></button>' +
    '<button type="button" class="pub-btn ghost" data-print data-en="Print or save as PDF">Imprimir o guardar en PDF</button></div>' +
    '<p data-en="Your progress is saved only in this browser.">Tu avance se guarda solo en este navegador.</p>' +
    '<p class="nwt-paso">' + (prev ? '<a href="' + hrefT(prev) + '">← <span data-en="' + attr(prev.en) + '">' + prev.es + '</span></a>' : '<span></span>') +
    (next ? '<a href="' + hrefT(next) + '"><span data-en="' + attr(next.en) + '">' + next.es + '</span> →</a>' : '') + '</p></div></section>\n' +
    '</div></div>\n</main>\n\n' + pie +
    ['jquery.min.js', 'bootstrap.bundle.min.js', 'i18n.js?v=3.1', 'frsm.js?v=3.1'].map(j => '<script src="../../js/' + j + '"></script>\n').join('') +
    '<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>\n<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"></script>\n' +
    '<script src="../../js/newtonia.js?v=3.1"></script>\n</body>\n</html>\n';

  html = cv.repone(html);
  const svgs = figuras(figs, extra, t.id);
  html = html.replace(/\u0003(\d+)\u0004/g, (_, n) => svgs[+n]).replace(/\u0005/g, '$');
  if (/[\u0001-\u0005]/.test(html)) throw new Error(t.id + ': quedó una marca sin reponer');
  const out = path.join(SITIO, 'lecciones', t.car);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, t.id + '.html'), html);
  return { mates: cv.mates, figs: figs.length };
}

/* escena de Newton del encabezado, según el módulo */
function escena(mod) {
  const E = { manzana: [128, 112, 8], cuna: [128, 80, 4], balde: [116, 108, 12], disco: [120, 84, 12], vacio: [124, 104, 11],
    enfriamiento: [128, 92, 12], orbita: [128, 128, 19], prisma: [144, 84, 6], telescopio: [144, 104, 12], principia: [128, 92, 9], malabares: [96, 104, 6] };
  const M = { i1: 'principia', i2: 'manzana', i3: 'cuna', i4: 'disco', i5: 'balde', i6: 'enfriamiento', i7: 'malabares', i8: 'vacio', i9: 'vacio', i10: 'prisma',
    f1: 'principia', f2: 'principia', f3: 'manzana', f4: 'cuna', f5: 'balde', f6: 'telescopio', f7: 'vacio', f8: 'vacio', f9: 'prisma', f10: 'prisma',
    f11: 'malabares', f12: 'malabares', f13: 'enfriamiento', f14: 'enfriamiento', f15: 'disco', f16: 'vacio', f17: 'telescopio' };
  const n = M[mod] || 'principia', [w, h, c] = E[n];
  return '<div class="nw-scene nw-once" aria-hidden="true"><div class="nw-px" style="--w:' + w + ';--h:' + h + ';--f:' + c + ';background-image:url(../../animaciones-newton/newton-' + n + '-sprites.png)"></div></div>';
}

/* ---------- generar ---------- */
const pedidas = process.argv.slice(2).map(x => x.replace('.', '-'));
let hechas = 0, nfig = 0; const fallos = [], formulas = [];
temas.forEach((t, i) => {
  if (YA_ESCRITAS[t.id] || (pedidas.length && !pedidas.includes(t.id))) return;
  try {
    const r = pagina(t, i); hechas++; nfig += r.figs; formulas.push(...r.mates.map(m => [t.id, ...m]));
  } catch (e) { fallos.push(t.id + ': ' + e.message.split('\n')[0]); }
});
fs.writeFileSync(path.join(CACHE, 'formulas.json'), JSON.stringify(formulas));
console.log('temas en cursos.html: ' + temas.length + ' | lecciones generadas: ' + hechas + ' | figuras: ' + nfig + ' | fórmulas: ' + formulas.length);
if (fallos.length) console.log('FALLOS (' + fallos.length + '):\n' + fallos.join('\n'));

/* ---------- enlazar los títulos en cursos.html (solo las que ya existen) ---------- */
let enlaces = 0;
cursos = cursos.replace(/<li class="ready">([\s\S]*?)<\/li>/g, (li, dentro) => {
  const id = (/data-pdf="([^"]+)"/.exec(dentro) || [])[1], t = temas.find(x => x.id === id);
  if (!t || !fs.existsSync(path.join(SITIO, t.url))) return li;
  return li.replace(/<span class="nw-l"><span data-en="([^"]*)">([^<]*)<\/span>/, (a, en, es) => {
    enlaces++;
    return '<span class="nw-l"><a class="nw-link" href="' + t.url + '" data-en="' + en + '">' + es + '</a> <span data-done-for="' + id + '" hidden>✓</span>';
  });
});
fs.writeFileSync(path.join(SITIO, 'cursos.html'), cursos);
console.log('títulos enlazados ahora: ' + enlaces);
