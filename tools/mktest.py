#!/usr/bin/env python3
"""Build test/index.html from index.html: the test page players never see.

Run from the repo root after every change to index.html:  python3 tools/mktest.py
It differs from the live game only in what is listed in SWAPS below; each line must be found
exactly once, so a renamed setting stops the build instead of silently dropping the switch.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
Q = "new URLSearchParams(location.search).get"
SWAPS = [
    # the page sits in test/, its files one level up
    ('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../">'),
    ('<title>십이지 테니스</title>', '<title>십이지 테니스 · 테스트</title>'),
    # online: the room server by default (?relay=off for phone to phone, ?relay=wss://... for another server)
    ("const NETDIAG = false;", "const NETDIAG = true;"),
    ("const RELAY = '';", "const RELAY = (r => r === 'off' ? '' : r || 'wss://zodiac-tennis-rooms.ignuznim.workers.dev')(" + Q + "('relay')); // test page: the room server unless ?relay=off;"),
    # drafts the owner can compare with a query (?view= ?install= ?lv= ?look= ?closet=)
    ("const HALL_VIEW = 'stone';", "const HALL_VIEW = " + Q + "('view') || 'stone';"),
    ("const INSTALL_POP = 'auto';", "const INSTALL_POP = " + Q + "('install') || 'auto';"),
    ("const LVUI = 'card';", "const LVUI = " + Q + "('lv') || 'card';"),
    ("const LVLOOK = 'track';", "const LVLOOK = " + Q + "('look') || 'track';"),
    ("const CLOSET_MO = 'sheet';", "const CLOSET_MO = " + Q + "('closet') || 'sheet';"),
]
BADGE = '<div style="position:fixed;left:6px;bottom:6px;z-index:9;font:12px sans-serif;color:#fff;background:rgba(226,87,76,0.85);padding:2px 7px;border-radius:9px;pointer-events:none">테스트 버전</div>\n'

s = (ROOT / 'index.html').read_text()
for old, new in SWAPS:
    n = s.count(old)
    if n != 1:
        sys.exit(f'mktest: "{old}" found {n} times in index.html (expected once); update tools/mktest.py')
    s = s.replace(old, new)
SAFE = '<div id="safe"></div>\n'  # the red 테스트 버전 badge goes right after it
if s.count(SAFE) != 1:
    sys.exit('mktest: <div id="safe"> not found once; update tools/mktest.py')
s = s.replace(SAFE, SAFE + BADGE)
(ROOT / 'test' / 'index.html').write_text(s)
print('test/index.html written')
