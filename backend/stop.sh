#!/bin/bash
echo "🛑 SchoolGuard to'xtatilmoqda..."

pkill -9 -f "uvicorn main:app"
pkill -9 -f "run_telegram_bot"
lsof -ti:8000 | xargs kill -9 2>/dev/null

echo "✅ Hammasi to'xtatildi!"
