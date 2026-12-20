@echo off
setlocal EnableExtensions
title Wild Escape - Update from GitHub and Run
color 0B

REM ============================================================
REM  Wild Escape - UPDATE_AND_RUN.bat
REM  Downloads the LATEST code from GitHub and runs it locally.
REM
REM  IMPORTANT TRUTH ABOUT KEYS:
REM  GitHub Actions secrets are WRITE-ONLY. Nobody - not this
REM  BAT file, not the local app, not even the repo owner -
REM  can download them back from GitHub. That is by design.
REM  Your keys stay ONLY in server\.env on THIS computer,
REM  pasted once with SETUP_KEYS.bat. This updater backs up
REM  and restores server\.env, so updating never loses keys.
REM ============================================================

set "REPO_URL=https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape.git"
set "ZIP_URL=https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape/archive/refs/heads/main.zip"
set "TARGET=%USERPROFILE%\Wild-Escape-Latest"
set "LOG=%TARGET%\wild-escape-update.log"
set "ENV_BACKUP=%TEMP%\wild-escape-env-backup.env"
set "DL_ZIP=%TEMP%\wild-escape-main.zip"
set "DL_DIR=%TEMP%\wild-escape-download"

echo ============================================================
echo   WILD ESCAPE - UPDATE FROM GITHUB AND RUN
echo   Team Stallion - latest code, your keys stay safe
echo ============================================================
echo.
echo Target folder: %TARGET%
echo.
echo NOTE: GitHub secrets CANNOT be downloaded - they are
echo write-only. Keys live only in server\.env on this PC
echo (SETUP_KEYS.bat, pasted once). This updater preserves
echo your existing server\.env - it never overwrites it.
echo.

if not exist "%TARGET%" mkdir "%TARGET%"
if not exist "%TARGET%" goto :folder_fail
>>"%LOG%" echo [%date% %time%] UPDATE_AND_RUN started, target %TARGET%

REM ---------- Check Node.js ----------
where node >nul 2>nul
if errorlevel 1 goto :no_node
for /f "delims=" %%v in ('node --version') do set NODE_VER=%%v
echo [OK] Node.js %NODE_VER% found.
where npm >nul 2>nul
if errorlevel 1 goto :no_node
echo [OK] npm found.
>>"%LOG%" echo [%date% %time%] Node %NODE_VER% found
echo.

REM ---------- Back up existing keys (never printed) ----------
if exist "%ENV_BACKUP%" del /q "%ENV_BACKUP%" >nul 2>nul
if exist "%TARGET%\server\.env" copy /y "%TARGET%\server\.env" "%ENV_BACKUP%" >nul
if not exist "%ENV_BACKUP%" if exist "%~dp0server\.env" copy /y "%~dp0server\.env" "%ENV_BACKUP%" >nul
if exist "%ENV_BACKUP%" echo [OK] Existing server\.env backed up - keys preserved.
if not exist "%ENV_BACKUP%" echo [INFO] No existing server\.env found yet.
>>"%LOG%" echo [%date% %time%] Env backup step done - values never logged
echo.

REM ---------- Download latest code ----------
where git >nul 2>nul
if errorlevel 1 goto :zip_download
if exist "%TARGET%\.git" goto :git_pull
if exist "%TARGET%\package.json" goto :zip_download
echo [1/5] Git found - cloning latest code from GitHub...
>>"%LOG%" echo [%date% %time%] Git clone started
git clone --depth 1 --branch main "%REPO_URL%" "%TARGET%-clone-tmp"
if errorlevel 1 goto :download_fail
robocopy "%TARGET%-clone-tmp" "%TARGET%" /E /XD node_modules dist /XF .env wild-escape-update.log >nul
if errorlevel 8 goto :download_fail
rmdir /s /q "%TARGET%-clone-tmp" >nul 2>nul
echo [OK] Clone complete.
goto :download_done

:git_pull
echo [1/5] Git found - pulling latest code from GitHub...
>>"%LOG%" echo [%date% %time%] Git pull started
pushd "%TARGET%"
git pull --ff-only origin main
set GIT_ERR=%errorlevel%
popd
if not "%GIT_ERR%"=="0" goto :download_fail
echo [OK] Pull complete.
goto :download_done

:zip_download
echo [1/5] Downloading latest code ZIP from GitHub...
echo       Needs internet. Please wait...
>>"%LOG%" echo [%date% %time%] ZIP download started
if exist "%DL_ZIP%" del /q "%DL_ZIP%" >nul 2>nul
if exist "%DL_DIR%" rmdir /s /q "%DL_DIR%" >nul 2>nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Invoke-WebRequest -Uri '%ZIP_URL%' -OutFile '%DL_ZIP%' -UseBasicParsing } catch { exit 1 }"
if errorlevel 1 goto :download_fail
if not exist "%DL_ZIP%" goto :download_fail
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Expand-Archive -Path '%DL_ZIP%' -DestinationPath '%DL_DIR%' -Force } catch { exit 1 }"
if errorlevel 1 goto :download_fail
if not exist "%DL_DIR%\team-stallion-wild-escape-main\package.json" goto :download_fail
robocopy "%DL_DIR%\team-stallion-wild-escape-main" "%TARGET%" /E /XD node_modules dist /XF .env wild-escape-update.log >nul
if errorlevel 8 goto :download_fail
echo [OK] Download complete.

:download_done
>>"%LOG%" echo [%date% %time%] Download step done
if not exist "%TARGET%\package.json" goto :download_fail
if not exist "%TARGET%\server\src\index.js" goto :download_fail
echo.

REM ---------- Restore keys ----------
if exist "%ENV_BACKUP%" (
  if not exist "%TARGET%\server" mkdir "%TARGET%\server"
  copy /y "%ENV_BACKUP%" "%TARGET%\server\.env" >nul
  del /q "%ENV_BACKUP%" >nul 2>nul
  echo [OK] Your server\.env restored - keys kept.
)
>>"%LOG%" echo [%date% %time%] Env restore step done

REM ---------- Photo warning (GitHub may lack binary photos) ----------
if exist "%TARGET%\client\public\assets\*.webp" goto :photos_ok
echo.
echo [WARNING] Species/habitat photos were not in the GitHub
echo download - binary .webp photos are not in the repo yet.
echo The app still works, but photos may be missing.
echo For the full demo look, use wild-escape-full-code.zip
echo instead, or upload the photos to GitHub first.
>>"%LOG%" echo [%date% %time%] WARNING photos missing in GitHub download
echo.
:photos_ok

cd /d "%TARGET%"

REM ---------- Keys check ----------
if exist "server\.env" goto :keys_ok
echo ============================================================
echo   KEYS NEEDED - ONE TIME ONLY
echo ============================================================
echo GitHub secrets cannot be downloaded into this app.
echo Run SETUP_KEYS.bat in this folder and paste your keys
echo once - they save in server\.env and every future update
echo keeps them automatically.
echo Folder: %TARGET%
echo.
choice /c YN /m "Run SETUP_KEYS.bat now"
if errorlevel 2 goto :keys_later
call "%TARGET%\SETUP_KEYS.bat"
if not exist "server\.env" goto :keys_later
goto :keys_ok
:keys_later
echo.
echo Opening the folder for you. Double-click SETUP_KEYS.bat,
echo paste keys once, then run UPDATE_AND_RUN.bat again.
start "" explorer "%TARGET%"
>>"%LOG%" echo [%date% %time%] Stopped - SETUP_KEYS needed first
echo.
pause
exit /b 1
:keys_ok
echo [OK] server\.env ready.
echo.

REM ---------- Install dependencies ----------
if exist "node_modules" goto :root_ok
echo [2/5] Installing root dependencies - wait...
>>"%LOG%" echo [%date% %time%] Installing root dependencies
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 goto :install_fail
:root_ok
echo [2/5] Root dependencies OK.

if exist "server\node_modules" goto :server_ok
echo [3/5] Installing server dependencies - wait...
>>"%LOG%" echo [%date% %time%] Installing server dependencies
pushd server
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 (popd & goto :install_fail)
popd
:server_ok
echo [3/5] Server dependencies OK.

if exist "client\node_modules" goto :client_ok
echo [4/5] Installing client dependencies - wait...
>>"%LOG%" echo [%date% %time%] Installing client dependencies
pushd client
if exist "package-lock.json" (call npm ci --no-audit --no-fund) else (call npm install --no-audit --no-fund)
if errorlevel 1 (popd & goto :install_fail)
popd
:client_ok
echo [4/5] Client dependencies OK.

REM ---------- Always rebuild after update ----------
echo [5/5] Building the web app with latest code - wait...
>>"%LOG%" echo [%date% %time%] Building client
call npm run build
if errorlevel 1 goto :build_fail
echo [5/5] Build OK.
echo.

REM ---------- Port check ----------
netstat -ano | findstr /r /c:":5000 .*LISTENING" >nul 2>nul
if not errorlevel 1 goto :port_busy

echo ============================================================
echo   Starting server: http://localhost:5000
echo   Browser opens automatically in about 7 seconds.
echo   KEEP THIS WINDOW OPEN while using the web app.
echo   Press Ctrl+C in this window to stop.
echo   Check: http://localhost:5000/api/health
echo          http://localhost:5000/api/health/providers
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

:folder_fail
echo [ERROR] Could not create folder %TARGET%
echo Check you have permission in your user folder, then retry.
echo.
pause
exit /b 1

:no_node
echo [ERROR] Node.js not found.
echo Install Node.js LTS from https://nodejs.org then retry.
echo.
pause
exit /b 1

:download_fail
echo.
echo [ERROR] Download from GitHub failed.
echo Possible causes:
echo   - No internet connection
echo   - GitHub unreachable right now
echo   - Local changes in %TARGET% block git pull
echo Fix: check internet, then run UPDATE_AND_RUN.bat again.
echo Your keys were NOT touched - server\.env is preserved.
echo If the old version still exists in %TARGET%, you can
echo run RUN_WILD_ESCAPE.bat there without updating.
>>"%LOG%" echo [%date% %time%] ERROR download failed
echo Log: %LOG%
echo.
pause
exit /b 1

:install_fail
echo.
echo [ERROR] Dependency install failed - usually no internet.
echo Check internet, then run UPDATE_AND_RUN.bat again.
>>"%LOG%" echo [%date% %time%] ERROR install failed
echo Log: %LOG%
echo.
pause
exit /b 1

:build_fail
echo.
echo [ERROR] Web app build failed.
echo Screenshot this window or send log: %LOG%
>>"%LOG%" echo [%date% %time%] ERROR build failed
echo.
pause
exit /b 1

:port_busy
echo.
echo [ERROR] Port 5000 is already in use.
echo Wild Escape may already be running - open
echo http://localhost:5000 in your browser.
echo Or close the other server window, then retry.
>>"%LOG%" echo [%date% %time%] ERROR port 5000 busy
echo.
pause
exit /b 1
