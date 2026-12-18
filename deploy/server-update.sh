#!/usr/bin/env bash
# server-update.sh — GitHub Actions (self-hosted runner, serverning o'zida) main'ga har
# push'da shu skriptni ishga tushiradi (.github/workflows/deploy.yml).
#
# Nima qiladi:
#   1. /home/davaktiv/AI_Davaktiv ni origin/main ga yangilaydi
#   2. backend o'zgargan bo'lsa: kutubxonalar, qayta ishga tushirish, /health tekshiruvi.
#      Backend ko'tarilmasa, oldingi versiyaga qaytadi.
#   3. frontend/ o'zgargan bo'lsa: build (xato bo'lsa eski build qoladi)
#   4. Natijani Telegramga yuboradi. Xato bo'lsa job qizil (failed) bo'ladi.
#
# backend/.env dan o'qiladi: TELEGRAM_BOT_TOKEN, TELEGRAM_DEPLOY_CHAT_ID (bo'lmasa
# TELEGRAM_ALERT_CHAT_ID, so'ng TELEGRAM_CHANNEL_ID). DEPLOY_NOTIFY=0 = xabar yuborilmaydi.
set -uo pipefail

REPO="${REPO:-/home/davaktiv/AI_Davaktiv}"
LOG="${LOG:-$HOME/autoupdate.log}"
HEALTH_TRIES="${HEALTH_TRIES:-60}"
HEALTH_SLEEP="${HEALTH_SLEEP:-3}"
SYSTEMCTL="${SYSTEMCTL:-sudo -n systemctl}"

ts() { date '+%F %T'; }
say() { echo "$(ts) $*" | tee -a "$LOG"; }
NOTES=""
note() { NOTES="${NOTES}"$'\n'"$1"; }

envval() {
  grep -E "^$1=" "$REPO/backend/.env" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' \
    | sed -e 's/^["'"'"']//' -e 's/["'"'"']$//'
}
tg_notify() {
  [ "$(envval DEPLOY_NOTIFY)" = "0" ] && return 0
  local token chat
  token=$(envval TELEGRAM_BOT_TOKEN)
  chat=$(envval TELEGRAM_DEPLOY_CHAT_ID)
  [ -z "$chat" ] && chat=$(envval TELEGRAM_ALERT_CHAT_ID)
  [ -z "$chat" ] && chat=$(envval TELEGRAM_CHANNEL_ID)
  if [ -z "$token" ] || [ -z "$chat" ]; then say "Telegram sozlanmagan, xabar yuborilmadi"; return 0; fi
  curl -fs -m 15 -o /dev/null "https://api.telegram.org/bot${token}/sendMessage" \
    --data-urlencode "chat_id=${chat}" --data-urlencode "text=$1" \
    || say "Telegramga xabar yuborilmadi"
}

health() {
  local i
  for i in $(seq 1 "$HEALTH_TRIES"); do
    sleep "$HEALTH_SLEEP"
    curl -fs -m 3 http://127.0.0.1:8000/health >/dev/null && return 0
  done
  return 1
}

cd "$REPO" || { echo "Repo topilmadi: $REPO"; exit 1; }
git fetch -q origin main || { say "git fetch xato"; exit 1; }
OLD=$(git rev-parse HEAD)
NEW=$(git rev-parse origin/main)
if [ "$OLD" = "$NEW" ]; then say "o'zgarish yo'q (${NEW:0:7})"; exit 0; fi

say "yangilanish: ${OLD:0:7} -> ${NEW:0:7}"
CH=$(git diff --name-only "$OLD" "$NEW")
has() { echo "$CH" | grep -q "$1"; }
git reset -q --hard "$NEW" || { say "git reset xato"; exit 1; }
SUBJECTS=$(git log --format='• %s' "$OLD..$NEW" | head -6)
FAILED=0

# ── Backend ──────────────────────────────────────────────────────────────────
if has '^backend/'; then
  if has '^backend/requirements-server.txt'; then
    say "kutubxonalar o'rnatilmoqda"
    if [ -x "$HOME/.local/bin/uv" ]; then
      "$HOME/.local/bin/uv" pip install -q --python backend/venv/bin/python -r backend/requirements-server.txt
    else
      backend/venv/bin/pip install -q -r backend/requirements-server.txt
    fi || { say "kutubxonalarni o'rnatishda xato"; note "⚠️ Ba'zi kutubxonalar o'rnatilmadi"; }
  fi
  say "backend qayta ishga tushirilmoqda"
  if ! $SYSTEMCTL restart davaktiv-backend; then
    say "systemctl restart ishlamadi (sudo ruxsati?)"
    note "⚠️ Backend qayta ishga tushirilmadi: sudo ruxsati yo'q"
    FAILED=1
  elif health; then
    say "backend ishlayapti"
    note "✅ Backend yangilandi va ishlayapti"
  else
    say "BACKEND KO'TARILMADI, oldingi versiyaga qaytilmoqda: ${OLD:0:7}"
    git reset -q --hard "$OLD"
    $SYSTEMCTL restart davaktiv-backend
    if health; then back="eski versiya ishlayapti"; else back="eski versiya ham ko'tarilmadi!"; fi
    tg_notify "⚠️ Server yangilanishi XATO: ${OLD:0:7} → ${NEW:0:7}"$'\n'"${SUBJECTS}"$'\n'"Backend ishga tushmadi, ${OLD:0:7} ga qaytildi: ${back}."$'\n'"Jurnal: journalctl -u davaktiv-backend -n 100"
    exit 1
  fi
fi

# ── Frontend (FaceGuard paneli, 3000-port) ───────────────────────────────────
if has '^frontend/'; then
  say "frontend qurilmoqda"
  if (cd frontend && npm install --legacy-peer-deps --no-audit --no-fund --silent \
      && CI=false BUILD_PATH=build-new NODE_OPTIONS=--max-old-space-size=2048 npm run build --silent >/dev/null); then
    rm -rf frontend/build && mv frontend/build-new frontend/build
    $SYSTEMCTL restart davaktiv-frontend || say "frontend restart ishlamadi"
    say "frontend tayyor"
    note "✅ Panel yangilandi (brauzerda sahifani yangilang)"
  else
    rm -rf frontend/build-new
    say "frontend build xato, eski build qoldi"
    note "⚠️ Panel yig'ilmadi, eski versiyasi ishlayapti"
    FAILED=1
  fi
fi

if [ "$FAILED" = 0 ]; then icon="🔄 Server yangilandi"; else icon="⚠️ Server qisman yangilandi"; fi
tg_notify "${icon}: ${OLD:0:7} → ${NEW:0:7}"$'\n'"${SUBJECTS}${NOTES}"$'\n'"🕐 $(date '+%d.%m.%Y %H:%M')"
say "tayyor: ${NEW:0:7}"
exit "$FAILED"
