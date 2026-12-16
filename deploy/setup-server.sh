#!/usr/bin/env bash
# Serverda BIR MARTA ishga tushiriladi:  cd ~/AI_Davaktiv && bash deploy/setup-server.sh
# Natija: backend, frontend (3000), yangi frontend (3001) va tunnel xizmat sifatida turadi
# (kompyuter yonganda o'zi ko'tariladi) + har 2 daqiqada GitHub'dan avto-yangilash.
set -euo pipefail
REPO="$HOME/AI_Davaktiv"
cd "$REPO"

UVI=""
for c in backend/venv backend/.venv venv .venv; do
  if [ -x "$REPO/$c/bin/uvicorn" ]; then UVI="$REPO/$c/bin/uvicorn"; break; fi
done
[ -n "$UVI" ] || { echo "XATO: uvicorn topilmadi (venv yo'q)"; exit 1; }
SERVE="$(command -v serve || true)"
[ -n "$SERVE" ] || { echo "XATO: serve yo'q. Avval: sudo npm install -g serve"; exit 1; }
[ -f backend/.env ] || { echo "XATO: backend/.env yo'q"; exit 1; }
chmod +x deploy/deploy.sh

echo "1/4 Qo'lda ishlayotgan jarayonlar to'xtatilmoqda..."
pkill -f "uvicorn main:app" 2>/dev/null || true
pkill -f "serve -s" 2>/dev/null || true
pkill -f "cloudflared tunnel" 2>/dev/null || true
sleep 3

if [ -d frontend-new ] && [ ! -d frontend-new/dist ]; then
  echo "Yangi frontend birinchi marta quriladi (bir necha daqiqa)..."
  (cd frontend-new && npm install --no-audit --no-fund -s \
    && NODE_OPTIONS=--max-old-space-size=2048 npx vite build >/dev/null) \
    || echo "OGOHLANTIRISH: yangi frontend qurilmadi (node >= 20.19 kerak: node --version). Qolgan qism davom etadi."
fi

echo "2/4 Foydalanuvchi xizmatlari yozilmoqda..."
sudo loginctl enable-linger "$USER"
U="$HOME/.config/systemd/user"
mkdir -p "$U"

cat > "$U/davaktiv-backend.service" <<UNIT
[Unit]
Description=DavAktiv backend (FastAPI)
After=network-online.target

[Service]
WorkingDirectory=%h/AI_Davaktiv/backend
Environment="OPENCV_FFMPEG_CAPTURE_OPTIONS=rtsp_transport;tcp"
ExecStart=$UVI main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
UNIT

cat > "$U/davaktiv-frontend.service" <<UNIT
[Unit]
Description=DavAktiv frontend (3000)

[Service]
ExecStart=$SERVE -s %h/AI_Davaktiv/frontend/build -l 3000
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
UNIT

cat > "$U/davaktiv-frontend-new.service" <<UNIT
[Unit]
Description=DavAktiv yangi frontend (3001)

[Service]
ExecStart=$SERVE -s %h/AI_Davaktiv/frontend-new/dist -l 3001
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
UNIT

cat > "$U/davaktiv-deploy.service" <<UNIT
[Unit]
Description=DavAktiv avto-yangilash (GitHub main)

[Service]
Type=oneshot
ExecStart=%h/AI_Davaktiv/deploy/deploy.sh
UNIT

cat > "$U/davaktiv-deploy.timer" <<UNIT
[Unit]
Description=DavAktiv avto-yangilash (har 2 daqiqada)

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min

[Install]
WantedBy=timers.target
UNIT

if [ -x "$HOME/cloudflared" ]; then
cat > "$U/davaktiv-tunnel.service" <<UNIT
[Unit]
Description=DavAktiv tunnel (Cloudflare, Caddy 8080)
After=network-online.target

[Service]
ExecStart=%h/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8080
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
UNIT
fi

echo "3/4 Xizmatlar yoqilmoqda..."
systemctl --user daemon-reload
systemctl --user enable --now davaktiv-backend davaktiv-frontend davaktiv-frontend-new davaktiv-deploy.timer
[ -f "$U/davaktiv-tunnel.service" ] && systemctl --user enable --now davaktiv-tunnel

echo "4/4 Tekshiruv (backend ko'tarilishi 1-2 daqiqa olishi mumkin)..."
for i in $(seq 1 40); do
  sleep 3
  if curl -fs -m 3 http://127.0.0.1:8000/health >/dev/null; then echo "backend: ISHLAYAPTI"; break; fi
done
systemctl --user is-active davaktiv-backend davaktiv-frontend davaktiv-frontend-new davaktiv-deploy.timer || true
if [ -f "$U/davaktiv-tunnel.service" ]; then
  sleep 8
  echo "Tunnel havolasi:"
  journalctl --user -u davaktiv-tunnel --no-pager 2>/dev/null | grep -o "https://[a-z0-9-]*\.trycloudflare\.com" | tail -1
fi
echo
echo "Tayyor. Endi main ga push qilingan har bir o'zgarish 2 daqiqa ichida serverga tushadi."
echo "Jurnal: tail -f ~/deploy.log"
