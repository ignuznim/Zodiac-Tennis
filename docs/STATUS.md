# Where things stand

Update this file whenever work starts, stops or is promised. Newest first within each part.

## In progress
- **Layout draft (2026-12-31, the owner's request):** a test version of the whole UI on the Better Layout principles, on the branch `claude/better-layout` only; the live game is untouched. `python3 tools/mklayout.py` builds `layout/index.html` from the live index.html plus `tools/layout/ui.js` (only drawing code); `node tools/layout/check.js` opens every screen, filled in too, at five sizes. Theme, rules, accounts and online code are the live game's. Not yet tried: a real phone, login and online play. The owner has not chosen yet; whether it goes to `/layout/` on the live site is theirs to say (login there also needs that address in Supabase's redirect list).
- **Second door on (2026-12-26, the owner's choice):** two phones on 5G could not link (guest stuck at 접속 중). The live game now goes through the Cloudflare worker when the direct link has not opened in 5 s (RELAY_BACKUP in index.html). 2026-12-28: 5G + 5G worked; wifi + 5G was unstable, so direct links no longer use PeerJS's far TURN servers and a slow direct link moves to the room server in the room (waiting for the owner's retest). Keep the Cloudflare account until Oracle runs; then set RELAY_BACKUP to the Oracle address, test, and only then delete Cloudflare.
- **Online link check and waiting (2026-12-26):** shipped. Bars on each friend's card in the room, a question before 경기 시작 with a weak line, the match waits up to 20 s for a quiet or dropped friend (3 2 1 to go on), then the computer takes over. Tested between two browsers on this machine; not yet on real phones: ask the owner to try it with a friend.
- **Online drops (2026-12-25):** automatic reconnect to the same seat shipped, no server needed. Still possible next, if friends still cannot connect at all (not drops): a free TURN service for phone networks that block direct links; Supabase Realtime as a stand-in relay when the direct link fails.
- **Oracle Cloud room server (Japan Central, Osaka, Always Free).** Instances could not be made: "Out of capacity" for both VM.Standard.E2.1.Micro and VM.Standard.A1.Flex (1 OCPU, 6 GB). The settings are saved as the stack `zodiac-tennis` (Resource Manager → Stacks); the owner retries Apply from time to time.
  When Apply succeeds:
  1. Attach an Ephemeral public IP to the instance (the subnet made in the wizard could not give one at creation).
  2. Add ingress rules to the VCN's default security list: 0.0.0.0/0, TCP 80 and 443.
  3. Check `https://<ip-with-dashes>.sslip.io/health` returns ok (setup waits for the internet, then installs itself).
  4. Point the test page's RELAY default at `wss://<ip-with-dashes>.sslip.io` (tools/mktest.py), measure the delay with two phones.
  5. If good, set RELAY_BACKUP in the live game to the Oracle address (phone to phone first, the server when that fails).
  6. Then remind the owner to remove Cloudflare: delete the API token `zodiac-tennis-server`, delete the GitHub Secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, delete the Cloudflare account; and remove server/worker.js, server/wrangler.toml and .github/workflows/server.yml from the repo.
- The owner chose: free only, never pay or upgrade; Cloudflare goes as soon as Oracle works. On 2026-12-26 they chose to use Cloudflare as the fallback until then.

## On hold (the owner said wait)
- **UI renewal** (arcade and indie feel with Korean identity). Five themes were mocked up; recommended ① 단청 아레나. No source changes until the owner picks a theme. Brief: keep logic, balance, Supabase and features; tokens, less top decoration, keep the match layout, clear win/lose, redrawn characters.

## Ideas offered, not asked for yet
- A service worker so the game opens offline once installed.
- A pity count for 뽑기 (an item guaranteed after N draws); 농악복 (u43) is just rare, not broken.
- Task #16: a page indicator and difficulty slider proposal (the slider part shipped as the level slider).
