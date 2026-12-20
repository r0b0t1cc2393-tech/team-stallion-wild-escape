@echo off
setlocal EnableExtensions
title Wild Escape - Team Stallion
cd /d "%~dp0"

echo ============================================================
echo   WILD ESCAPE - Nepal Conservation Intelligence
echo   Team Stallion - Himalayan White House Pre-Hackathon
echo ============================================================
echo.

REM ---------- Check Node.js ----------
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Please install Node.js LTS from: https://nodejs.org
  echo Then double-click this file again.
  echo.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node --version') do set NODE_VER=%%v
echo [OK] Node.js %NODE_VER% found.

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js LTS from https://nodejs.org
  echo.
  pause
  exit /b 1
)
echo [OK] npm found.
echo.

REM ---------- Install dependencies if missing ----------
if not exist "node_modules" (
  echo [1/4] Installing root dependencies...
  if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
  if errorlevel 1 goto :install_fail
) else (
  echo [1/4] Root dependencies already installed.
)

if not exist "server\node_modules" (
  echo [2/4] Installing server dependencies...
  pushd server
  if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
  if errorlevel 1 (popd & goto :install_fail)
  popd
) else (
  echo [2/4] Server dependencies already installed.
)

if not exist "client\node_modules" (
  echo [3/4] Installing client dependencies...
  pushd client
  if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
  if errorlevel 1 (popd & goto :install_fail)
  popd
) else (
  echo [3/4] Client dependencies already installed.
)

REM ---------- Build client if needed ----------
if not exist "client\dist\index.html" (
  echo [4/4] Building the web app...
  call npm run build
  if errorlevel 1 (
    echo.
    echo [ERROR] Build failed. Check the messages above, fix, and run again.
    echo.
    pause
    exit /b 1
  )
) else (
  echo [4/4] Web app already built ^(client\dist found^).
)

REM ---------- Create server\.env if missing (never overwrite) ----------
if not exist "server\.env" (
  if exist "server\.env.example" (
    copy /y "server\.env.example" "server\.env" >nul
    echo [OK] Created server\.env from example ^(no keys needed to run^).
  )
)

REM ---------- Check port 5000 ----------
netstat -ano | findstr /r /c:":5000 .*LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo.
  echo [WARNING] Port 5000 is already in use.
  echo Wild Escape may already be running - opening http://localhost:5000
  echo If that is not Wild Escape, close the other app and run this file again.
  echo.
  start "" http://localhost:5000
  pause
  exit /b 0
)

echo.
echo ============================================================
echo   Starting Wild Escape server on http://localhost:5000
echo   Browser will open automatically in a few seconds.
echo   Keep this window open while using the web app.
echo   Press Ctrl+C to stop the server.
echo.
echo   Optional: run SETUP_KEYS.bat to add AI API keys / MongoDB.
echo   Without keys it still works: offline assistant + data fallback.
echo ============================================================
echo.

REM Open browser after a short delay, in background
start "" /b cmd /c "timeout /t 7 /nobreak >nul & start http://localhost:5000"

set NODE_ENV=production
set PORT=5000
node server\src\index.js

echo.
echo Server stopped. If there was an error above, screenshot it and share.
pause
exit /b 0

:install_fail
echo.
echo [ERROR] Dependency installation failed.
echo Check your internet connection and run this file again.
echo.
pause
exit /b 1
