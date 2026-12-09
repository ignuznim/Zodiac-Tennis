# 온라인 방 서버 (Cloudflare Workers 무료)

방 코드 하나마다 Durable Object 하나가 생겨 방장과 손님 사이의 메시지를 전달합니다.
지금은 중계만 하고, 경기 계산은 예전처럼 방장 기기가 합니다.

## 올리기
`server/`가 gh-pages에 푸시되면 GitHub Actions(`.github/workflows/server.yml`)가 자동으로 올립니다.
저장소 Secrets에 `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`가 있어야 합니다.

## 게임에서 켜기
`index.html`의 `const RELAY = ''`에 서버 주소(`wss://zodiac-tennis-rooms.<이름>.workers.dev`)를 넣으면
모든 방이 서버를 거칩니다. 테스트 페이지에서는 주소 뒤에 `?relay=wss://...`를 붙여 먼저 써 볼 수 있습니다.

## 서울 서버 (Oracle Cloud 상시 무료)
`node/server.js`는 같은 프로토콜의 Node.js 서버입니다. 한국 통신사가 Cloudflare 무료 연결을 해외(LAX, SIN)로 보내서
지연이 커지는 문제 때문에, 서울 지역 Oracle Cloud 무료 서버에서 돌립니다.
`node/setup.sh`를 새 Ubuntu 서버의 cloud-init 스크립트로 붙여 넣으면 Node.js, Caddy(https 인증서),
서비스 등록까지 자동으로 하고, 5분마다 게임 사이트의 `server/node/server.js`가 바뀌었는지 확인해 스스로 갱신합니다.
주소는 `wss://<공인 IP의 점을 -로 바꾼 것>.sslip.io` 입니다.
