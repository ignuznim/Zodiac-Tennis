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
  // a phone network: each picture late by a base plus jitter, now and then a spike (a lost packet sent again); delivery stays in order like the real channel's retries
  await G.evaluate(prof => {
    const c = __T.net.conn, emit = c.emit.bind(c); let lastAt = 0;
    const P = { wifi: [10, 25, 0.01, 120], lte: [30, 70, 0.04, 250], bad: [60, 140, 0.08, 400] }[prof];
    c.emit = (ev, a) => { if (ev !== 'data') return emit(ev, a);
      let d = P[0] + Math.random() * P[1]; if (Math.random() < P[2]) d += P[3] * (0.5 + Math.random());
      const at = Math.max(performance.now() + d, lastAt); lastAt = at; setTimeout(() => emit(ev, a), at - performance.now()); };
    // what the screen shows each frame: stuck (no newer picture to move towards), or a jump
    window.__Q = { frames: 0, stuck: 0, jumps: 0, prevRt: null, d: [] };
    const loop = () => { const n = __T.net, Q = window.__Q; if (n && n.buf && n.buf.length && n.rt != null) { Q.frames++; const last = n.buf[n.buf.length - 1].t; if (n.rt >= last + 0.12 - 1e-6) Q.stuck++; else if (n.rt > last) Q.ext = (Q.ext || 0) + 1; if (Q.prevRt != null && Math.abs(n.rt - Q.prevRt) > 0.15) Q.jumps++; Q.prevRt = n.rt; Q.d.push(last - n.rt); } requestAnimationFrame(loop); }; loop();
  }, prof);
  await G.waitForTimeout(15000);
  const q = await G.evaluate(() => { const Q = window.__Q, d = Q.d.slice().sort((a, b) => a - b); return { frames: Q.frames, stuckPct: +(100 * Q.stuck / Q.frames).toFixed(1), jumps: Q.jumps, extPct: +(100 * (Q.ext || 0) / Q.frames).toFixed(1), bufMedMs: Math.round(1000 * d[d.length >> 1]) }; });
  console.log(prof, JSON.stringify(q)); await b.close();
})();
