// 십이지 테니스 · online room server for a small Linux machine in Korea (Oracle Cloud Always Free, Seoul).
// The same protocol as ../worker.js, so the game's RelayPeer talks to either:
//   wss://<host>/room/<CODE>?role=host            the room's host (one at a time)
//   wss://<host>/room/<CODE>?role=guest&id=<id>   a guest knocking
// host -> server: { k: 'd', to: cid, d } | { k: 'x', to: cid }      guest -> server: { k: 'd', d }
// server -> host: { k: 'open' } | { k: 'conn', cid, from } | { k: 'd', cid, d } | { k: 'x', cid } | { k: 'err', t }
// server -> guest: { k: 'ok' } | { k: 'd', d } | { k: 'x' } | { k: 'err', t }
// Caddy in front of it gives https/wss; this listens on 127.0.0.1:8080.
const http = require('http'), crypto = require('crypto'), { WebSocketServer } = require('ws');
const PORT = +process.env.PORT || 8080, HOST = process.env.BIND || '127.0.0.1';
const ORIGINS = ['https://ignuznim.github.io', 'http://localhost:8799', 'http://127.0.0.1:8799'];
const MAX_GUESTS = 3, MAX_MSG = 64 * 1024, VERSION = 1;
const rooms = new Map(); // code -> { host, guests: Map(cid -> ws) }

const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const server = http.createServer((req, res) => {
  const path = (req.url || '').split('?')[0];
  if (path === '/' || path === '/health') { res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' }); res.end(`zodiac-tennis room server: ok (seoul, v${VERSION}, rooms ${rooms.size})`); return; }
  res.writeHead(404); res.end('not found');
});
const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG, perMessageDeflate: false });

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, 'http://x'), m = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/), origin = req.headers.origin;
  if (!m || (origin && !ORIGINS.includes(origin))) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, ws => join(ws, m[1], url.searchParams));
});

function join(ws, code, q) {
  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  let room = rooms.get(code);
  if (q.get('role') === 'host') {
    if (room && room.host) { send(ws, { k: 'err', t: 'unavailable-id' }); ws.close(4001, 'taken'); return; }
    if (!room) rooms.set(code, room = { host: null, guests: new Map() });
    room.host = ws; send(ws, { k: 'open' });
    ws.on('message', raw => { let o; try { o = JSON.parse(raw); } catch (e) { return; }
      const g = o.to && room.guests.get(o.to); if (!g) return;
      if (o.k === 'd') send(g, { k: 'd', d: o.d }); else if (o.k === 'x') { send(g, { k: 'x' }); g.close(1000, 'closed by host'); } });
    ws.on('close', () => { if (room.host !== ws) return; room.host = null; for (const g of room.guests.values()) { send(g, { k: 'x' }); g.close(1000, 'host left'); } room.guests.clear(); rooms.delete(code); });
    return;
  }
  if (!room || !room.host) { send(ws, { k: 'err', t: 'peer-unavailable' }); ws.close(4004, 'no room'); return; }
  if (room.guests.size >= MAX_GUESTS + 2) { send(ws, { k: 'err', t: 'full' }); ws.close(4003, 'full'); return; } // the game itself says when a room is full; this only stops a flood
  const cid = crypto.randomUUID().slice(0, 8), from = (q.get('id') || 'g' + cid).slice(0, 40);
  room.guests.set(cid, ws); send(room.host, { k: 'conn', cid, from }); send(ws, { k: 'ok' });
  ws.on('message', raw => { let o; try { o = JSON.parse(raw); } catch (e) { return; } if (o.k === 'd') send(room.host, { k: 'd', cid, d: o.d }); });
  ws.on('close', () => { if (room.guests.get(cid) === ws) { room.guests.delete(cid); send(room.host, { k: 'x', cid }); } });
}

setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); } }, 20000); // a phone that vanished without closing is let go
server.listen(PORT, HOST, () => console.log(`room server on ${HOST}:${PORT}`));
