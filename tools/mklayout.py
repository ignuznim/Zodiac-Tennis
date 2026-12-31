#!/usr/bin/env python3
"""Build layout/index.html from index.html: the Better Layout draft, beside the live game.

Run from the repo root after a change to index.html or tools/layout/ui.js:  python3 tools/mklayout.py
index.html is only read. The draft is the live game plus tools/layout/ui.js (new drawing code) and the
SWAPS below; each must be found exactly the stated number of times, or the build stops.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SWAPS = [  # (old, new, times)
    ('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">', 1),
    ('<title>십이지 테니스</title>', '<title>십이지 테니스 · 레이아웃 테스트</title>\n<meta name="robots" content="noindex">', 1),
    ('<link rel="manifest" href="manifest.webmanifest">\n', '', 1),  # saved to a home screen it would open the live game
    # sizes shared by every page
    ('w: 640, btnH: 68,', 'w: 640, btnH: 88,', 1),
    ("const wardW = () => Math.max(MAIN_W, 2 * 68 +", "const wardW = () => Math.max(MAIN_W, 2 * 88 +", 1),
    # home: the lanterns hang under the row of keys, not behind it
    ("ctx.beginPath(); ctx.moveTo(0, 46); ctx.quadraticCurveTo(W / 2, 106, W, 46); ctx.stroke();", "const LD = (scene === 'title' || scene === 'notice') && hb > 260 ? 52 : 0; ctx.beginPath(); ctx.moveTo(0, 46 + LD); ctx.quadraticCurveTo(W / 2, 106 + LD, W, 46 + LD); ctx.stroke();", 1),
    ("lantern(u * W, 46 + 60 * 2 * u * (1 - u) + 12)", "lantern(u * W, 46 + LD + 60 * 2 * u * (1 - u) + 12)", 1),
    # select: four to a row, for the arrow keys too
    ("if (anyHit(...K_D)) state.sel = (state.sel + 6) % 12; if (anyHit(...K_U)) state.sel = (state.sel + 6) % 12;", "if (anyHit(...K_D)) state.sel = (state.sel + 4) % 12; if (anyHit(...K_U)) state.sel = (state.sel + 8) % 12;", 1),
    # 티어 랭킹: taller rows, the hall's key at the end of the title row
    ("rh = 66, x0 = LY.m + LY.pad, hy = py + 32;", "rh = 82, x0 = LY.m + LY.pad, hy = py + 32;", 1),
    ("{ const hs = 56, hx = LY.m + LY.w - hs, hy0 = LY.titleY - 27, over = btn(hx, hy0, hs, 54, openHall)", "titleKey(LY.m + LY.w - 72, 'shrine', 50, openHall); if (0) { const hs = 56, hx = LY.m + LY.w - hs, hy0 = LY.titleY - 27, over = btn(hx, hy0, hs, 54, openHall)", 1),
    # 뽑기 · 업적: the other page's key beside the tickets, the pull as the main key
    ("{ const hs = 56, hx = LY.m, hy0 = LY.titleY - 27, over = btn(hx, hy0, hs, 54, () => wgo(", "titleKey(LY.m + LY.w - 72 - (acct.prof ? ticketPillW(acct.prof.tickets) * 1.55 + 16 : 0), ach ? 'capsule' : 'medal', 46, () => wgo(ach ? 'gacha' : 'ach'), !!acct.prof && (ach ? acct.prof.tickets > 0 : ACH.some(a => claimable(a[0])))); if (0) { const hs = 56, hx = LY.m, hy0 = LY.titleY - 27, over = btn(hx, hy0, hs, 54, () => wgo(", 1),
    ("mid ? '#fff7d6' : '#fff3c4', OUT, 3);\n", "hoverOn(mid) ? '#ff9c8e' : CORAL, OUT, 3);\n", 1),
    ("18, '#b0603a', 'center', null, F_T);\n}", "18, INK, 'center', null, F_T);\n}", 1),
    ("claimAll, { size: 31, fill: '#ffd36b' })", "claimAll, { size: 31, prime: true })", 1),
    ("+ 64), y0 + 210, textW('로그인하러 가기', 28, F_T) + 64, 66, () => { scene = 'account'; }, { size: 28, fill: '#fff3c4' })", "+ 64), y0 + 190, textW('로그인하러 가기', 28, F_T) + 64, 84, () => { scene = 'account'; }, { size: 28, prime: true })", 1),
    # 내 방: the keys on the room's card
    ("x0 + inner - 230, y + 4, 230, 60, copyLink", "x0 + inner - 230, y - 8, 230, 66, copyLink", 1),
    ("x0 + inner - 112, y + 2, 112, 44, () => { net.chg", "x0 + inner - 124, y - 1, 124, 50, () => { net.chg", 1),
    # 명예의 전당: tabs a finger can hit
    ("over = btn(x, fy, tw, 46, () =>", "over = btn(x, fy, tw, 68, () =>", 1),
    ("rr(x, fy, tw, 46, 14, on ?", "rr(x, fy, tw, 68, 18, on ?", 1),
    ("text(MODE_KO[id], x + tw / 2, fy + 24, 21,", "text(MODE_KO[id], x + tw / 2, fy + 35, 26,", 1),
    ("v0 = fy + 46 + 8,", "v0 = fy + 68 + 12,", 1),
    ("(LY.bot - 22 - fy - 46 - 360 - 36) / 7, 32, 42)", "(LY.bot - 22 - fy - 68 - 360 - 36) / 7, 32, 56)", 1),
    # the match: one key at the corner (소리, 낙하지점 and 조작법 are in 일시정지), the board gets the room
    ("(m.online ? W - 188 : W - 128) - 12 - 12 - base", "(m.online ? W - 168 : W - 84) - 12 - 12 - base", 1),
    ("  iconBtn(W - 68, 10, 'pause', () => { if (scene === 'play') scene = 'pause'; });\n  iconBtn(W - 128, 68, 'sound', () => setMuted(!muted));\n  iconBtn(W - 128, 10, 'guide', toggleGuide);\n  iconBtn(W - 68, 68, 'help', () => openHelp(0));\n", "  matchPause();\n", 1),
    ("const x = W - 188, y = 10, w = 56, k0 = 54, step = 50,", "const x = W - 168, y = 10, w = 72, k0 = 72, step = 72,", 1),
    ("const cx = x + w / 2, cy = y + 28; ctx.lineWidth = 2.6; ctx.strokeStyle = OUT;\n  if (emoOpen)", "const cx = x + w / 2, cy = y + 36; ctx.lineWidth = 2.6; ctx.strokeStyle = OUT;\n  if (emoOpen)", 1),
    ("emoPic(i, bx + bs / 2, by + (step - 6) / 2, 18); });", "emoPic(i, bx + bs / 2, by + (step - 6) / 2, 25); });", 1),
    # the typed windows (한마디, 닉네임): keys as tall as the drawn windows'
    ("height: calc(var(--u, 0.6) * 56px); padding: 0 calc(var(--u, 0.6) * 30px); font-size: calc(var(--u, 0.6) * 25px); background: #fff3c4;", "height: max(44px, calc(var(--u, 0.6) * 72px)); padding: 0 calc(var(--u, 0.6) * 36px); font-size: calc(var(--u, 0.6) * 28px); background: #ff8a7a;", 1),
]
MARK = "// ---- Loop: fixed step, frame time clamped"

s = (ROOT / 'index.html').read_text()
for old, new, times in SWAPS:
    n = s.count(old)
    if n != times:
        sys.exit(f'mklayout: "{old[:90]}" found {n} times in index.html (expected {times}); update tools/mklayout.py')
    s = s.replace(old, new)
if s.count(MARK) != 1:
    sys.exit('mklayout: the loop marker was not found once')
s = s.replace(MARK, (ROOT / 'tools/layout/ui.js').read_text() + MARK)
(ROOT / 'layout').mkdir(exist_ok=True)
(ROOT / 'layout/index.html').write_text(s)
print('layout/index.html written')
