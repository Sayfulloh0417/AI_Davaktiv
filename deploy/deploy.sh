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
      return 1
    fi
    echo "$(ts) backend ishlayapti"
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
    else
      echo "$(ts) frontend-new build xato (eski dist saqlandi)"
    fi
  fi

  has '^deploy/' && echo "$(ts) deploy/ o'zgardi: kerak bo'lsa 'bash deploy/setup-server.sh' ni qayta ishga tushiring"
  echo "$(ts) tayyor: ${NEW:0:7}"
  return 0
}
main "$@"
exit $?
