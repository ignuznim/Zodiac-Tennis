// node tools/layout/check.js [case ...]   the layout draft: every screen, empty and full of data, at five sizes.
// Reports script errors, keys that overlap or leave the page, and keys smaller than 36 px on the screen (a finger's
// reach is grown to 44 px by hitTest in ui.js). Pictures: tools/out/layout/<case>_<w>x<h>.png. PAGE=index.html looks at the live page instead.
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), PAGE = process.env.PAGE || 'layout/index.html', OUT = path.join(__dirname, '../out', process.env.OUT || 'layout');
const HOOK = 'window.__x = c => eval(c);\nreset();\ninitAuth();'; // only in the copy this server hands out: lets a case fill in data
const USER = `acct.user = { id: 'u1', app_metadata: { provider: 'google' } }; acct.prof = { id: 'u1', nickname: '열두띠테니스왕자', tickets: 128, equip: {}, claimed: {}, progress: { matches: 41, wins: 23, rally: 32, streak: 5, sweet: 210, aces: 12 } };`;
const ROOMS = `lobbyNet.at = 1e9; lobbyNet.loading = false; lobbyNet.online = 12; lobbyNet.rooms = [['ABCD','열두띠테니스왕자',3,'double','regular',2,4],['BCDE','토끼',5,'single','flash',1,2],['CDEF','호랑이발톱',2,'single','short',1,2],['DEFG','용용죽겠지',4,null,null,1,4],['EFGH','양치기소년단장',7,'double','short',3,4],['FGHI','닭',9,'single','regular',1,2]].map(r => ({ code: r[0], nickname: r[1], animal: r[2], kind: r[3], format: r[4], seats_taken: r[5], seats_total: r[6] }));`;
const MATCH = `m.sc.sets = [[6,4],[3,6],[7,5]]; m.sc.won = [2,1]; m.sc.games = [4,3];`;
const WON = `m.sc.sets = [[6,4],[3,6],[7,5],[6,2]]; m.sc.won = [3,1]; m.sc.done = true; m.sc.winner = 0; m.stats.longest = 27;`;
const NAMES = `['열두띠테니스왕자','토끼','호랑이발톱은날카','용','양치기소년단장님','닭','멍멍이','돼지','원숭이','소']`, BOARD = `tierBoard.list = ${NAMES}.concat(['가','나','다']).map((n, i) => ({ nick: n, rating: 2100 - i * 97, days: 5, rank: i + 1, fav: i % 12 })); acct.tierAsked = true;`;
const LOBBY = (plan, n) => `net = { role: 'host', status: 'open', code: 'QWERTY', link: 'x', msg: '', peer: { id: 'p', destroy() {} }, guests: [...Array(${n})].map((_, i) => ({ conn: { open: true, peer: 'g' + i, send() {}, close() {} }, nick: ['열두띠테니스왕자', '토끼', '용용죽겠지'][i], a: 3 + i, id: 'g' + i, q: 3 - i, slot: i + 1, stay: true, in: {} })), kind: null, plan: '${plan}', fmt: 'short', picks: {}, rin: {}, locked: false }; scene = 'lobby';`;
const CASES = { title: ['title'], title_in: ['title', USER + 'lobbyNet.online = 128;'], title_invite: ['title', '', '&room=ABCDEF'], ranking: ['ranking'], notice: ['notice'], hall: ['hall'], account: ['account'], account_in: ['account', USER], wardrobe: ['wardrobe'], wardrobe_in: ['wardrobe', USER], ach_in: ['wardrobe', USER + `acct.wtab = 'ach';`],
  select: ['select'], format: ['format'], mode: ['mode'], court: ['court'], online: ['online'], online_in: ['online', USER + ROOMS], online_empty: ['online', USER + 'lobbyNet.at = 1e9;'], make: ['make'], quick: ['quick'], lobby: ['lobby', LOBBY('single', 1)], lobby_wait: ['lobby', LOBBY('coop', 0)], lobby_four: ['lobby', LOBBY('versus', 3)], lobby_change: ['lobby', LOBBY('coop', 1) + 'net.chg = true;'], select_net: ['select', LOBBY('single', 1) + `net.kind = 'single'; scene = 'select';`],
  ranking_in: ['ranking', USER + BOARD], hall_in: ['hall', `rank.mode = 'short'; rank.list = NAMES.map((n, i) => ({ nickname: n, score: 9800 - i * 431, animal: i, level: 'hard', sweet: 12, gear: '' }));`.replace('NAMES', NAMES)], profile: ['title', USER + 'openProfile(null); prof.t = 1;'], closet: ['closet', USER], code: ['online', 'openCode(); codeBox.at = -9;'], lessons: ['play', `setup.practice = true; reset(); scene = 'lessons';`], practice: ['play', `setup.practice = true; reset();`],
  play: ['play'], play_sets: ['play', MATCH], play_doubles: ['play', `setup.doubles = true; reset(); ${MATCH}`],
  help: ['help'], pause: ['pause'], pause_quit: ['pause', 'state.quit = clock.now() - 1;'], results: ['results'], results_long: ['results', WON], results_doubles: ['results', `setup.doubles = true; reset(); ${WON}`] };
const SIZES = [[390, 844], [390, 600], [320, 568], [430, 932], [1440, 900]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
  if (p.endsWith('index.html')) return r.end(fs.readFileSync(p, 'utf8').replace('reset();\ninitAuth();', HOOK)); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
(async () => {
  const { chromium } = require('playwright'); fs.mkdirSync(OUT, { recursive: true }); if (!server.listening) await new Promise(r => server.once("listening", r)); const port = server.address().port, b = await chromium.launch(), want = process.argv.slice(2), jobs = [], out = []; let bad = 0;
  for (const c of (want.length ? want : Object.keys(CASES))) for (const s of SIZES) jobs.push([c, s]);
  const run = async ([c, [w, h]]) => { const [sc, js, q] = CASES[c], touch = w < 1000, p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), errs = [], notes = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await p.goto(`http://127.0.0.1:${port}/${PAGE}?manual=1${touch ? '&touch=1' : ''}&scene=${sc}${q || ''}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    const r = await p.evaluate(js => { game.step(2); if (js) { __x(js); } game.step(2); __x('sceneAt = -9'); game.step(1); const c = document.getElementById('game').getBoundingClientRect(); return { k: game.hot.map(k => ({ x: k.x, y: k.y, w: k.w, h: k.h })), z: c.width / 720, H: __x('H') }; }, js || '').catch(e => (errs.push(e.message.split('\n')[0]), { k: [], z: 1, H: 0 }));
    await p.waitForTimeout(700); await p.evaluate(() => { game.step(game.scene === 'hall' ? 90 : 1); }).catch(() => {}); // the change of page and the rows' coming in are over
    await p.screenshot({ path: path.join(OUT, `${c}_${w}x${h}.png`) }); await p.close();
    const top = r.k.map(k => k.w >= 700 && k.h >= 800).lastIndexOf(true); // under a window's backdrop nothing can be pressed
    const K = r.k.slice(top + 1).filter(k => k.w > 0 && k.h > 0 && !(k.w >= 700 && k.h >= 800)), ins = (u, v) => u.x >= v.x - 1 && u.y >= v.y - 1 && u.x + u.w <= v.x + v.w + 1 && u.y + u.h <= v.y + v.h + 1;
    K.forEach((a, i) => { if (a.x < 0 || a.x + a.w > 720 || a.y < 0 || a.y + a.h > r.H) notes.push(`off page ${a.x | 0},${a.y | 0} ${a.w | 0}x${a.h | 0}`); if (touch && w >= 390 && Math.min(a.w, a.h) * r.z < 36) notes.push(`small ${(a.w * r.z) | 0}x${(a.h * r.z) | 0}px at ${a.x | 0},${a.y | 0}`);
      for (const c2 of K.slice(i + 1)) { const ox = Math.min(a.x + a.w, c2.x + c2.w) - Math.max(a.x, c2.x), oy = Math.min(a.y + a.h, c2.y + c2.h) - Math.max(a.y, c2.y); if (ox > 2 && oy > 2 && !ins(a, c2) && !ins(c2, a)) notes.push(`overlap ${ox | 0}x${oy | 0} at ${a.x | 0},${a.y | 0} / ${c2.x | 0},${c2.y | 0}`); } });
    if (errs.length) bad++; if (errs.length || notes.length) out.push(`${errs.length ? '✗' : '△'} ${c} ${w}x${h}: ${[...errs, ...new Set(notes)].slice(0, 5).join('; ')}`); };
  await Promise.all([...Array(10)].map(async () => { while (jobs.length) await run(jobs.shift()); })); await b.close(); server.close();
  console.log(out.sort().join('\n')); console.log(bad ? `${bad} with script errors` : 'No script errors'); process.exit(bad ? 1 : 0);
})();
