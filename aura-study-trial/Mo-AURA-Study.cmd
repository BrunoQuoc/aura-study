@echo off
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo May chua co Node.js. Vui long cai Node.js 22+ roi mo lai.
  pause
  exit /b 1
)
start "" powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:3066/'"
node server.mjs
pause
