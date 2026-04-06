#!/bin/bash
cd ~/schoolguard/backend
source ~/schoolguard/venv/bin/activate

echo "🚀 SchoolGuard ishga tushmoqda..."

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
echo "   Backend: tail -f ~/schoolguard/backend/backend.log"
echo "   Bot:     tail -f ~/schoolguard/backend/bot.log"
echo ""
echo "🛑 To'xtatish: ~/schoolguard/backend/stop.sh"
