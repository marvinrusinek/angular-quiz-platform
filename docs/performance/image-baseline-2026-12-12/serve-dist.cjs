const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = process.argv[2], port = +process.argv[3] || 4300, base = '/angular-quiz-platform/';
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };
const gz = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.ttf']);
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (!p.startsWith(base)) { res.writeHead(302, { Location: base }); return res.end(); }
  let rel = p.slice(base.length); let f = path.join(root, rel);
  if (!rel || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  const ext = path.extname(f); let body = fs.readFileSync(f);
  const h = { 'Content-Type': mime[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
  if (gz.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body, { level: 9 }); h['Content-Encoding'] = 'gzip'; }
  h['Content-Length'] = body.length; res.writeHead(200, h); res.end(body);
}).listen(port, () => console.log('serving ' + root + ' on ' + port));
