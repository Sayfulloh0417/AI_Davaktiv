#!/bin/bash
unset GEMINI_API_KEY
cd "$(dirname "$(readlink -f "$0")")"
source "${VENV_DIR:-$HOME/davaktiv/venv}/bin/activate"

echo "🚀 DavAktiv ishga tushmoqda..."

# Backend
nohup uvicorn main:app --host 0.0.0.0 --port 8000 --reload > backend.log 2>&1 &
BACKEND_PID=$!
echo "✅ Backend ishga tushdi (PID: $BACKEND_PID)"

sleep 3

# Bot
nohup python3 run_telegram_bot.py > bot.log 2>&1 &
BOT_PID=$!
echo "✅ Telegram Bot ishga tushdi (PID: $BOT_PID)"

echo ""
echo "📊 Loglarni ko'rish:"
echo "   Backend: tail -f ./backend.log"
echo "   Bot:     tail -f ./bot.log"
echo ""
echo "🛑 To'xtatish: ./stop.sh"
