@echo off
setlocal EnableExtensions
title Wild Escape - Setup API Keys
cd /d "%~dp0"

echo ============================================================
echo   WILD ESCAPE - Optional API key / MongoDB setup
echo   Keys are typed hidden and saved only in server\.env
echo   Never share server\.env or paste keys in chat/GitHub.
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Install LTS from https://nodejs.org
  echo.
  pause
  exit /b 1
)

if not exist "server\node_modules" (
  echo Installing server dependencies first...
  pushd server
  if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
  if errorlevel 1 (
    popd
    echo [ERROR] Install failed. Check internet and try again.
    pause
    exit /b 1
  )
  popd
)

node server\setup-keys.js
if errorlevel 1 (
  echo.
  echo [ERROR] Setup did not finish. Run this file again.
  pause
  exit /b 1
)

echo.
echo Done. Now double-click RUN_WILD_ESCAPE.bat to start the web app.
echo.
pause
exit /b 0
