# Harness copy where the phone-to-phone link never opens (as on phone networks that refuse it): the guest must come in
# through the room server (RELAY_BACKUP, here the local server) and the host must not count the dead knock.
# python3 tools/net/fallback.py <out.html>
import sys, re, os
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, '..', '..', 'index.html')).read()
def one(a, b):
    global src
    assert src.count(a) == 1, a; src = src.replace(a, b)
one("const RELAY_BACKUP = 'wss://zodiac-tennis-rooms.ignuznim.workers.dev'", "const RELAY_BACKUP = 'ws://127.0.0.1:8080'")
fake = """<script>
// a PeerJS stand-in whose links never open: knocks reach the host, nothing more (pages share it through BroadcastChannel)
(() => { const bc = new BroadcastChannel('fakepeer'); const hosts = {};
  class C { constructor(p) { this.peer = p; this.open = false; this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); } send() {} close() {} }
  window.Peer = class { constructor(id) { this.id = id || 'x' + Math.random(); this.h = {}; this.disconnected = false; this.destroyed = false; if (id) hosts[id] = this;
      bc.onmessage = e => { if (e.data.to === this.id) this.emit('connection', new C(e.data.from)); }; setTimeout(() => this.emit('open', this.id), 50); }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); } emit(e, a) { for (const f of this.h[e] || []) f(a); }
    connect(id) { bc.postMessage({ to: id, from: this.id }); return new C(id); } reconnect() {} destroy() { this.destroyed = true; } };
})();
</script>
"""
src = src.replace('<script>', fake + '<script>', 1)
end = "})(); /*SEALED*/"
one(end, "window.__T={get net(){return net},get scene(){return scene},set scene(v){scene=v},setup,netHost,netJoin,hostKind,pickCourt,onlinePick,roomNames};\n" + end)
open(sys.argv[1], 'w').write(src)
