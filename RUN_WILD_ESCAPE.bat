@echo off
setlocal EnableExtensions
title Wild Escape - Team Stallion
color 0B
cd /d "%~dp0"
set "LOG=%~dp0wild-escape-run.log"
echo ============================================================
echo   WILD ESCAPE - Nepal Conservation Intelligence
echo   Team Stallion - Himalayan White House Pre-Hackathon
echo ============================================================
echo.
echo Starting... please wait. This window will stay open.
echo Want the LATEST code from GitHub? Use UPDATE_AND_RUN.bat
echo - it downloads, keeps your server\.env keys, and runs.
echo Log file: %LOG%
echo.
>>"%LOG%" echo [%date% %time%] RUN_WILD_ESCAPE started in %CD%

REM ---------- Must be extracted from ZIP ----------
if not exist "%~dp0package.json" goto :not_extracted
if not exist "%~dp0server\src\index.js" goto :not_extracted
if not exist "%~dp0client\package.json" goto :not_extracted
echo %CD% | findstr /i /c:"\AppData\Local\Temp\" >nul
if not errorlevel 1 goto :not_extracted
>>"%LOG%" echo [%date% %time%] Project files found OK

REM ---------- Check Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto :no_node
for /f "delims=" %%v in ('node --version') do set NODE_VER=%%v
echo [OK] Node.js %NODE_VER% found.
>>"%LOG%" echo [%date% %time%] Node %NODE_VER% found
where npm >nul 2>nul
if errorlevel 1 goto :no_node
echo [OK] npm found.
echo.

REM ---------- Install dependencies if missing ----------
if exist "node_modules" goto :root_ok
echo [1/4] Installing root dependencies - needs internet, wait...
>>"%LOG%" echo [%date% %time%] Installing root dependencies
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 goto :install_fail
:root_ok
echo [1/4] Root dependencies OK.

if exist "server\node_modules" goto :server_ok
echo [2/4] Installing server dependencies - wait...
>>"%LOG%" echo [%date% %time%] Installing server dependencies
pushd server
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 (popd & goto :install_fail)
popd
:server_ok
echo [2/4] Server dependencies OK.

if exist "client\node_modules" goto :client_ok
echo [3/4] Installing client dependencies - wait...
>>"%LOG%" echo [%date% %time%] Installing client dependencies
pushd client
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 (popd & goto :install_fail)
popd
:client_ok
echo [3/4] Client dependencies OK.

if exist "client\dist\index.html" goto :build_ok
echo [4/4] Building the web app - wait...
>>"%LOG%" echo [%date% %time%] Building client
call npm run build
if errorlevel 1 goto :build_fail
:build_ok
echo [4/4] Web app built OK.
>>"%LOG%" echo [%date% %time%] Build OK

if not exist "server\.env" if exist "server\.env.example" copy /y "server\.env.example" "server\.env" >nul
if exist "server\.env" echo [OK] server\.env ready. Detector runs without keys; Assistant needs API keys.

netstat -ano | findstr /r /c:":5000 .*LISTENING" >nul 2>nul
if not errorlevel 1 goto :port_busy

echo.
echo ============================================================
echo   Starting server: http://localhost:5000
echo   Browser opens automatically in about 7 seconds.
echo   KEEP THIS WINDOW OPEN while using the web app.
echo   Press Ctrl+C in this window to stop.
echo   Assistant is API-only - NO offline AI answers.
echo   It needs working API keys (Gemini for video).
echo   No keys yet? Stop, double-click SETUP_KEYS.bat,
echo   then run this file again. Detector works anyway.
echo   Status checks after start:
echo     http://localhost:5000/api/health
echo       database should say supabase when connected
echo     http://localhost:5000/api/health/providers
echo       AI key status - or Assistant Test API keys
echo ============================================================
echo.
>>"%LOG%" echo [%date% %time%] Starting server on port 5000
start "" /b cmd /c "timeout /t 7 /nobreak >nul & start http://localhost:5000"
set NODE_ENV=production
set PORT=5000
node server\src\index.js
set EXITCODE=%errorlevel%
>>"%LOG%" echo [%date% %time%] Server stopped exit code %EXITCODE%
echo.
echo Server stopped - exit code %EXITCODE%.
echo If there was an error, screenshot this window or send:
echo %LOG%
echo.
pause
exit /b %EXITCODE%

:not_extracted
echo [ERROR] Project files not found next to this BAT file.
echo.
echo You are probably running it INSIDE the ZIP file.
echo Fix:
echo   1. Right-click wild-escape-full-code.zip
echo   2. Click Extract All
echo   3. Open the extracted folder
echo   4. Double-click RUN_WILD_ESCAPE.bat there
echo.
echo Current folder: %CD%
echo Log file: %LOG%
>>"%LOG%" echo [%date% %time%] ERROR not extracted / files missing in %CD%
echo.
pause
exit /b 1

:no_node
echo [ERROR] Node.js / npm not found.
echo Install Node.js LTS from https://nodejs.org
echo Then close this window and double-click this file again.
echo Log file: %LOG%
>>"%LOG%" echo [%date% %time%] ERROR Node.js not found
echo.
pause
exit /b 1

:install_fail
echo.
echo [ERROR] Dependency installation failed.
echo Check internet connection, then run this file again.
echo Screenshot this window or send log: %LOG%
>>"%LOG%" echo [%date% %time%] ERROR install failed
echo.
pause
exit /b 1

:build_fail
echo.
echo [ERROR] Build failed. Screenshot messages above.
echo Log file: %LOG%
>>"%LOG%" echo [%date% %time%] ERROR build failed
echo.
pause
exit /b 1

:port_busy
echo.
echo [WARNING] Port 5000 already in use - app may already be running.
echo Opening http://localhost:5000 in browser...
>>"%LOG%" echo [%date% %time%] Port 5000 already in use
start "" http://localhost:5000
echo.
pause
exit /b 0
