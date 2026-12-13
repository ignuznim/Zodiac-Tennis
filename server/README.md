# 온라인 방 서버

방장과 손님 사이의 메시지를 전달하는 중계 서버입니다. 경기 계산은 예전처럼 방장 기기가 합니다.
게임은 `index.html`의 `const RELAY`가 비어 있으면 예전처럼 휴대폰끼리 직접(PeerJS) 연결하고,
주소가 있으면 모든 방이 그 서버를 거칩니다. 테스트 페이지는 `?relay=off`(직접 연결), `?relay=wss://...`(다른 서버)로 바꿔 볼 수 있습니다.

## Oracle Cloud 상시 무료 서버 (준비 중, 앞으로 쓸 서버)
- `node/server.js`: Node.js 서버(`ws` 패키지).
- `node/setup.sh`: 새 Ubuntu 서버의 설치 스크립트. Node.js, Caddy(https 인증서), 서비스 등록을 하고,
  5분마다 게임 사이트의 `server/node/server.js`가 바뀌었는지 확인해 스스로 갱신합니다.
- 주소: `wss://<공인 IP의 점을 -로 바꾼 것>.sslip.io`, 확인: `https://<같은 주소>/health`가 `ok`.
- 지역은 오사카(Japan Central)입니다. 서울은 가입 때 고를 수 없었습니다.
- 만들 때 Initialization script에 넣은 것(공인 IP를 나중에 붙여도 인터넷이 될 때까지 기다림):
  ```bash
  #!/bin/bash
  until curl -fsSL https://ignuznim.github.io/Zodiac-Tennis/server/node/setup.sh -o /root/zt-setup.sh; do sleep 20; done
  bash /root/zt-setup.sh
  ```
- 서버를 만든 뒤 할 일: 공인 IP(Ephemeral, 무료) 붙이기, VCN 보안 목록에 TCP 80·443 허용 추가.

## Cloudflare Workers 서버 (임시, 오라클이 되면 삭제)
- `worker.js`, `wrangler.toml`, `../.github/workflows/server.yml`: `server/`가 gh-pages에 푸시되면 자동으로 올라갑니다.
- 한국 통신사가 Cloudflare 무료 연결을 해외(LAX, SIN)로 보내서 1초 넘게 지연돼, 오라클로 옮기기로 했습니다.
- 오라클이 동작하면 이 세 파일과 저장소 Secrets(`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`)를 지웁니다.
