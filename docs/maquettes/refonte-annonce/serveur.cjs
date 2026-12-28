/* Sert le dépôt sur http://localhost:4173 et les pages construites sous /m/. */
const http = require('http'), fs = require('fs'), path = require('path')
const racine = path.resolve(__dirname, '../../..'), sortie = process.argv[2]
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' }
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0])
  let f = u.startsWith('/m/') ? path.join(sortie, u.slice(3)) : path.join(racine, u)
  fs.readFile(f, (e, b) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'text/plain' }), r.end(b)))
}).listen(4173)
