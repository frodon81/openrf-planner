@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python 3 was not found.
  echo Install Python or run:  npx serve -l 4173
  pause
  exit /b 1
)
echo OpenRF Planner -> http://localhost:4173
start /b cmd /c "timeout /t 2 >nul & start http://localhost:4173"
python -m http.server 4173
