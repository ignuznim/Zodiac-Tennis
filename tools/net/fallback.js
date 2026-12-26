// The direct link never opens: the friend still gets in (through the room server) and a match runs. Needs fallback.py's page on :8799.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const errs = [];
  const mk = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/fallback.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code), t0 = Date.now();
  await G.evaluate(c => __T.netJoin(c), code);
  await H.waitForTimeout(1500);
  console.log('dead knock: host counts', await H.evaluate(() => __T.roomNames().length - 1), 'friend(s); knocks', await H.evaluate(() => __T.net.guests.length));
  const ok = await wait(G, () => __T.net.status === 'joined', 15000);
  console.log('guest joined:', ok, 'after', ((Date.now() - t0) / 1000).toFixed(1) + 's', 'via room server:', await G.evaluate(() => !!__T.net.alt));
  await wait(H, () => __T.roomNames().length === 2);
  console.log('host sees', await H.evaluate(() => JSON.stringify(__T.roomNames().map(n => n.n))));
  await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick());
  const play = await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(2000);
  console.log('match on guest:', play, 'pictures arriving:', await G.evaluate(() => __T.net.buf && __T.net.buf.length > 0), 'errors', errs);
  await b.close();
})();
