
@echo off
cd /d F:\patient-admission-app

echo Starting CareFlow Backend...
start "CareFlow Backend" cmd /k "cd /d F:\patient-admission-app\backend && python app.py"

timeout /t 5 /nobreak

echo Starting CareFlow Frontend...
start "CareFlow Frontend" cmd /k "cd /d F:\patient-admission-app\frontend && npm run dev -- --host 127.0.0.1"

pause
