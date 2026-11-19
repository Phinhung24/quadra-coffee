@echo off
REM ==========================================================
REM  QUADRA Coffee - Start ALL services (MongoDB + API + Web)
REM  Double-click this file, or run it in VS Code Terminal
REM ==========================================================
setlocal EnableDelayedExpansion

set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "ROOT=%%~fI\"
set "MONGO_HOME=%ROOT%.mongo\mongodb-win32-x86_64-windows-8.0.12"

echo ==========================================================
echo   QUADRA Coffee - Khoi dong toan bo he thong
echo ==========================================================
echo.

REM ---------- 1. MongoDB ----------
netstat -ano | find "LISTENING" | find ":27017" >nul
if errorlevel 1 goto start_mongo
echo [1/3] MongoDB  : DA CHAY tren 27017
goto step2

:start_mongo
if not exist "%ROOT%.mongo\data" mkdir "%ROOT%.mongo\data"
if not exist "%ROOT%.mongo\logs" mkdir "%ROOT%.mongo\logs"
echo [1/3] MongoDB  : Dang khoi dong mongod ...
start "QUADRA MongoDB" /MIN "%MONGO_HOME%\bin\mongod.exe" --dbpath "%ROOT%.mongo\data" --bind_ip 127.0.0.1 --port 27017 --logpath "%ROOT%.mongo\logs\mongod.log" --logappend
REM wait ~6s (ping trick, works even when stdin is redirected)
ping -n 7 127.0.0.1 >nul
goto step2

:step2
REM ---------- 2. Backend ----------
netstat -ano | find "LISTENING" | find ":5000 " >nul
if not errorlevel 1 goto api_ok
echo [2/3] API Server: Dang khoi dong ...
start "QUADRA API" /D "%ROOT%server" cmd /k "npm start"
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
echo   Luu y: DUNG DONG cua so Terminal nay se lam tat
echo   ca API + Web. Muon chay lai: scripts\start-all.bat
echo ==========================================================
echo.
start "" "http://localhost:5173"
endlocal