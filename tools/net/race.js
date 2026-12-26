// the race: the friend's new line reaches the host while the old one still looks alive
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/index.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code);
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined'); await wait(H, () => __T.net.guests.length === 1 && __T.net.guests[0].nick);
  for (const phase of ['lobby', 'match']) {
    if (phase === 'match') { await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); }); await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick()); await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(1500); }
    // the old line goes dead without the host hearing a close: the guest's copy forgets it and dials again at once
    await G.evaluate(() => { const c = __T.net.conn; c.emit = () => {}; c.send = () => {}; __T.net.conn = null; __T.guestAway(); });
    await G.waitForTimeout(2500);
    console.log(phase, JSON.stringify(await H.evaluate(() => ({ guests: __T.net.guests.length, seat: __T.net.guests[0] && __T.net.guests[0].seat, ctrl: __T.m && __T.m.P && __T.m.P.map(p => p.ctrl).join(',') }))), JSON.stringify(await G.evaluate(() => ({ st: __T.net.status, msg: __T.net.msg, open: !!(__T.net.conn && __T.net.conn.open) }))));
  }
  console.log('errors', errs); await b.close();
})();
