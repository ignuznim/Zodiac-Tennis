// ==== Better Layout draft (tools/mklayout.py puts this into layout/index.html, after the scenes) ====
// Only where things sit and how they rank: no rule, physics, account or network code. A function here with the
// name of one in index.html takes its place; a scene keeps its own update() and gets a new draw().
// Sizes are in the 720-wide page: on a 360 px phone 88 is 44 px, the smallest a finger should have to hit.
const TAP = 88, G1 = 12, G2 = 16, G3 = 32; // inside a group, between cards, between groups (at least twice the gap within)
const PRIME = CORAL; // the one main action of a view

function computeLayout() { // a short garden, one title row, the content, and one bottom row in the thumb's reach
  LY.tall = H - 900 >= 140 && !COVER; LY.copy = H - 20; LY.foot = H - 22;
  LY.bot = H - LY.btnH - (LY.tall ? 48 : 40); const end = LY.bot - G3;
  LY.top = LY.tall ? end - clamp(end - 270, 600, 1010) : 104; // the content comes first, the garden takes what is left
  LY.titleY = LY.top - 54; LY.sb = LY.tall ? LY.titleY - 56 : 232;
}
function hitTest(p) { // what a finger meant: the key under it, or the nearest key drawn over that place whose area, grown to TAP, reaches it
  const inR = (h, gx = 0, gy = 0) => p.x >= h.x - gx && p.x <= h.x + h.w + gx && p.y >= h.y - gy && p.y <= h.y + h.h + gy;
  let at = -1; for (let i = hot.length - 1; i >= 0; i--) if (inR(hot[i])) { at = i; break; }
  const d = at >= 0 ? hot[at] : null; if (!touchUI || (d && Math.min(d.w, d.h) < TAP) || (scene === 'play' && p.y > H - TOUCH_ZONE)) return d;
  let best = d, bd = 1e9; for (let i = at + 1; i < hot.length; i++) { const h = hot[i]; if (h.key) continue; const gx = Math.max(0, (TAP - h.w) / 2), gy = Math.max(0, (TAP - h.h) / 2); if (!(gx || gy) || !inR(h, gx, gy)) continue;
    const q = Math.hypot(Math.max(h.x - p.x, 0, p.x - h.x - h.w), Math.max(h.y - p.y, 0, p.y - h.y - h.h)); if (q < bd) { bd = q; best = h; } }
  return best;
}
function menuBegin(title) { // the title starts on the same edge as the cards; what acts on the page sits at the row's other end
  OY = 0; computeLayout(); barL = 0; drawBackdrop('#8fd3b8', LY.sb, LY.tall);
  for (let i = 0; i * 56 < H - LY.sb; i++) { ctx.fillStyle = i % 2 ? '#a2e3c8' : '#aeead2'; ctx.fillRect(0, LY.sb + i * 56, W, 56); }
  ctx.save(); if (title) text(title, LY.m, LY.titleY, 44, INK, 'left', CREAM, F_T); LY.titleR = LY.m + (title ? textW(title, 44, F_T) : 0);
}
function flowDots(i, n = FLOW3 ? 3 : 4) { // the step you are on, at the end of the title row: nothing floats between the cards and the keys
  const gap = 8, dw = 12, lw = 34, tot = lw + (n - 1) * (dw + gap); let x = LY.m + LY.w - tot;
  for (let k = 0; k < n; k++) { const w = k === i ? lw : dw; rr(x, LY.titleY - 6, w, 12, 6, k === i ? INK : k < i ? '#8a7a82' : '#fff8e7', k > i ? '#8a7a82' : null, 2); x += w + gap; }
}
function button(label, x, y, w, h, fn, o = {}) { // three ranks: the main action coral, a helpful one yellow, the rest cream
  FIX.push([label, x, y + OY, w, h]); const over = btn(x, y, w, h, fn), on = o.on, d = sink(x, y, w, h), r = Math.min(22, h * 0.3);
  rr(x, y + 5, w, h, r, OUT, null); rr(x, y + d, w, h, r, on ? '#fff3c4' : o.prime ? (hoverOn(over) ? '#ff9c8e' : PRIME) : hoverOn(over) ? '#fffdf3' : o.fill || 'rgba(255,248,231,0.96)', on ? CORAL : OUT, on ? 5 : 3); y += d;
  const sz = o.size || 28;
  if (o.icon) { const iw = o.iw || 34, tw = Math.min(textW(label, sz, F_T), w - iw - 52), x0 = x + (w - iw - 14 - tw) / 2; o.icon(x0 + iw / 2, y + h / 2); fitText(label, x0 + iw + 14, y + h / 2 + 1, sz, o.ink || INK, 'left', F_T, tw + 1); } // the picture and the words as one block in the middle
  else fitText(label, x + w / 2, y + h / 2 + 1, sz, o.ink || INK, 'center', F_T, w - 24);
}
function midW(label, size = 32) { const room = LY.m + LY.w - Math.max(barL, LY.m + LY.btnH) - G2; return Math.min(room, Math.max(MAIN_W, textW(label, size, F_T) + 72)); }
function mainBtn(label, fn) { const w = midW(label); button(label, LY.m + LY.w - w, LY.bot, w, LY.btnH, fn, { size: 32, prime: !/중…$/.test(label) }); } // waiting is not an action: it stays quiet
function wideBtn(label, fn) { mainBtn(label, fn); }
function popKey(label, right, y, fn, main = true, w) { const k = HX ? HX.s : 1, sz = 27 / k, bw = w || textW(label, sz, F_T) + 64 / k; button(label, right - bw, y - 6 / k, bw, 68 / k, fn, { size: sz, prime: main }); return bw; }
function roundKey(x, y, kind, fn, dot) { // a round picture key, 64 across
  const o = btn(x, y, 64, 64, fn); rr(x, y, 64, 64, 32, hoverOn(o) ? '#fff3c4' : 'rgba(255,248,231,0.97)', OUT, 2.6);
  ctx.save(); ctx.translate(x + 32, y + 32); ctx.scale(1.25, 1.25); topIcon(kind, 0, 0); ctx.restore(); if (dot) { ctx.lineWidth = 2; ctx.strokeStyle = OUT; E(x + 55, y + 8, 8, 8, '#e2574c'); }
}
function titleKey(x, kind, size, fn, dot) { // a square key in the title row, 72 across
  const s = 72, y0 = LY.titleY - s / 2, over = btn(x, y0, s, s, fn), y = y0 + sink(x, y0, s, s); FIX.push(['k:' + kind, x, y0 + OY, s, s]);
  rr(x, y0 + 5, s, s, 18, OUT, null); rr(x, y, s, s, 18, hoverOn(over) ? '#fffdf3' : '#fff8e7', OUT, 3); icon(kind, x + s / 2, y + s / 2, size); if (dot) { ctx.lineWidth = 2; ctx.strokeStyle = OUT; E(x + s - 5, y + 5, 8, 8, '#e2574c'); }
}
function bigCard(x, y, w, h, fn, title, sub, fill, art) { // a way to start: its name and one line at the left, a picture at the right
  FIX.push([title, x, y + OY, w, h]); const over = btn(x, y, w, h, fn), d = sink(x, y, w, h, 5); rr(x, y + 6, w, h, 26, OUT, null); rr(x, y + d, w, h, 26, fill, OUT, 3.4); if (hoverOn(over)) rr(x + 2, y + d + 2, w - 4, h - 4, 24, 'rgba(255,255,255,0.22)', null);
  ctx.save(); ctx.translate(0, d); const ts = h >= 120 ? 44 : 34, ss = 22, blk = ts + 12 + ss, ty = y + (h - blk) / 2, aw = art ? 150 : 24;
  fitText(title, x + 28, ty + ts / 2, ts, INK, 'left', F_T, w - 28 - aw); fitText(sub, x + 28, ty + ts + 12 + ss / 2, ss, INK, 'left', F_B, w - 28 - aw);
  if (art) { ctx.save(); ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 22); ctx.clip(); art(x + w - 84, y + h); ctx.restore(); } ctx.restore();
}
function tile(kind, label, x, y, w, h, fn, dot) { // a quieter way in: a picture beside its word
  FIX.push([label, x, y + OY, w, h]); const over = btn(x, y, w, h, fn), d = sink(x, y, w, h), s = 46, tw = textW(label, 28, F_T), x0 = x + (w - s - 12 - tw) / 2;
  rr(x, y + 5, w, h, 22, OUT, null); rr(x, y + d, w, h, 22, hoverOn(over) ? '#fffdf3' : 'rgba(255,248,231,0.97)', OUT, 3); icon(kind, x0 + s / 2, y + d + h / 2, s); text(label, x0 + s + 12, y + d + h / 2 + 1, 28, INK, 'left', null, F_T);
  if (dot) { ctx.lineWidth = 2; ctx.strokeStyle = OUT; E(x + w - 16, y + d + 16, 8, 8, '#e2574c'); }
}

// ---- 홈: the name and the rally, then 개인전 first, 온라인 second, the rest in one quiet row
scenes.title.draw = function () {
  menuBegin();
  const big = H > 1300, bot = H - 52, qh = big ? 104 : 88, hs = big ? 160 : LY.tall ? 132 : 104, ho = big ? 132 : LY.tall ? 108 : 104, X = LY.m, w = LY.w;
  const art = k => (cx, base) => { ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; drawAnimal(setup.animal, cx, base + 26 * k, k, { front: true, t: state.t, accent: SKY, bare: true }); };
  const faces = (cx, base) => { const cy = base - ho / 2; ctx.save(); ctx.translate(cx, cy); ctx.scale(2.3, 2.3); miniFace(3, -10, 0); miniFace(setup.animal, 10, 0); ctx.restore(); };
  const qy = bot - qh, solo = () => { scene = 'format'; }, net2 = () => { scene = 'online'; }; let top;
  if (room) { top = bot - hs; bigCard(X, top, w, hs, () => joinRoom(room), '초대받은 방에 들어가기', '친구가 기다리고 있어요', PRIME, null); }
  else {
    const tw = (w - G2 * 2) / 3;
    tile('trophy', '랭킹', X, qy, tw, qh, () => { scene = 'ranking'; loadTierBoard(); acct.tierAsked = false; });
    tile('capsule', '뽑기', X + tw + G2, qy, tw, qh, () => { acct.wtab = 'gacha'; scene = 'wardrobe'; }, !!(acct.prof && acct.prof.tickets > 0));
    tile('medal', '업적', X + (tw + G2) * 2, qy, tw, qh, () => { acct.wtab = 'ach'; scene = 'wardrobe'; }, anyClaimable());
    if (LY.tall) { const oy = qy - G3 - ho; top = oy - G2 - hs;
      bigCard(X, top, w, hs, solo, '개인전', '컴퓨터와 대결 · 볼머신 연습', PRIME, art(big ? 1.16 : 0.98)); bigCard(X, oy, w, ho, net2, '온라인', '친구와, 또는 공개된 방에서', '#e6d9ff', faces); }
    else { const lw = Math.round((w - G2) * 0.56); top = qy - G3 + 8 - hs; bigCard(X, top, lw, hs, solo, '개인전', '컴퓨터와 대결 · 볼머신 연습', PRIME, null); bigCard(X + lw + G2, top, w - lw - G2, hs, net2, '온라인', '친구와, 또는 공개된 방', '#e6d9ff', null); }
  }
  if (!touchUI) { // the keys, only where there is a keyboard
    const rows = [['이동', '방향키 ← → ↑ ↓'], ['스트로크', 'Q (꾹 눌렀다 놓으면 파워샷)'], ['슬라이스 · 로브 · 스매시', 'W · E · R'], ['일시정지 · 소리 · 낙하지점', 'P · M · G']], st = 34, ph = rows.length * st + 32, py = top - G2 - ph; rr(X, py, w, ph, 20, 'rgba(255,248,231,0.9)', '#e6dccd', 2);
    rows.forEach((c, i) => { const y = py + 16 + st * (i + 0.5); text(c[0], X + 28, y, 20, '#6f6068', 'left', null, F_B); text(c[1], X + 300, y, 21, INK, 'left', null, F_B); }); top = py;
  }
  if (LY.tall) { const r0 = LY.sb + 8, r1 = top - 20, room2 = r1 - r0, k = clamp(room2 / 390, 0.9, 1.12), h = 366 * k, y0 = r0 + (room2 - h) / 2, sp = clamp((room2 - h) * 0.25, 0, 40);
    ctx.save(); ctx.translate(W / 2, y0); ctx.scale(k, k); ctx.translate(-W / 2, 0); drawTitleShow(state.t, 72 - sp, 338 + sp); ctx.restore(); }
  else drawTitleShow(state.t, 146, Math.min(412, top - 34));
  { const P = acct.prof, t = acct.user ? (P && P.nickname ? P.nickname : '로그인됨') : '로그인', mt = P && P.nickname ? myTier() : null, cw = textW(t, 24, F_T) + 52 + (mt ? 34 : 0), cx = X + w - cw, cy = 16, over = btn(cx, cy, cw, 64, () => openProfile(null));
    rr(cx, cy, cw, 64, 32, hoverOn(over) ? '#fff3c4' : 'rgba(255,248,231,0.97)', OUT, 2.6); if (mt) drawTier(tierOf(mt), cx + 32, cy + 32, 17); text(t, cx + (mt ? 34 : 0) + (cw - (mt ? 34 : 0)) / 2, cy + 33, 24, acct.user ? INK : '#2f74c0', 'center', null, F_T);
    roundKey(cx - 16 - 64, cy, FB_ICON, openFeedback); roundKey(cx - 32 - 128, cy, 'megaphone', openNotices, noticeUnread());
    if (lobbyNet.online) onlinePill(X, cy + 7); }
  text(`v${APP_VERSION} · 레이아웃 테스트 · © 2026 IGNUZNIM`, W / 2, LY.copy, 16, 'rgba(59,51,64,0.7)', 'center', null, F_B);
  menuEnd(); if (!installPop.seen) { installPop.seen = true; installStart(); } if (installPop.open) drawInstallPop();
};

// ---- 로그인: what it brings, then the ways in, one under the other
{ const old = scenes.account.draw; scenes.account.draw = function () {
  if (acct.user) return old.call(this);
  menuBegin('로그인'); const on = acct.providers || ['google', 'kakao'], PV = [['google', 'Google로 로그인', '#ffffff'], ['kakao', '카카오로 로그인', '#FEE500'], ['apple', 'Apple로 로그인', '#ffffff']].filter(q => on.includes(q[0]));
  const P = 32, y0 = LY.top, h = P + 40 + 16 + 64 + G3 + PV.length * TAP + (PV.length - 1) * G2 + P + 4, x = LY.m + P, w = LY.w - P * 2; panel(LY.m, y0, LY.w, h);
  text('로그인하면', x, y0 + P + 20, 34, INK, 'left', null, F_T); fitText('옷장 · 뽑기 기계 · 업적을 쓰고', x, y0 + P + 72, 23, '#5d4f58', 'left', F_B, w); fitText('기기를 바꿔도 그대로 이어져요', x, y0 + P + 106, 23, '#5d4f58', 'left', F_B, w);
  PV.forEach(([id, t, f], i) => button(t, x, y0 + P + 120 + G3 + i * (TAP + G2), w, TAP, () => signIn(id), { size: 28, fill: f, icon: (cx, cy) => brandLogo(id, cx, cy, 34) }));
  sideBtn('뒤로', () => { scene = 'title'; }); menuEnd('', '처음 로그인하면 뽑기권 100장을 드려요');
}; }

// ---- 선수 선택: four to a row, so every card is a full finger wide; the chosen one below, name first; the way on is a key
scenes.select.draw = function () {
  menuBegin('선수 선택');
  const end = contentEnd() - (net ? 52 : 0), room2 = end - LY.top, ch = Math.floor(clamp((room2 - 344 - G3) / 3, 92, 172)), cw = (LY.w - G1 * 3) / 4, k = clamp(ch / 104, 0.86, 1.6), tight = ch < 112;
  ANIMALS.forEach((A, i) => { const x = LY.m + (i % 4) * (cw + G1), y = LY.top + Math.floor(i / 4) * (ch + G1), on = i === state.sel, cx = x + cw / 2;
    const over = btn(x, y, cw, ch, () => { if (state.sel === i) pickAnimal(); else { state.sel = i; tone(660, 0.05, 'sine', 0.15); } });
    rr(x, y, cw, ch, 18, on ? '#fff3c4' : hoverOn(over) ? '#fffdf3' : 'rgba(255,248,231,0.95)', on ? CORAL : OUT, on ? 5 : 3); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT;
    drawAnimal(i, tight ? x + 46 : cx, y + ch - (tight ? 16 : 40), 0.47 * k * (tight ? 1.12 : 1), { front: true, t: on ? state.t : 0.4, anim: on ? 'run' : 'idle', accent: on ? CORAL : '#d9cbbd' });
    if (tight) fitText(A.ko, x + 84, y + ch / 2, 25, INK, 'left', F_T, cw - 92); else text(A.ko, cx, y + ch - 19, 24, INK, 'center', null, F_T); });
  const a = state.sel, A = ANIMALS[a], gear = myGear(a), py = LY.top + 3 * ch + 2 * G1 + G2 + 4, ph = end - py, P = 28, x = LY.m + P; panel(LY.m, py, LY.w, ph);
  const low = ph < 330, sg = low ? 32 : clamp((ph - P * 2 - 112) / 5, 33, 46), sy0 = py + ph - P - sg * 4 - 10, ks = low ? 1.15 : clamp((ph - 80) / 145, 1.5, 1.95), hs = low ? 72 : 76, hx = LY.m + LY.w - 20 - hs, hy = py + 20, ax = LY.m + LY.w - 114, ay = py + ph - 34;
  text(A.ko, x, py + P + 20, 42, INK, 'left', null, F_T); text(A.note, low ? x + textW(A.ko, 42, F_T) + 18 : x, py + P + (low ? 22 : 66), 25, '#b24f49', 'left', null, F_H); // a short panel: the note on the name's line
  ctx.fillStyle = 'rgba(70,90,140,0.2)'; ctx.beginPath(); ctx.ellipse(ax, ay, 26 * ks, 6 * ks, 0, 0, 7); ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; drawAnimal(a, ax, ay, ks, { front: true, t: state.t, accent: CORAL, gear });
  { const over = btn(hx, hy, hs, hs, () => openCloset('select', state.sel)), d = sink(hx, hy, hs, hs); rr(hx, hy + 5, hs, hs, 18, OUT, null); rr(hx, hy + d, hs, hs, 18, hoverOn(over) ? '#fffdf3' : '#ffffff', OUT, 3); icon('hanger', hx + hs / 2, hy + d + hs / 2 - 9, 44); text('옷장', hx + hs / 2, hy + d + hs - 14, 18, INK, 'center', null, F_T); }
  statBars(a, x, sy0, gearBonus(gear), sg);
  sideBtn(net ? '나가기' : '뒤로', () => { if (net) goHome(); else scene = setup.practice || FLOW3 ? 'format' : 'mode'; }); if (!net) flowDots(FLOW3 ? 1 : 2);
  mainBtn(net && net.myPick ? (net.myPick.animal === state.sel ? '준비 완료!' : '이 선수로 바꾸기') : '이 선수로 결정', () => { if (net && net.myPick && net.myPick.animal === state.sel) onlineUnpick(); else pickAnimal(); });
  if (net) { const me = !!net.myPick, R = net.ready || { n: 0, need: 2 }, team = net.kind === 'single' ? '' : (net.role === 'host' ? 0 : net.seat) % 2 === 0 ? 'A팀 · ' : 'B팀 · ', y = end + 12;
    rr(LY.m, y, LY.w, 44, 22, 'rgba(59,51,64,0.88)', null); fitText(`${KINDS[net.kind] ? KINDS[net.kind].ko + ' · ' : ''}${FORMATS[setup.format].ko} · ${COURTS[setup.court].ko}  |  ${team}나 ${me ? '준비 완료' : '고르는 중'} · 준비 ${R.n}/${R.need}`, W / 2, y + 22, 19, CREAM, 'center', F_B, LY.w - 40); }
  menuEnd(net ? '' : KB('← → ↑ ↓ 로 고르고 Enter'), net ? (net.myPick ? '모두 고르면 시작해요\n다른 선수를 눌러 바꿀 수 있어요' : '선수를 고르고 결정을 눌러요') : '고른 선수를 한 번 더 눌러도 결정돼요\n옷장 버튼으로 아이템을 입혀요\n입힌 아이템은 이 선수에게만 적용돼요');
};

// ---- 경기 방식: 단식 · 복식, the three lengths as one group, the practice court apart from them
scenes.format.draw = function () {
  if (state.fm == null) state.fm = FORMAT_IDS.indexOf(setup.format);
  menuBegin('경기 방식'); const SH = net ? 0 : 96; if (!net) drawDoublesSwitch(LY.top, SH);
  const how = { flash: '10점을 먼저 따면 승리 (2점 차)', short: '4게임 먼저 · 40-40이면 한 포인트로 결정', regular: '세트 3개를 먼저 따면 승리', practice: '샷마다 타이밍 · 속도 · 떨어진 곳을 알려 줘요' };
  const top = net ? LY.top : LY.top + SH + 28, end = contentEnd(), pr = net ? 0 : clamp((end - top) * 0.19, 96, 124), ch = Math.min(228, (end - top - (net ? 0 : pr + G3) - G2 * 2) / 3), full = ch >= 128, B = !net && drawDoublesSwitch.blk, sw = 132, sx = (B ? (B[0] + B[1]) / 2 : LY.m + LY.w * 0.75) - sw / 2;
  [...FORMAT_IDS, ...(net ? [] : ['practice'])].forEach((id, i) => { const prac = id === 'practice', h = prac ? pr : ch, y = prac ? top + 3 * ch + 2 * G2 + G3 : top + i * (ch + G2), x = LY.m + 28, name = prac ? '볼머신장 가기' : FORMATS[id].ko, sub = prac ? '볼머신과 레슨 9개 · 공 치는 법 익히기' : rules(id).sub, three = full && !prac, by = y + h / 2 - (three ? 56 : 38);
    card(LY.m, y, LY.w, h, () => pickFormat(i), i === state.fm, prac ? '#eef7ff' : null); text(name, x, by + 20, 38, INK, 'left', null, F_T);
    const tag = id === 'short' ? '추천' : prac ? '연습모드' : '', nw = textW(name, 38, F_T); if (tag) { const tw = textW(tag, 20, F_T) + 28; rr(x + nw + 14, by + 3, tw, 34, 17, prac ? '#cfe6fb' : '#ffd9d2', null); text(tag, x + nw + 14 + tw / 2, by + 20, 20, prac ? '#1d4a73' : '#8f3329', 'center', null, F_T); } // a label, so pale and without an outline: not one more key
    const sl = LVUI === 'card' && !net && !prac, room2 = sl ? sx - 28 - x : LY.w - 56 - (prac ? 40 : 0);
    fitText(sub, x, by + 62, 23, prac ? '#2f6ca8' : '#b24f49', 'left', F_H, room2); if (three) fitText(how[id], x, by + 98, 20, '#6f6068', 'left', F_B, room2);
    if (sl) levelSlider(id, sx, y + h / 2 - 8, sw, lvOf(id)); else { const ax = LY.m + LY.w - 36, ay = y + h / 2; ctx.save(); ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#8a7a82'; ctx.beginPath(); ctx.moveTo(ax - 6, ay - 12); ctx.lineTo(ax + 6, ay); ctx.lineTo(ax - 6, ay + 12); ctx.stroke(); ctx.restore(); }
    ctx.restore(); });
  sideBtn('뒤로', formatBack); if (!net) flowDots(0);
  menuEnd(KB('↑ ↓ 로 고르고 Enter'), '카드를 누르면 다음으로 넘어가요\n카드 오른쪽 막대를 밀어 난이도를 정해요\n경기 방식마다 고른 난이도가 그대로 유지돼요');
};

// ---- 온라인 대결: the quickest way in is the page's main key; making a room and a friend's code are worded keys over the list
scenes.online.draw = function () {
  menuBegin('온라인 대결'); if (lobbyNet.online) onlinePill(LY.m + LY.w - onlinePillW(), LY.titleY - 25);
  const hw = (LY.w - G2) / 2, glyph = kind => (cx, cy) => { ctx.save(); ctx.translate(cx, cy); ctx.lineJoin = ctx.lineCap = 'round'; if (kind === 'plus') { ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke(); } else { rr(-22, -13, 44, 26, 7, '#ffffff', OUT, 2.8); for (const dx of [-11, 0, 11]) E(dx, 0, 3.4, 3.4, INK, 0, true); } ctx.restore(); };
  button('방 만들기', LY.m, LY.top, hw, TAP, () => { state.pub = signedIn(); scene = 'make'; }, { size: 28, icon: glyph('plus'), iw: 28 });
  button('코드로 참가', LY.m + hw + G2, LY.top, hw, TAP, () => openNick('code'), { size: 28, icon: glyph('code'), iw: 46 }); nowKey();
  const py = LY.top + TAP + G3, ph = contentEnd() - py, rh = 112, v0 = py + 68, v1 = py + ph - 12, L = lobbyNet.rooms, P = 28; panel(LY.m, py, LY.w, ph); text('공개된 방', LY.m + P, py + 36, 28, INK, 'left', null, F_T);
  if (signedIn()) text(lobbyNet.loading && !lobbyNet.at ? '불러오는 중…' : `${L.length}개`, LY.m + LY.w - P, py + 36, 22, '#6f6068', 'right', null, F_T);
  if (!signedIn()) { const cy = (v0 + v1) / 2 - 20, bw = textW('로그인', 27, F_T) + 88; text('로그인하면 공개된 방을 볼 수 있어요', W / 2, cy - 62, 28, INK, 'center', null, F_T); text('친구와는 로그인 없이 방 코드로 할 수 있어요', W / 2, cy - 22, 22, '#6f6068', 'center', null, F_B); button('로그인', W / 2 - bw / 2, cy + 20, bw, 76, () => { scene = 'account'; }, { size: 27, fill: '#fff3c4' }); }
  else if (!L.length) { const cy = (v0 + v1) / 2 - 20; text(!lobbyNet.at ? '방을 찾는 중…' : '지금 열린 방이 없어요', W / 2, cy - 22, 30, INK, 'center', null, F_T); if (lobbyNet.at) text('방을 만들어 공개해 두면 누군가 찾아와요', W / 2, cy + 22, 22, '#6f6068', 'center', null, F_B); }
  else { const key = JSON.stringify(['L2', L.map(r => [r.code, r.seats_taken, r.nickname, r.animal, r.kind, r.format])]);
    scrollView(SCR.rooms, v0, v1, key, L.length * rh + 4, () => { L.forEach((r, i) => { const y = i * rh, x = LY.m + G1, w = LY.w - G1 * 2, bw = 116; rr(x, y + 2, w, rh - 12, 20, '#ffffff', '#e6dccd', 2); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; drawAnimal(r.animal, x + 52, y + 92, 0.48, { front: true, t: 0.4, accent: CORAL });
      const tx = x + 104, tr = x + w - bw - 16 - G2, seats = `${r.seats_taken}/${r.seats_total}명`, sw = textW(seats, 23, F_T); fitText(r.nickname, tx, y + 34, 28, INK, 'left', F_T, tr - tx - sw - 12); text(seats, tr, y + 35, 23, '#2f7a48', 'right', null, F_T);
      fitText(KINDS[r.kind] ? `${KINDS[r.kind].ko} · ${FORMATS[r.format] ? FORMATS[r.format].ko : '경기 길이 미정'}` : '모이면 방장이 경기 방식을 정해요', tx, y + 72, 21, '#6f6068', 'left', F_T, tr - tx); button('참가', x + w - bw - 14, y + 14, bw, 72, () => joinRoom(r.code), { size: 26, fill: '#fff3c4' }); }); return L.length * rh + 4; }, '255,248,231'); }
  sideBtn('뒤로', () => { scene = 'title'; }); mainBtn('바로 참가', joinAny);
  menuEnd('', '바로 참가: 빈자리가 있는 방에 바로 들어가요\n코드로 참가: 친구가 보낸 방 코드를 넣어요'); if (codeBox.open) drawCodeBox();
};

// ---- 일시정지: the small switches of the match live here with their words; the court keeps one key
scenes.pause.draw = function () {
  drawMatch(); hot = []; OY = 0; modalIn(0.6);
  const pw = 560, px = (W - pw) / 2, P = 28, ph = P + 56 + 8 + 28 + G3 + 116 + G3 + TAP + P, ct = Math.round(H / 2 - ph / 2), cy = H / 2; rr(px, ct + 6, pw, ph, 28, 'rgba(59,51,64,0.35)', null); rr(px, ct, pw, ph, 28, '#fffaf0', OUT, 3);
  text(m.online ? '잠깐!' : '일시정지', px + P, ct + P + 28, 48, INK, 'left', null, F_T); text(m.online ? '온라인 경기는 멈추지 않아요' : '숨 한번 고르고 가요', px + P, ct + P + 78, 23, '#b24f49', 'left', null, F_T); roundKey(px + pw - P - 64, ct + P, FB_ICON, openFeedback);
  const ry = ct + P + 92 + G3, tw = (pw - P * 2 - G1 * 2) / 3;
  [['sound', '소리', muted ? '꺼짐' : '켜짐', () => setMuted(!muted)], ['guide', '낙하지점', guide ? '켜짐' : '꺼짐', toggleGuide], ['help', '조작법', '보기', () => openHelp(0)]].forEach(([k, t, s, fn], i) => { const x = px + P + i * (tw + G1), over = btn(x, ry, tw, 116, fn), d = sink(x, ry, tw, 116), off = s === '꺼짐';
    rr(x, ry + 5, tw, 116, 20, OUT, null); rr(x, ry + d, tw, 116, 20, off ? '#efe7da' : hoverOn(over) ? '#fffdf3' : '#ffffff', OUT, 3); matchGlyph(k, x + tw / 2, ry + d + 32); text(t, x + tw / 2, ry + d + 68, 23, INK, 'center', null, F_T); text(s, x + tw / 2, ry + d + 95, 18, off ? '#7a6872' : '#2f7a48', 'center', null, F_T); });
  const by = ct + ph - P - TAP, gw = (pw - P * 2 - G2) * 0.4, mw = pw - P * 2 - G2 - gw; button('홈으로', px + P, by, gw, TAP, () => { state.quit = clock.now(); }, { size: 28 }); button('계속하기', px + pw - P - mw, by, mw, TAP, () => { scene = 'play'; }, { size: 31, prime: true });
  if (!touchUI) text('P 계속하기 · Backspace 홈으로 · H 도움말', W / 2, ct + ph + 34, 20, CREAM, 'center', OUT, F_B);
  if (state.quit) { const PQ = popIn(clock.now() - state.quit), w = POP_S, h = 28 + 36 + 12 + 26 + G3 + 80 + 28, x = (W - w) / 2, y = cy - h / 2;
    ctx.fillStyle = `rgba(59,51,64,${0.45 * PQ.a})`; ctx.fillRect(0, 0, W, H); btn(0, 0, W, H, () => { state.quit = 0; });
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(PQ.k, PQ.k); ctx.translate(-W / 2, -cy); ctx.globalAlpha = PQ.a; rr(x, y + 6, w, h, 26, 'rgba(59,51,64,0.35)', null); rr(x, y, w, h, 26, '#fffaf0', OUT, 3); btn(x, y, w, h, () => {});
    text('홈으로 갈까요?', x + 28, y + 28 + 18, 33, INK, 'left', null, F_T); text(m.online ? '이 경기에서 나가요' : '이 경기는 기록되지 않아요', x + 28, y + 28 + 48 + 13, 22, '#6f6068', 'left', null, F_B);
    const qy = y + h - 28 - 80, bw = (w - 56 - G2) / 2; button('취소', x + 28, qy, bw, 80, () => { state.quit = 0; }, { size: 28 }); button('홈으로', x + 28 + bw + G2, qy, bw, 80, () => { state.quit = 0; goHome(); }, { size: 28, prime: true }); ctx.restore(); }
};
function matchGlyph(kind, cx, cy) { // the small keys' own pictures, without their boxes
  ctx.save(); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; ctx.lineJoin = ctx.lineCap = 'round';
  if (kind === 'pause') { rr(cx - 14, cy - 17, 10, 34, 4, CORAL, OUT, 2.6); rr(cx + 4, cy - 17, 10, 34, 4, CORAL, OUT, 2.6); }
  else if (kind === 'help') { E(cx, cy, 17, 17, SKY); text('?', cx, cy + 1, 27, CREAM, 'center', OUT, F_T); }
  else if (kind === 'guide') { ctx.setLineDash([5, 5]); ctx.strokeStyle = guide ? OUT : '#a2929a'; ctx.beginPath(); ctx.ellipse(cx, cy + 5, 18, 9, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = OUT; E(cx, cy - 6, 7, 7, guide ? BALL : '#e9dccb'); }
  else { poly([cx - 15, cy - 5, cx - 8, cy - 5, cx, cy - 13, cx, cy + 13, cx - 8, cy + 5, cx - 15, cy + 5], muted ? '#e9dccb' : SKY); ctx.beginPath(); if (muted) { ctx.strokeStyle = '#e2574c'; ctx.lineWidth = 3.4; ctx.moveTo(cx + 6, cy - 6); ctx.lineTo(cx + 17, cy + 6); ctx.moveTo(cx + 17, cy - 6); ctx.lineTo(cx + 6, cy + 6); } else { ctx.arc(cx + 2, cy, 8, -0.9, 0.9); ctx.moveTo(cx + 2 + 14 * Math.cos(0.8), cy - 14 * Math.sin(0.8)); ctx.arc(cx + 2, cy, 14, -0.8, 0.8); } ctx.stroke(); }
  ctx.restore();
}
function matchPause() { const s = 72, x = W - 12 - s, y0 = 10, fn = () => { if (scene === 'play') scene = 'pause'; }, over = btn(x, y0, s, s, fn), y = y0 + sink(x, y0, s, s); rr(x, y0 + 5, s, s, 18, OUT, null); rr(x, y, s, s, 18, hoverOn(over) ? '#fff3c4' : 'rgba(255,248,231,0.97)', OUT, 3); matchGlyph('pause', x + s / 2, y + s / 2); }

{ const old = scenes.help.draw; scenes.help.draw = function () { // the help window gets a key that closes it, under the card, where there is room
  old.call(this); const y = H / 2 + 400 * popScale(640, 800, POP_M) + 20; if (y + TAP + 12 <= H && touchUI) button('닫기', W / 2 - 120, y, 240, TAP, closeHelp, { size: 30, prime: true });
}; }

// ---- 결과: who won, then the score between the two sides, then the numbers in the same two columns
scenes.results.draw = function () {
  menuBegin();
  const sc = m.sc, w = sc.winner, vt = view % 2, me = w === vt, guest = net && net.role === 'guest', reg = canRank(), riv = m.online && rival.last && rival.last.opp === oppOf(), row = reg || riv;
  const a = vt, b = 1 - vt, one = sc.sets.length < 2, r0 = LY.tall ? LY.sb : 0, rowh = reg ? 72 : TAP, need = 150 + 24 + 176 + 56 + (one ? 0 : 38) + 28 + 4 * 46 + 52 + 20 + (row ? G2 + rowh : 0), over = Math.max(0, need - (contentEnd() + 14 - r0 - 4)), st4 = 46 - Math.min(10, over / 4), cut = Math.min(56, Math.max(0, over - 40)), ph = 24 + 176 - cut + 56 + (one ? 0 : 38) + 28 + 4 * st4 + 52 + 20, all = 150 + ph + (row ? G2 + rowh : 0), ak = 1 - cut / 200, y0 = Math.max(r0 + 4, r0 + (contentEnd() - r0 - all) / 2), py = y0 + 150, cl = LY.m + 130, cr = LY.m + LY.w - 130; state.resDy = y0 + 53 - (LY.titleY - 10);
  text(me ? '승리!' : '패배', W / 2, y0 + 53, 84, me ? CORAL : '#7f8fb5', 'center', OUT, F_T); fitText(`${rules().ko} · ${NAME(w)} 승리`, W / 2, y0 + 120, 29, INK, 'center', F_H, LY.w - 16, CREAM); panel(LY.m, py, LY.w, ph);
  const fy = py + 24 + 170 - cut; [[a, cl, CORAL, '#b24f49'], [b, cr, SKY, '#2f6ca8']].forEach(([t, x, c, ink]) => { const tp = mates(t), two = tp.length > 1; ctx.fillStyle = 'rgba(70,90,140,0.16)'; ctx.beginPath(); ctx.ellipse(x, fy, two ? 74 : 46, 10, 0, 0, 7); ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT;
    tp.slice().reverse().forEach((q, k) => drawAnimal(q.a, x + (two ? (k ? -30 : 34) : 0), fy, (two ? 0.92 : 1.18) * ak, { front: true, accent: c, anim: t === w ? 'cheer' : 'sad', t: state.t + k }));
    if (two) tp.forEach((q, k) => fitText(pName(q), x, fy + 28 + k * 27, 22, ink, 'center', F_T, 220)); else fitText(NAME(t), x, fy + 36, 28, ink, 'center', F_T, 220); });
  const big = one ? (sc.sets[0] || sc.games || [0, 0]) : sc.won; text(`${big[a]}`, W / 2 - 62, py + 112 - cut * 0.6, 84, a === w ? INK : '#a8999f', 'center', null, F_N); text(':', W / 2, py + 106 - cut * 0.6, 56, '#8a7a82', 'center', null, F_N); text(`${big[b]}`, W / 2 + 62, py + 112 - cut * 0.6, 84, b === w ? INK : '#a8999f', 'center', null, F_N);
  let y = fy + 6 + 56; if (!one) { text(sc.sets.map(g => `${g[a]}-${g[b]}`).join('   '), W / 2, y + 22, 27, '#6f6068', 'center', null, F_N); y += 38; }
  y += 28; const S = m.stats, sum = q => [teamStat(q, 0), teamStat(q, 1)]; [['딴 포인트', S.pts], ['스위트 스폿', sum(S.sweet)], ['파워샷', sum(S.power)], ['에이스', sum(S.aces)]].forEach((r, i) => { const yy = y + i * st4 + 20; if (i % 2 === 0) rr(LY.m + 20, yy - st4 / 2, LY.w - 40, st4, 12, 'rgba(234,223,210,0.45)', null); text(r[0], W / 2, yy, 23, '#6f6068', 'center', null, F_B); text('' + r[1][a], cl, yy, 31, INK, 'center', null, F_N); text('' + r[1][b], cr, yy, 31, INK, 'center', null, F_N); });
  text(`가장 긴 랠리 ${S.longest}번`, W / 2, y + 4 * st4 + 28, 26, '#b24f49', 'center', null, F_H);
  const ry = py + ph + G2;
  if (reg) { rr(LY.m, ry, LY.w, 72, 20, 'rgba(255,248,231,0.92)', '#e6dccd', 2); fitText(rank.sent === m ? rank.msg : '명예의 전당에 기록하는 중…', W / 2, ry + 36, 25, rank.sent === m ? '#b24f49' : '#6f6068', 'center', F_T, LY.w - 40); }
  else if (riv) { const R = rival.last, over = btn(LY.m, ry, LY.w, TAP, () => openProfile(R.opp)), st = streakOf(R.recent); rr(LY.m, ry + 5, LY.w, TAP, 20, OUT, null); rr(LY.m, ry, LY.w, TAP, 20, hoverOn(over) ? '#fffdf3' : '#fff8e7', OUT, 3); const op = m.P.find(p => p.team !== m.P[view].team); if (op) miniFace(op.a, LY.m + 48, ry + 44, 24);
    fitText(`${R.opp}${((R.opp.charCodeAt(R.opp.length - 1) - 0xac00) % 28 > 0) ? '과' : '와'} 상대 전적`, LY.m + 88, ry + (st ? 32 : 44), 23, INK, 'left', F_T, LY.w - 310); if (st) text(st, LY.m + 88, ry + 62, 18, R.recent.slice(-1) === 'W' ? '#2f7a48' : '#c0392b', 'left', null, F_T); text(`${R.w}승 ${R.l}패`, LY.m + LY.w - 56, ry + 45, 30, INK, 'right', null, F_N); text('›', LY.m + LY.w - 28, ry + 43, 32, '#8a7a82', 'center', null, F_T); }
  if (net) sideBtn('방 목록', leaveOnline); else sideBtn('홈으로', goHome);
  if (guest && net.ask) mainBtn('다시 하기 (방에 남기)', guestStay);
  else if (guest) { const gx = barL + G2, gw = LY.m + LY.w - gx; rr(gx, LY.bot, gw, LY.btnH, 22, 'rgba(255,248,231,0.7)', '#cdbfb3', 2.4); fitText('방장이 다시 하자고 하면', gx + gw / 2, LY.bot + 30, 23, INK, 'center', F_T, gw - 24); fitText('남을지 고를 수 있어요', gx + gw / 2, LY.bot + 59, 23, INK, 'center', F_T, gw - 24); }
  else mainBtn(net ? '다시 하기 (방으로)' : '다시 하기', () => { if (net) onlineAgain(); else { reset(); scene = 'play'; } });
  menuEnd(guest ? '' : net ? '' : KB('Enter : 다시 하기 · Esc : 홈으로')); drawGift();
};

