// Local server for the mountain board: node tools/mountain/serve.js, then http://localhost:8766/
// Serves board.html and the reference images, and saves the board to docs/courses/mountain/board.json.
// Each save names the revision it was based on; if the file changed meanwhile (a thread edited it) the save is refused.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = +process.env.PORT || 8766, FILE = process.env.BOARD || path.join(__dirname, '../../docs/courses/mountain/board.json');
const rev = (t) => crypto.createHash('sha1').update(t).digest('hex').slice(0, 12);
const send = (res, code, body, type) => { res.writeHead(code, { 'content-type': type || 'application/json', 'cache-control': 'no-store' }); res.end(type ? body : JSON.stringify(body)); };
const okBoard = (b) => b && b.version === 1 && Array.isArray(b.panels) && Array.isArray(b.items) && b.items.every(i => i && i.id && i.type);

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  // only this machine's own pages may talk to it
  if (!/^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'local only' });
  try {
    if (url === '/') return send(res, 200, fs.readFileSync(path.join(__dirname, 'board.html')), 'text/html; charset=utf-8');
    const im = url.match(/^\/ref\/([1-4])\.jpg$/);
    if (im) return send(res, 200, fs.readFileSync(path.join(__dirname, 'ref', im[1] + '.jpg')), 'image/jpeg');
    if (url === '/api/board' && req.method === 'GET') { const t = fs.readFileSync(FILE, 'utf8'); return send(res, 200, { rev: rev(t), board: JSON.parse(t) }); }
    if (url === '/api/board' && req.method === 'PUT') {
      if (req.headers['content-type'] !== 'application/json') return send(res, 415, { error: 'json only' });
      const parts = []; req.on('data', c => parts.push(c));
      req.on('end', () => {
        try {
          const b = JSON.parse(Buffer.concat(parts).toString('utf8'));
          if (!okBoard(b.board)) return send(res, 400, { error: 'not a board' });
          const now = rev(fs.readFileSync(FILE, 'utf8'));
          if (b.rev !== now) return send(res, 409, { error: 'changed on disk', rev: now });
          const t = JSON.stringify(b.board, null, 1) + '\n';
          fs.writeFileSync(FILE + '.tmp', t); fs.renameSync(FILE + '.tmp', FILE);
          send(res, 200, { rev: rev(t) });
        } catch (e) { send(res, 400, { error: e.message }); }
      });
      return;
    }
    send(res, 404, { error: 'not found' });
  } catch (e) { send(res, 500, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log('mountain board: http://localhost:' + PORT + '/'));
