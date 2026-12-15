@echo off
title TrueMed Launcher

cd /d "%~dp0"

echo Starting TrueMed...
start "TrueMed Server" cmd /k "cd /d "%~dp0" && node server.run.mjs"

timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

echo.
echo TrueMed is starting at http://localhost:3000
echo Keep the server window open while using the project.
pause
