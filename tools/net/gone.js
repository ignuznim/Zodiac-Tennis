const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/index.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code);
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined'); await wait(H, () => __T.net.guests.length === 1 && __T.net.guests[0].nick);
  await H.evaluate(() => { __T.hostKind('single'); __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick()); await wait(G, () => __T.scene === 'play'); await G.waitForTimeout(6500);
  await H.close(); const t0 = Date.now(); let last = '';
  for (let i = 0; i < 60; i++) { await G.waitForTimeout(1000); const g = await G.evaluate(() => `${__T.net && __T.net.status} | ${__T.net && __T.net.msg} | away ${!!(__T.net && __T.net.away)}`); if (i === 3) await G.screenshot({ path: 'tools/out/net_away.png' }); if (g !== last) { console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', g); last = g; } if (g.startsWith('lost')) { await G.waitForTimeout(300); break; } }
  await G.screenshot({ path: 'tools/out/net_gone.png' }); console.log('errors', errs); await b.close();
})();
