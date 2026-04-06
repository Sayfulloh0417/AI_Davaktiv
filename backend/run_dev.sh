#!/bin/bash
cd ~/schoolguard/backend
source ~/schoolguard/venv/bin/activate

echo "🚀 Development rejimida ishga tushmoqda..."
echo "⚠️  To'xtatish: Ctrl+C"
echo ""

# Backend va Bot parallel ishga tushadi
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

python3 run_telegram_bot.py &
BOT_PID=$!

# Ctrl+C bosilganda ikkalasini ham to'xtatish
trap "kill $BACKEND_PID $BOT_PID 2>/dev/null; echo '✅ To\'xtatildi!'; exit" INT

wait
