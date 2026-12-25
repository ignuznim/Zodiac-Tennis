const { chromium } = require('playwright');
const mode = process.argv[2] || 'clean';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/index.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const st = async p => p.evaluate(() => { const n = __T.net; return n && { status: n.status, msg: n.msg, away: !!n.away && (n.away.at != null || n.away.length), scene: __T.scene, guests: n.guests && n.guests.length, ctrl: __T.m && __T.m.P && __T.m.P.map(p => p.ctrl).join(','), t: __T.m && +__T.m.t.toFixed(1) }; });
  const wait = async (p, f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code);
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined');
  await wait(H, () => __T.net.guests.length === 1 && __T.net.guests[0].nick);
  await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick());
  await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(3000);
  console.log('match on   H', JSON.stringify(await st(H)), '\n           G', JSON.stringify(await st(G)));
  await H.evaluate(() => { __T.net.guests[0].mark = 1; }); await G.evaluate(() => { __T.net.conn.mark = 1; });
  const t0 = Date.now();
  if (mode === 'clean') await G.evaluate(() => __T.net.conn.close());
  else await G.evaluate(() => { const c = __T.net.conn; c.send = () => {}; c.emit = (ev, a) => {}; }); // the line goes dead without a word: nothing out, nothing in
  let seen=new Set(); for (let i = 0; i < 160; i++) { await G.waitForTimeout(100); const h = await st(H), g = await st(G); const line=`H ${h.ctrl} guests ${h.guests} | G away ${g.away} msg "${g.msg}" status ${g.status}`; if (seen.has(line) && i % 10) continue; seen.add(line); console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s H ${h.ctrl} guests ${h.guests} t ${h.t} | G away ${g.away} msg "${g.msg}" scene ${g.scene} status ${g.status}`); if (i > 120 && !g.away && h.ctrl.includes('remote')) break; }
  console.log('new guest entry on host:', await H.evaluate(() => !__T.net.guests[0].mark), ' new conn on guest:', await G.evaluate(() => !!__T.net.conn && !__T.net.conn.mark), ' host seat ctrl:', await H.evaluate(() => __T.m.P[1].ctrl));
  // the guest still sees the match move?
  const a = await G.evaluate(() => __T.net.snap && __T.net.snap.t); await G.waitForTimeout(1500); const c = await G.evaluate(() => __T.net.snap && __T.net.snap.t);
  console.log('guest pictures moving after:', a, '->', c, 'errors', errs);
  await b.close();
})();
