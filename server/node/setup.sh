#!/bin/bash
# 십이지 테니스 room server: one-time setup on a fresh Oracle Cloud Ubuntu machine (paste as its cloud-init script).
# Installs Node.js and Caddy, runs server.js as a service, gets an https certificate for <ip>.sslip.io,
# and checks every 5 minutes for a newer server.js on the game's site, so later updates need no login.
set -e
export DEBIAN_FRONTEND=noninteractive
SRC=https://ignuznim.github.io/Zodiac-Tennis/server/node/server.js
apt-get update -y
apt-get install -y curl gnupg debian-keyring debian-archive-keyring apt-transport-https iptables-persistent
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
apt-get update -y && apt-get install -y caddy
mkdir -p /opt/zt && cd /opt/zt
curl -fsSL "$SRC" -o server.js
[ -f package.json ] || npm init -y >/dev/null
npm install --omit=dev ws@8 >/dev/null
id zt >/dev/null 2>&1 || useradd -r -s /usr/sbin/nologin zt
chown -R zt:zt /opt/zt
cat >/etc/systemd/system/zt.service <<UNIT
[Unit]
Description=zodiac tennis room server
After=network.target
[Service]
User=zt
WorkingDirectory=/opt/zt
ExecStart=/usr/bin/node /opt/zt/server.js
Restart=always
RestartSec=2
[Install]
WantedBy=multi-user.target
UNIT
cat >/usr/local/bin/zt-update <<'UPD'
#!/bin/bash
# a newer server.js on the game's site replaces this one
curl -fsSL "https://ignuznim.github.io/Zodiac-Tennis/server/node/server.js?t=$(date +%s)" -o /tmp/zt-new.js || exit 0
node --check /tmp/zt-new.js || exit 0
cmp -s /tmp/zt-new.js /opt/zt/server.js && exit 0
install -o zt -g zt /tmp/zt-new.js /opt/zt/server.js && systemctl restart zt
UPD
chmod +x /usr/local/bin/zt-update
cat >/etc/systemd/system/zt-update.service <<UNIT
[Service]
Type=oneshot
ExecStart=/usr/local/bin/zt-update
UNIT
cat >/etc/systemd/system/zt-update.timer <<UNIT
[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
UNIT
IP=$(curl -fsS https://api.ipify.org)
HOST="${IP//./-}.sslip.io"
echo "$HOST" > /opt/zt/host.txt
cat >/etc/caddy/Caddyfile <<CADDY
$HOST {
	reverse_proxy 127.0.0.1:8080
}
CADDY
iptables -I INPUT -p tcp --dport 80 -j ACCEPT
iptables -I INPUT -p tcp --dport 443 -j ACCEPT
netfilter-persistent save
systemctl daemon-reload
systemctl enable --now zt zt-update.timer
systemctl restart caddy
