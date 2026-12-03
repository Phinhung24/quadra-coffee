@echo off
REM ==========================================================
REM  QUADRA Coffee - Start ALL services (MongoDB + API + Web)
REM  Double-click this file, or run it in VS Code Terminal
REM ==========================================================
setlocal EnableDelayedExpansion

set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "ROOT=%%~fI\"
set "PS_SCRIPT=%SCRIPT_DIR%start-mongo-vscode.ps1"

echo ==========================================================
echo   QUADRA Coffee - Khoi dong toan bo he thong
echo ==========================================================
echo.

REM ---------- 1. MongoDB ----------
REM Dung .ps1 de mongod chay TACH BIET - khong bi tat khi dong cua so nay
netstat -ano | find "LISTENING" | find ":27017" >nul
if not errorlevel 1 goto mongo_ok
if not exist "%PS_SCRIPT%" goto mongo_fail
echo [1/3] MongoDB  : Dang khoi dong mongod ...
powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%" >nul 2>&1
if errorlevel 1 goto mongo_fail
goto step2

:mongo_fail
echo [1/3] MongoDB  : KHONG khoi dong duoc. Xem .mongo\logs\mongod.log
echo         (thieu file .mongo\mongodb-win32-x86_64-windows-8.0.12 ?)
goto step2

:mongo_ok
echo [1/3] MongoDB  : DA CHAY tren 27017

:step2
REM ---------- 2. Backend ----------
netstat -ano | find "LISTENING" | find ":5000 " >nul
if not errorlevel 1 goto api_ok
echo [2/3] API Server: Dang khoi dong ...
start "QUADRA API" /D "%ROOT%server" cmd /k "npm run dev"
goto step3

:api_ok
echo [2/3] API Server: DA CHAY tren 5000

:step3
REM ---------- 3. Frontend ----------
netstat -ano | find "LISTENING" | find ":5173 " >nul
if not errorlevel 1 goto web_ok
echo [3/3] Web (Vite): Dang khoi dong ...
start "QUADRA Web" /D "%ROOT%client" cmd /k "npm run dev"
goto done

:web_ok
echo [3/3] Web (Vite): DA CHAY tren 5173

:done
echo.
echo ==========================================================
echo   WEB : http://localhost:5173
echo   API : http://localhost:5000/api/health
echo.
echo   Luu y: DONG cua so Terminal nay se lam tat API + Web.
echo   MongoDB van chay (tach biet) - khong bi tat.
echo   Muon chay lai: scripts\start-all.bat
echo ==========================================================
echo.
start "" "http://localhost:5173"
endlocal
