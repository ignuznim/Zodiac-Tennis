// 십이지 테니스 · online room server (Cloudflare Workers + Durable Objects, free plan)
// One Durable Object per room code. For now it relays: the host's phone still runs the match, and the
// server passes messages between the host and its guests over WebSockets, so no network ever has to let
// two phones reach each other directly. The game talks to it through RelayPeer in index.html, which
// stands in for PeerJS with the same calls.
//
//   wss://<worker>/room/<CODE>?role=host            the room's host (one at a time)
//   wss://<worker>/room/<CODE>?role=guest&id=<id>   a guest knocking
//
// host -> server: { k: 'd', to: cid, d } data for one guest; { k: 'x', to: cid } close that guest
// guest -> server: { k: 'd', d }
// server -> host: { k: 'open' } | { k: 'conn', cid, from } | { k: 'd', cid, d } | { k: 'x', cid } | { k: 'err', t }
// server -> guest: { k: 'ok' } | { k: 'd', d } | { k: 'x' } | { k: 'err', t }

const ORIGINS = ['https://ignuznim.github.io', 'http://localhost:8799', 'http://127.0.0.1:8799'];
const MAX_GUESTS = 3, MAX_MSG = 64 * 1024;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/room\/([A-Z0-9]{4,12})$/);
    if (url.pathname === '/' || url.pathname === '/health') return new Response('zodiac-tennis room server: ok', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const w = url.pathname.match(/^\/where\/([A-Z0-9]{4,12})$/); // where this phone meets Cloudflare, and where that room's server runs
    if (w) { const r = await env.ROOMS.get(env.ROOMS.idFromName(w[1])).fetch('https://do/where'); return new Response(`phone edge: ${req.cf && req.cf.colo}\nroom server: ${await r.text()}`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*' } }); }
    if (!m) return new Response('not found', { status: 404 });
    const origin = req.headers.get('Origin');
    if (origin && !ORIGINS.includes(origin)) return new Response('forbidden', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 });
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(req);
  },
};

export class Room {
  constructor(state) { this.state = state; }
  sockets(tag) { return this.state.getWebSockets(tag); }
  host() { return this.sockets('host')[0] || null; }
  guest(cid) { return this.sockets('g:' + cid)[0] || null; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) { /* gone */ } }

  async fetch(req) {
    if (new URL(req.url).pathname === '/where') { const t = await (await fetch('https://www.cloudflare.com/cdn-cgi/trace')).text(); return new Response((t.match(/colo=(\w+)/) || [])[1] || '?'); }
    const url = new URL(req.url), role = url.searchParams.get('role'), pair = new WebSocketPair(), [client, ws] = Object.values(pair);
    if (role === 'host') {
      if (this.host()) { this.state.acceptWebSocket(ws, ['refused']); this.send(ws, { k: 'err', t: 'unavailable-id' }); ws.close(4001, 'taken'); return new Response(null, { status: 101, webSocket: client }); }
      this.state.acceptWebSocket(ws, ['host']); ws.serializeAttachment({ role: 'host' });
      this.send(ws, { k: 'open' });
    } else {
      const h = this.host();
      if (!h) { this.state.acceptWebSocket(ws, ['refused']); this.send(ws, { k: 'err', t: 'peer-unavailable' }); ws.close(4004, 'no room'); return new Response(null, { status: 101, webSocket: client }); }
      if (this.sockets('guest').length >= MAX_GUESTS + 2) { this.state.acceptWebSocket(ws, ['refused']); this.send(ws, { k: 'err', t: 'full' }); ws.close(4003, 'full'); return new Response(null, { status: 101, webSocket: client }); } // the game itself says when a room is full; this only stops a flood
      const cid = crypto.randomUUID().slice(0, 8), from = (url.searchParams.get('id') || 'g' + cid).slice(0, 40);
      this.state.acceptWebSocket(ws, ['guest', 'g:' + cid]); ws.serializeAttachment({ role: 'guest', cid });
      this.send(h, { k: 'conn', cid, from }); this.send(ws, { k: 'ok' });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    let q; try { q = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (a.role === 'host') {
      const g = q.to && this.guest(q.to); if (!g) return;
      if (q.k === 'd') this.send(g, { k: 'd', d: q.d });
      else if (q.k === 'x') { this.send(g, { k: 'x' }); try { g.close(1000, 'closed by host'); } catch (e) { /* gone */ } }
    } else if (a.role === 'guest' && q.k === 'd') { const h = this.host(); if (h) this.send(h, { k: 'd', cid: a.cid, d: q.d }); }
  }

  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const a = ws.deserializeAttachment() || {};
    if (a.role === 'host') { for (const g of this.sockets('guest')) { this.send(g, { k: 'x' }); try { g.close(1000, 'host left'); } catch (e) { /* gone */ } } }
    else if (a.role === 'guest') { const h = this.host(); if (h) this.send(h, { k: 'x', cid: a.cid }); }
  }
}
