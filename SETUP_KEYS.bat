@echo off
setlocal EnableExtensions
title Wild Escape - Setup API Keys
color 0B
cd /d "%~dp0"
set "LOG=%~dp0wild-escape-setup.log"
echo ============================================================
echo   WILD ESCAPE - API KEY SETUP
echo ============================================================
echo.
echo HOW IT WORKS - READ THIS FIRST:
echo   1. It asks only 6 pastes: Groq, Gemini, NVIDIA and
echo      OpenRouter AI keys, then 2 Supabase keys:
echo      anon key + service_role key.
echo      Supabase project URL is ALREADY filled in:
echo      https://qimzttezwjptoxrjznjj.supabase.co
echo      Get keys: supabase.com - Wild Escape project -
echo      Project Settings - API Keys. Schema is already
echo      done and data auto-seeds on first RUN - you do
echo      NOT run any SQL or seed command.
echo      WARNING: service_role key is SERVER-ONLY secret.
echo      Never share it, never put it in frontend/GitHub.
echo   2. Paste your key with RIGHT-CLICK or Ctrl+V, then Enter.
echo   3. You will see stars **** as you paste/type - the real
echo      key stays hidden. That is normal and safe.
echo   4. No key for a step? Just press Enter to skip it.
echo      NOTE: Assistant is API-only, no offline answers -
echo      it needs at least 1 working AI key (Gemini for
echo      video). Detector works without keys.
echo   5. Keys save only in server\.env on this computer.
echo.
echo Log file: %LOG%
echo.
>>"%LOG%" echo [%date% %time%] SETUP_KEYS started in %CD%

if not exist "%~dp0server\setup-keys.js" goto :not_extracted
echo %CD% | findstr /i /c:"\AppData\Local\Temp\" >nul
if not errorlevel 1 goto :not_extracted

where node >nul 2>nul
if errorlevel 1 goto :no_node
for /f "delims=" %%v in ('node --version') do set NODE_VER=%%v
echo [OK] Node.js %NODE_VER% found. Starting questions...
echo.

node server\setup-keys.js
set EXITCODE=%errorlevel%
>>"%LOG%" echo [%date% %time%] setup-keys finished exit code %EXITCODE% - field names only, no values logged
echo.
if not "%EXITCODE%"=="0" goto :setup_fail
echo ============================================================
echo   DONE. Keys saved in server\.env
echo   Next step ONLY: double-click RUN_WILD_ESCAPE.bat
echo   Database tables auto-seed themselves on startup.
echo   Verify: http://localhost:5000/api/health
echo           http://localhost:5000/api/health/providers
echo   Or open Assistant page - Test API keys button.
echo ============================================================
echo.
pause
exit /b 0

:not_extracted
echo [ERROR] server\setup-keys.js not found next to this BAT.
echo You are probably running it INSIDE the ZIP file.
echo Fix: right-click ZIP - Extract All - open extracted
echo folder - double-click SETUP_KEYS.bat there.
echo Current folder: %CD%
>>"%LOG%" echo [%date% %time%] ERROR not extracted in %CD%
echo.
pause
exit /b 1

:no_node
echo [ERROR] Node.js not found.
echo Install Node.js LTS from https://nodejs.org then retry.
>>"%LOG%" echo [%date% %time%] ERROR Node.js not found
echo.
pause
exit /b 1

:setup_fail
echo [ERROR] Setup did not finish - exit code %EXITCODE%.
echo Screenshot this window or send log: %LOG%
echo.
pause
exit /b %EXITCODE%
