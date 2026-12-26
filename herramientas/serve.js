// Servidor local: node herramientas/serve.js  ->  http://localhost:8784
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.json': 'application/json', '.otf': 'font/otf' };
http.createServer((q, r) => {
  let p = path.join(raiz, decodeURIComponent(q.url.split('?')[0]));
  if (p !== raiz && !p.startsWith(raiz + path.sep)) { r.writeHead(403); return r.end(); }
  if (p.endsWith(path.sep) || p === raiz) p = path.join(p, 'index.html');
  fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': tipos[path.extname(p)] || 'application/octet-stream' }); r.end(e ? 'No encontrado' : d); });
}).listen(8784, '127.0.0.1');
