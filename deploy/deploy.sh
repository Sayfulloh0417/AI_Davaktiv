#!/usr/bin/env bash
# Avto-yangilash: GitHub'dagi main shoxini tekshiradi, o'zgarish bo'lsa oladi va
# kerakli qismlarni qayta quradi. Backend ko'tarilmasa, oldingi versiyaga qaytadi.
# Jurnal: ~/deploy.log   (timer har 2 daqiqada ishga tushiradi)

main() {
  local REPO="${REPO:-$HOME/AI_Davaktiv}"
  local LOG="${LOG:-$HOME/deploy.log}"
  local BAD="${BAD:-$HOME/.davaktiv_bad_commit}"
  export PATH="$HOME/.local/bin:/usr/local/bin:$PATH"
  export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

  exec 9>"${LOCK:-/tmp/davaktiv-deploy.lock}"
  flock -n 9 || return 0
  exec >>"$LOG" 2>&1

  cd "$REPO" || return 1
  ts() { date '+%F %T'; }
  local NOTES=""
  note() { NOTES="${NOTES}"$'\n'"$1"; }

  # Telegramga xabar: backend/.env dagi TELEGRAM_BOT_TOKEN va
  # TELEGRAM_DEPLOY_CHAT_ID (bo'lmasa TELEGRAM_ALERT_CHAT_ID, so'ng TELEGRAM_CHANNEL_ID).
  # DEPLOY_NOTIFY=0 bo'lsa yuborilmaydi. .env faqat o'qiladi, bajarilmaydi.
  envval() { grep -E "^$1=" "$REPO/backend/.env" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^["'"'"']//' -e 's/["'"'"']$//'; }
  tg_notify() {
    [ "$(envval DEPLOY_NOTIFY)" = "0" ] && return 0
    local token chat
    token=$(envval TELEGRAM_BOT_TOKEN)
    chat=$(envval TELEGRAM_DEPLOY_CHAT_ID); [ -z "$chat" ] && chat=$(envval TELEGRAM_ALERT_CHAT_ID)
    [ -z "$chat" ] && chat=$(envval TELEGRAM_CHANNEL_ID)
    [ -z "$token" ] || [ -z "$chat" ] && return 0
    curl -fs -m 15 -o /dev/null "https://api.telegram.org/bot${token}/sendMessage" \
      --data-urlencode "chat_id=${chat}" --data-urlencode "text=$1" \
      || echo "$(ts) telegramga deploy xabari yuborilmadi"
  }

  git fetch -q origin main || { echo "$(ts) fetch xato (internet yo'qmi?)"; return 0; }
  local OLD NEW
  OLD=$(git rev-parse HEAD)
  NEW=$(git rev-parse origin/main)
  if [ "$OLD" = "$NEW" ] && [ "$(git rev-parse --abbrev-ref HEAD)" = "main" ]; then return 0; fi
  if [ -f "$BAD" ] && [ "$(cat "$BAD")" = "$NEW" ]; then return 0; fi   # oldin buzilgan commit

  echo "$(ts) yangilanish: ${OLD:0:7} -> ${NEW:0:7}"
  local CHANGED
  CHANGED=$(git diff --name-only "$OLD" "$NEW")
  git checkout -q -f -B main "$NEW" || { echo "$(ts) checkout xato"; return 1; }
  has() { echo "$CHANGED" | grep -q "$1"; }

  # ── Backend ──────────────────────────────────────────────────────────────
  if has '^backend/'; then
    local VBIN="" c
    for c in backend/venv backend/.venv venv .venv; do
      if [ -x "$REPO/$c/bin/uvicorn" ]; then VBIN="$REPO/$c/bin"; break; fi
    done
    if has '^backend/requirements-server.txt' && [ -n "$VBIN" ]; then
      echo "$(ts) kutubxonalar yangilanmoqda"
      if command -v uv >/dev/null 2>&1; then
        uv pip install -q --python "$VBIN/python" -r backend/requirements-server.txt
      else
        "$VBIN/pip" install -q -r backend/requirements-server.txt
      fi
    fi
    echo "$(ts) backend qayta ishga tushirilmoqda"
    systemctl --user restart davaktiv-backend
    local ok=0 i
    for i in $(seq 1 "${HEALTH_TRIES:-50}"); do
      sleep "${HEALTH_SLEEP:-3}"
      if curl -fs -m 3 http://127.0.0.1:8000/health >/dev/null; then ok=1; break; fi
    done
    if [ "$ok" = 0 ]; then
      echo "$(ts) BACKEND KO'TARILMADI. Oldingi versiyaga qaytilmoqda: ${OLD:0:7}"
      echo "$NEW" > "$BAD"
      git checkout -q -f -B main "$OLD"
      systemctl --user restart davaktiv-backend
      tg_notify "⚠️ Server yangilanishi XATO: ${NEW:0:7} ($(git log -1 --format=%s "$NEW" 2>/dev/null))"$'\n'"Backend ishga tushmadi, eski versiyaga (${OLD:0:7}) qaytildi. Jurnal: ~/deploy.log"
      return 1
    fi
    echo "$(ts) backend ishlayapti"
    note "✅ Backend qayta ishga tushdi"
  fi

  # ── Eski frontend (3000) ─────────────────────────────────────────────────
  if has '^frontend/'; then
    echo "$(ts) frontend qurilmoqda"
    if (cd frontend && npm install --legacy-peer-deps --no-audit --no-fund -s \
        && BUILD_PATH=build-new NODE_OPTIONS=--max-old-space-size=2048 npm run build >/dev/null); then
      if [ -d frontend/build-new ]; then rm -rf frontend/build && mv frontend/build-new frontend/build; fi
      echo "$(ts) frontend tayyor"
    else
      echo "$(ts) frontend build xato (eski build saqlandi)"
    fi
  fi

  # ── Yangi frontend (3001) ────────────────────────────────────────────────
  if has '^frontend-new/' || has '^deploy/'; then
    echo "$(ts) frontend-new qurilmoqda"
    if (cd frontend-new && npm install --no-audit --no-fund -s \
        && NODE_OPTIONS=--max-old-space-size=2048 npx vite build --outDir dist-new --emptyOutDir >/dev/null); then
      rm -rf frontend-new/dist && mv frontend-new/dist-new frontend-new/dist
      rm -rf frontend/build && cp -r frontend-new/dist frontend/build
      echo "$(ts) frontend-new tayyor"
      note "✅ Panel (frontend) yangilandi"
    else
      echo "$(ts) frontend-new build xato (eski dist saqlandi)"
      note "⚠️ Panel yig'ilmadi, eski versiyasi ishlayapti"
    fi
  fi

  has '^deploy/' && echo "$(ts) deploy/ o'zgardi: kerak bo'lsa 'bash deploy/setup-server.sh' ni qayta ishga tushiring"
  echo "$(ts) tayyor: ${NEW:0:7}"
  tg_notify "🔄 Server yangilandi: ${OLD:0:7} → ${NEW:0:7}"$'\n'"$(git log --format='• %s' "$OLD..$NEW" 2>/dev/null | head -5)${NOTES}"$'\n'"🕐 $(date '+%d.%m.%Y %H:%M')"
  return 0
}
main "$@"
exit $?
