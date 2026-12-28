// The direct link opens but is slow (fallback.py ... slow): in the room the friend moves to the room server and the match runs there.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const errs = [];
  const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/slow.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code), t0 = Date.now();
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined');
  await H.evaluate(() => { __T.scene = 'lobby'; }); await G.evaluate(() => { __T.scene = 'lobby'; });
  console.log('joined direct after', ((Date.now() - t0) / 1000).toFixed(1) + 's, via server:', await G.evaluate(() => !!__T.net.alt));
  const moved = await wait(G, () => !!__T.net.alt && __T.net.conn.open, 20000);
  await H.waitForTimeout(2500);
  console.log('moved to server:', moved, 'after', ((Date.now() - t0) / 1000).toFixed(1) + 's | host sees', await H.evaluate(() => JSON.stringify(__T.roomNames().map(n => n.n))), 'lines on host', await H.evaluate(() => __T.net.guests.length), '| guest status', await G.evaluate(() => __T.net.status));
  await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick());
  const play = await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(3000);
  console.log('match on guest:', play, 'round trip now', await G.evaluate(() => Math.round(__T.net.rtt || -1)) + 'ms', 'host seat ctrl', await H.evaluate(() => __T.m.P.map(p => p.ctrl).join(',')), 'errors', errs);
  await b.close();
})();
