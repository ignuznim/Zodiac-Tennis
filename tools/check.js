// The check to run before every commit:  node tools/check.js [scene ...]
// 1. every inline script in index.html and test/index.html parses (a stray mid-line // shows here)
// 2. each screen opens at 390 x 844 and 390 x 600 with no script error
// 3. the keys each screen draws: none overlapping another, none past the page's edge
// Screenshots go to tools/out/<scene>_<height>.png (not committed): look at them.
// Needs Playwright (preinstalled in Claude's cloud sessions; elsewhere: npm i playwright).
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'out');
const SCENES = process.argv.slice(2).length ? process.argv.slice(2) :
  ['title', 'ranking', 'notice', 'hall', 'account', 'wardrobe', 'select', 'mode', 'court', 'format', 'online', 'make', 'quick', 'lobby', 'play', 'help', 'pause', 'results'];
// lessons is left out: it opens only over a 볼머신장 match, never straight from a link
const SIZES = [[390, 844], [390, 600]];
let bad = 0;

for (const f of ['index.html', 'test/index.html']) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  for (const [, js] of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    try { new Function(js); } catch (e) { console.log(`✗ ${f}: script does not parse: ${e.message}`); bad++; }
  }
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
}).listen(0, '127.0.0.1');

(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true }); await new Promise(r => server.listening ? r() : server.once('listening', r));
  const port = server.address().port, b = await chromium.launch();
  for (const sc of SCENES) for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); // offline: no Supabase, no relay
    await p.goto(`http://127.0.0.1:${port}/index.html?manual=1&touch=1&scene=${sc}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const hot = await p.evaluate(() => { game.step(2); const c = document.getElementById('game').getBoundingClientRect(); return { keys: game.hot.map(k => ({ x: k.x, y: k.y, w: k.w, h: k.h, key: k.key })), cw: c.width, ch: c.height }; }).catch(e => (errs.push(e.message), { keys: [] }));
    await p.screenshot({ path: path.join(OUT, `${sc}_${h}.png`) });
    const notes = [];
    const K = hot.keys.filter(k => k.w > 0 && k.h > 0 && !(k.w >= 700 && k.h >= 800)); // a whole-page backdrop (tap outside to close) is not a key
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], c = K[j], ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
      const inside = (u, v) => u.x >= v.x && u.y >= v.y && u.x + u.w <= v.x + v.w && u.y + u.h <= v.y + v.h;
      if (ox > 2 && oy > 2 && !inside(a, c) && !inside(c, a)) notes.push(`keys overlap ${ox | 0}x${oy | 0} at ${a.x | 0},${a.y | 0} (${a.key || '-'} / ${c.key || '-'})`);
    }
    for (const k of K) if (k.x < -1 || k.x + k.w > 721) notes.push(`key past the side at ${k.x | 0},${k.y | 0} w ${k.w | 0} (${k.key || '-'})`);
    const tag = `${sc} ${w}x${h}`;
    if (errs.length) { bad++; console.log(`✗ ${tag}: ${errs.join(' | ')}`); }
    else if (notes.length) console.log(`△ ${tag}: ${[...new Set(notes)].slice(0, 6).join('; ')}`);
    else console.log(`✓ ${tag}: ${K.length} keys`);
    await p.close();
  }
  await b.close(); server.close();
  console.log(bad ? `\n${bad} problem(s): fix before committing.` : `\nNo script errors. Look at the screenshots in tools/out/.`);
  process.exit(bad ? 1 : 0);
})();
