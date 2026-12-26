const { chromium } = require('playwright');
const prof = process.argv[2] || 'lte';
(async () => {
  const b = await chromium.launch();
  const mk = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.goto('http://localhost:8799/index.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code);
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined'); await wait(H, () => __T.net.guests.length === 1 && __T.net.guests[0].nick);
  await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick()); await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(1500);
  // both players are left to the computer so the rally goes on by itself
  await H.evaluate(() => { __T.m.P.forEach(p => p.ctrl = 'ai'); window.__h = []; const f = () => { const m = __T.m; if (m) window.__h.push([m.t, m.ball.x, m.ball.y, m.ball.z, m.pt]); requestAnimationFrame(f); }; f(); });
  await G.evaluate(prof => {
    const c = __T.net.conn, emit = c.emit.bind(c); let lastAt = 0;
    const P = { none: [0, 0, 0, 0], wifi: [10, 25, 0.01, 120], lte: [30, 70, 0.04, 250], bad: [60, 140, 0.08, 400] }[prof];
    c.emit = (ev, a) => { if (ev !== 'data') return emit(ev, a);
      let d = P[0] + Math.random() * P[1]; if (Math.random() < P[2]) d += P[3] * (0.5 + Math.random());
      const at = Math.max(performance.now() + d, lastAt); lastAt = at; setTimeout(() => emit(ev, a), at - performance.now()); };
    window.__g = []; const f = () => { const n = __T.net, m = __T.m; if (n && n.rt != null && m && m.ball) window.__g.push([n.rt, m.ball.x, m.ball.y, m.ball.z, performance.now() / 1000]); requestAnimationFrame(f); }; f();
  }, prof);
  await G.waitForTimeout(20000);
  const h = await H.evaluate(() => window.__h), g = await G.evaluate(() => window.__g);
  // the true ball at the time the guest's screen claims to show
  const at = t => { let i = 1; while (i < h.length && h[i][0] < t) i++; if (i >= h.length) return null; const a = h[i - 1], c = h[i]; if (c[0] - a[0] > 0.05) return null; const u = (t - a[0]) / (c[0] - a[0] || 1); return [0, 1, 2].map(k => a[k + 1] + (c[k + 1] - a[k + 1]) * u); };
  const err = [], step = []; let pops = 0, holds = 0, flight = 0;
  for (let i = 0; i < g.length; i++) { const tr = at(g[i][0]); if (tr) err.push(Math.hypot(g[i][1] - tr[0], g[i][2] - tr[1], g[i][3] - tr[2]));
    if (i) { const d = Math.hypot(g[i][1] - g[i - 1][1], g[i][2] - g[i - 1][2]), rdt = g[i][4] - g[i - 1][4]; const a1 = at(g[i][0]), a0 = at(g[i][0] - 0.02); if (a1 && a0 && rdt > 0 && rdt < 0.05) { const v = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) / 0.02, want = v * rdt; if (v > 3) { flight++; if (d < want * 0.25) holds++; if (d > want * 2.5 + 0.3) pops++; } } } }
  { const v = []; for (let i = 1; i < h.length; i++) { const dt = h[i][0] - h[i - 1][0]; if (dt > 0.005 && dt < 0.05) v.push(Math.hypot(h[i][1] - h[i - 1][1], h[i][2] - h[i - 1][2]) / dt); } v.sort((a, b) => a - b); console.log('ball speed m/s p50', v[v.length >> 1].toFixed(1), 'p99', v[Math.floor(v.length * .99)].toFixed(1), 'max', v[v.length - 1].toFixed(1)); }
  err.sort((a, b) => a - b);
  console.log(prof, JSON.stringify({ frames: g.length, errMed: err[err.length >> 1].toFixed(2), err95: err[Math.floor(err.length * 0.95)].toFixed(2), errMax: err[err.length - 1].toFixed(2), flight, holdPct: +(100 * holds / flight).toFixed(1), pops }));
  await b.close();
})();
