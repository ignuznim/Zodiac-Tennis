# How a change is made

Branch: gh-pages (it is the live site: https://ignuznim.github.io/Zodiac-Tennis/, test page /test/).
Everything pushed is public and live within a minute or two.

## Every change
1. Edit index.html (and config.js, notices.json, supabase/*.sql as needed).
2. `python3 tools/mktest.py`: rebuild the test page. It stops if a test switch can no longer be found; then fix tools/mktest.py, never the test page by hand.
3. `node tools/check.js` (or `node tools/check.js title select` for some screens):
   - must end with "No script errors";
   - read every △ line (overlapping keys, keys past the edge) and fix the real ones;
   - open the screenshots in tools/out/ for every screen the change touches, at both heights.
4. UI change: also follow the "Text inside boxes" and "Buttons and space" rules in CLAUDE.md and look at the whole screen, not only the part touched.
5. Drawing change (animals, items): render all twelve animals front and back and look at each.
6. Players will notice it? Add or extend a note in notices.json (rules in CLAUDE.md). Version: only with the owner's go-ahead.
7. Commit with a plain English message of what changed and the attribution lines the session gives, then `git push origin gh-pages`.
8. Tell the owner in Korean what changed and what to look at, with a screenshot when it is visual.

## Database (Supabase)
- Project cvlsgzhprpabzchmoutn. The game holds only the publishable key; it can send feedback but not read it.
- A changed part: send the owner the whole numbered file as an attachment and name which file to run in the SQL Editor. Each file must be safe to run again (CLAUDE.md, "The database").
- Feedback (table feedback, kind error | ux | idea | …): the owner downloads it as JSON and uploads it, or connects the Supabase connector on claude.ai so a new session can read it. Fixed rows: `update public.feedback set done = true where id <= N;`.
- A bare "Script error." with no stack comes from a browser's add-ons, not the game; the game no longer reports it.

## Online play
- Host-authoritative: the host's phone runs the match; guests send input and draw what the host sends.
- RELAY in index.html: empty means PeerJS phone to phone (live game now). The test page uses the room server unless ?relay=off.
- The test page also shows a guest's round trip (NETDIAG). server/README.md has the servers and their state.
- Test with two phones (or two browser windows) side by side: one makes a room, the other joins by code.
- Smoothness: the guest plays the host's pictures behind real time by a delay learnt from the line (95th lateness of the last ~4 s + 0.05, 0.06 to 0.35 s; netArrive), never jumping (plays up to a tenth faster or slower), and carries on 0.12 s past the newest picture before it waits (the ball by the game's own fall and bounce, ballAhead; longer would show a ball going the wrong way after a hit not seen yet). tools/net/jitter.js measures frozen frames under wifi, lte and bad lines.
- Two doors: phone networks often refuse a direct link (the guest sat at 접속 중, the host saw a knock and nothing more). When RELAY_BACKUP is set, the host's room is also open on the room server (RELAY_BACKUP: the Cloudflare worker until the Oracle server runs; empty means off), and a guest whose direct link has not opened in 5 s, or whose signalling server fails, goes there. Direct links use STUN only (PEER_OPT): PeerJS's TURN servers are in Europe and America, so a link that could not be direct went round the world (wifi + 5G was unstable); now such a link fails and the room server takes it. A direct link that opens but runs slow in the room (median round trip of the last pings 220 ms or more, or 2 lost) is moved to the room server before the match (guestMove; the old line works until the new one opens, the host swaps them by the guest's id). Only friends whose line opened count anywhere (inN, allIn, seats in hostKind and ensureSlots).
- Link quality: each guest reports its round trip and unanswered asks with its ping; the host grades it (linkQ: 3 good <150 ms, 2 so-so, 1 weak >300 ms or 2 lost or quiet 1.5 s, 0 not known) and the room shows three bars after 참가 on each friend's card. 경기 시작 with a weak line asks first (drawWeakAsk: 기다리기 / 그래도 시작; it closes itself once every line is good).
- Waiting mid-match (holdStep, host only): a friend quiet for 1.5 s or dropped stops the match for everyone up to 20 s (m.hold travels in the pictures, every screen shows "○○ 연결을 기다리는 중 · n초"), then 3 2 1 and on; not back in time, the computer plays their place. The match clock runs on during the wait (and m.wait with it) so playback keeps its pace. A guest that hears nothing from the host for 1.5 s shows "방장 연결을 기다리는 중…".
- Drops: a guest whose line closes or goes quiet (6 s without a word; both sides ask every second) reconnects by itself, and the host keeps its seat for 40 s while the computer plays it (AWAY_S). After any change to online code run `bash tools/net/run.sh`: two pages play through the room server run locally, and the guest is cut off three ways.

## Test page switches (tools/mktest.py)
?relay=off | wss://… · ?view= (hall window view) · ?install=ios|ios18|android · ?lv=card|bar · ?look=track|pill · ?closet=sheet|push|fade|zoom|expand.
Any page: ?scene=<name> opens a screen directly, ?touch=1 phone controls, ?manual=1 stops the loop (checks), ?res=1 screen numbers.
