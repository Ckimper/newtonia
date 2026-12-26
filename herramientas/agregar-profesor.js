// Añade a js/profesores-datos.js una ficha descargada desde profesores.html
// uso: node herramientas/agregar-profesor.js ficha.json
// ficha.json: el texto del campo «ficha» del correo (o el archivo descargado si falló el envío)
const fs = require('fs'), path = require('path');
const datos = path.join(__dirname, '..', 'js', 'profesores-datos.js');
const falla = m => { console.error(m); process.exit(1); };
const f = JSON.parse(fs.readFileSync(process.argv[2] || falla('Falta el archivo de la ficha.'), 'utf8').replace(/^\uFEFF/, '').replace(/[\r\n]+/g, ''));   // el correo puede partir la línea
const t = fs.readFileSync(datos, 'utf8'), i = t.indexOf('window.NW_PROFESORES =');
const ini = t.indexOf('[', i), lista = JSON.parse(t.slice(ini, t.lastIndexOf(']') + 1));
if (!f.nombre || !/^\S+@\S+\.\S+$/.test(f.correo || '')) falla('La ficha necesita nombre y correo válido.');
if (lista.some(p => p.correo.toLowerCase() === f.correo.toLowerCase())) falla('Ya hay un profesor con ese correo.');
const nueva = {};
for (const k of ['nombre', 'detalle', 'detalleEn', 'cursos', 'otros', 'modalidad', 'correo', 'whatsapp', 'foto'])
  nueva[k] = k === 'cursos' ? [].concat(f[k] || []) : String(f[k] || '');
const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(nueva.foto);
if (m) {                                   // la foto pasa a ser un archivo aparte
  const n = f.correo.split('@')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-');
  fs.writeFileSync(path.join(__dirname, '..', 'images', 'profesores', n + '.jpg'), Buffer.from(m[1], 'base64'));
  nueva.foto = 'images/profesores/' + n + '.jpg';
} else nueva.foto = '';
lista.push(nueva);
fs.writeFileSync(datos, t.slice(0, ini) + JSON.stringify(lista, null, 2) + ';\n');
console.log('Añadido:', nueva.nombre);
