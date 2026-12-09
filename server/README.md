# 온라인 방 서버 (Cloudflare Workers 무료)

방 코드 하나마다 Durable Object 하나가 생겨 방장과 손님 사이의 메시지를 전달합니다.
지금은 중계만 하고, 경기 계산은 예전처럼 방장 기기가 합니다.

## 올리기
`server/`가 gh-pages에 푸시되면 GitHub Actions(`.github/workflows/server.yml`)가 자동으로 올립니다.
저장소 Secrets에 `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`가 있어야 합니다.

## 게임에서 켜기
`index.html`의 `const RELAY = ''`에 서버 주소(`wss://zodiac-tennis-rooms.<이름>.workers.dev`)를 넣으면
모든 방이 서버를 거칩니다. 테스트 페이지에서는 주소 뒤에 `?relay=wss://...`를 붙여 먼저 써 볼 수 있습니다.
