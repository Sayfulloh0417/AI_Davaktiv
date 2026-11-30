#!/bin/bash
unset GEMINI_API_KEY
cd "$(dirname "$(readlink -f "$0")")"
source /home/uzb/Documents/Xavfsiz/AI_Davaktiv/venv/bin/activate

echo "🚀 Development rejimida ishga tushmoqda..."
echo "⚠️  To'xtatish: Ctrl+C"
echo ""

uvicorn main:app --host 0.0.0.0 --port 8000 --reload
