# Harness copy where the phone-to-phone link never opens (as on phone networks that refuse it): the guest must come in
# through the room server (RELAY_BACKUP, here the local server) and the host must not count the dead knock.
# python3 tools/net/fallback.py <out.html> [dead|slow]   slow: the direct link opens but each message takes 300 ms (wifi + 5G)
import sys, re, os
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, '..', '..', 'index.html')).read()
def one(a, b):
    global src
    assert src.count(a) == 1, a; src = src.replace(a, b)
one("const RELAY_BACKUP = 'wss://zodiac-tennis-rooms.ignuznim.workers.dev'", "const RELAY_BACKUP = 'ws://127.0.0.1:8080'")
mode = sys.argv[2] if len(sys.argv) > 2 else 'dead'
fake = """<script>
// a PeerJS stand-in (pages share it through BroadcastChannel). dead: knocks reach the host, the link never opens. slow: it opens, 300 ms each way.
(() => { const bc = new BroadcastChannel('fakepeer'), SLOW = MODE === 'slow', mine = {};
  class C { constructor(peer, me, cid) { this.peer = peer; this.me = me; this.cid = cid; this.open = false; this.h = {}; }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); } emit(e, a) { for (const f of this.h[e] || []) f(a); }
    send(d) { if (this.open) bc.postMessage({ k: 'd', to: this.peer, cid: this.cid, d: JSON.parse(JSON.stringify(d)) }); }
    close() { if (!this.open) return; this.open = false; bc.postMessage({ k: 'x', to: this.peer, cid: this.cid }); this.emit('close'); } }
  bc.onmessage = e => { const q = e.data, P = mine[q.to]; if (!P) return;
    if (q.k === 'knock') { const c = new C(q.from, q.to, q.cid); P.conns[q.cid] = c; P.emit('connection', c); if (SLOW) setTimeout(() => { c.open = true; c.emit('open'); bc.postMessage({ k: 'ok', to: q.from, cid: q.cid }); }, 300); }
    else { const c = P.conns[q.cid]; if (!c) return;
      if (q.k === 'ok') { c.open = true; c.emit('open'); } else if (q.k === 'd') setTimeout(() => c.open && c.emit('data', q.d), 300); else if (q.k === 'x') { c.open = false; c.emit('close'); } } };
  window.Peer = class { constructor(id) { this.id = typeof id === 'string' ? id : 'x' + Math.random(); this.h = {}; this.conns = {}; this.disconnected = false; this.destroyed = false; mine[this.id] = this;
      setTimeout(() => this.emit('open', this.id), 50); }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); } emit(e, a) { for (const f of this.h[e] || []) f(a); }
    connect(id) { const cid = Math.random().toString(36).slice(2), c = new C(id, this.id, cid); this.conns[cid] = c; bc.postMessage({ k: 'knock', to: id, from: this.id, cid }); return c; }
    reconnect() {} destroy() { this.destroyed = true; } };
})();
</script>
""".replace('MODE', repr(mode))
src = src.replace('<script>', fake + '<script>', 1)
end = "})(); /*SEALED*/"
one(end, "window.__T={get net(){return net},get scene(){return scene},set scene(v){scene=v},setup,netHost,netJoin,hostKind,pickCourt,onlinePick,roomNames,get m(){return m}};\n" + end)
open(sys.argv[1], 'w').write(src)
