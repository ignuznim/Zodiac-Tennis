#!/bin/bash
# Online drop tests: two browser pages play a match through the room server run here, then one is cut off.
#   bash tools/net/run.sh        (from the repo root; needs node, python3 and Playwright)
# drop.js clean  : the guest's line closes   -> it reconnects at once to the same seat
# drop.js silent : the line goes quiet        -> noticed after 6 s, same seat again
# fallback.js    : the phone-to-phone link never opens (phone networks) -> the friend comes in through the room server, the dead knock takes no seat
# slow.js        : the direct link opens but is slow (wifi + 5G) -> in the room the friend moves to the room server, the match runs there
# race.js        : the new line arrives before the old one is known dead -> it takes the old one's place, room and match
# gone.js        : the host disappears        -> the guest says so after 40 s
# hold.js       : link quality in the room, the ask before a start with a weak line, the match waiting for a quiet friend (3 2 1), and the computer taking over after 20 s
# ball.js none|lte|bad : the ball on the guest's screen against the real one -> holdPct (ball stopped in flight) and pops (jumps) stay near 0 on lte
# jitter.js wifi|lte|bad : pictures arrive unevenly as on a phone network -> stuckPct is the share of frames frozen (keep it low)
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd); W=$(mktemp -d)
( cd "$W" && npm init -y >/dev/null && npm i ws@8 >/dev/null 2>&1 )
mkdir -p "$W/www" "$ROOT/tools/out"
for f in assets icons vendor config.js notices.json manifest.webmanifest; do ln -s "$ROOT/$f" "$W/www/$f"; done
python3 "$ROOT/tools/net/mk.py" "$W/www/index.html"
NODE_PATH="$W/node_modules" PORT=8080 node "$ROOT/server/node/server.js" > "$W/server.log" 2>&1 & S=$!
( cd "$W/www" && exec python3 -m http.server 8799 > "$W/http.log" 2>&1 ) & P=$!
trap 'kill $S $P 2>/dev/null' EXIT; sleep 1.5
cd "$ROOT"
echo "== clean drop"; node tools/net/drop.js clean | tail -2
echo "== silent drop"; node tools/net/drop.js silent | tail -2
echo "== direct link refused"; python3 tools/net/fallback.py "$W/www/fallback.html" && node tools/net/fallback.js
echo "== direct link slow"; python3 tools/net/fallback.py "$W/www/slow.html" slow && node tools/net/slow.js
echo "== new line before the old one dies"; node tools/net/race.js
echo "== host gone"; node tools/net/gone.js
echo "== waiting for a friend"; node tools/net/hold.js
echo "== the ball"; for p in lte bad; do node tools/net/ball.js $p | tail -1; done
echo "== uneven arrival"; for p in wifi lte bad; do node tools/net/jitter.js $p; done
