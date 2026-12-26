const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async () => { const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8799/index.html?touch=1'); await p.waitForTimeout(800); return p; };
  const H = await mk(), G = await mk();
  const wait = async (p, f, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f)) return true; await p.waitForTimeout(200); } return false; };
  await H.evaluate(() => __T.netHost()); await wait(H, () => __T.net.status === 'waiting');
  const code = await H.evaluate(() => __T.net.code);
  await G.evaluate(c => __T.netJoin(c), code); await wait(G, () => __T.net.status === 'joined'); await wait(H, () => __T.net.guests.length === 1 && __T.net.guests[0].nick);
  await H.evaluate(() => { __T.net.plan = 'single'; __T.scene = 'lobby'; }); await G.evaluate(() => { __T.scene = 'lobby'; }); 
  await wait(H, () => (__T.net.guests[0].q | 0) > 0, 15000);
  console.log('lobby grade on host:', await H.evaluate(() => __T.net.guests[0].q), 'guest sees:', await G.evaluate(() => JSON.stringify(__T.net.names && __T.net.names.map(n => n.q))));
  await H.screenshot({ path: 'tools/out/net_L_host.png' }); await G.screenshot({ path: 'tools/out/net_L_guest.png' });
  // a weak line: the guest's answers come late (as on a bad network)
  await G.evaluate(() => { const c = __T.net.conn, send = c.send.bind(c); c.send = o => setTimeout(() => send(o), 450); });
  await wait(H, () => __T.net.guests[0].q === 1, 15000);
  console.log('weak grade:', await H.evaluate(() => __T.net.guests[0].q));
  await H.screenshot({ path: 'tools/out/net_L_weak.png' });
  await H.evaluate(() => __T.startRoom()); await H.waitForTimeout(400);
  console.log('ask open:', await H.evaluate(() => !!__T.net.warn), 'scene', await H.evaluate(() => __T.scene));
  await H.screenshot({ path: 'tools/out/net_L_ask.png' });
  await H.evaluate(() => __T.startRoom(true)); await H.evaluate(() => { __T.setup.format = 'short'; __T.pickCourt(0); __T.onlinePick(); });
  await wait(G, () => __T.scene === 'select'); await G.evaluate(() => __T.onlinePick()); await wait(G, () => __T.scene === 'play'); 
  await G.evaluate(() => { const c = __T.net.conn; c.send = c.send.__proto__ ? c.send : c.send; }); // keep the slow sends
  await G.waitForTimeout(2500);
  // now the guest goes silent for 6 s: nothing out
  await G.evaluate(() => { const c = __T.net.conn; window.__mute = true; const s0 = c.send; c.send = o => { if (!window.__mute) s0(o); }; });
  const log = async tag => console.log(tag, JSON.stringify(await H.evaluate(() => __T.m.hold && { who: __T.m.hold.who, left: __T.m.hold.left, go: !!__T.m.hold.go, n: __T.m.hold.n })), '| ball t', await H.evaluate(() => __T.m.t.toFixed(1)));
  for (let i = 0; i < 4; i++) { await G.waitForTimeout(1000); await log('mute ' + (i + 1) + 's'); }
  await H.screenshot({ path: 'tools/out/net_P_hold_host.png' }); await G.screenshot({ path: 'tools/out/net_P_hold_guest.png' });
  await G.evaluate(() => { window.__mute = false; });
  for (let i = 0; i < 5; i++) { await G.waitForTimeout(800); await log('back ' + (i * 0.8 + 0.8).toFixed(1) + 's'); if (i === 1) await G.screenshot({ path: 'tools/out/net_P_count_guest.png' }); }
  // now silent for good: after 20 s the computer plays on
  await G.close(); // the friend's phone is gone for good
  for (let i = 0; i < 26; i++) { await H.waitForTimeout(1000); if (i % 5 === 4 || i > 20) await log('gone ' + (i + 1) + 's'); }
  console.log('seat 1 ctrl:', await H.evaluate(() => __T.m.P[1].ctrl), 'errors', errs);
  await b.close();
})();
