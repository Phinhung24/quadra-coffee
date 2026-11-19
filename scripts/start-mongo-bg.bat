@echo off
REM ==========================================================
REM  QUADRA Coffee - Start MongoDB in background (no pause)
REM  Used by VS Code preLaunchTask / tasks.json
REM ==========================================================
setlocal
set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "ROOT=%%~fI\"
set "MONGO_HOME=%ROOT%.mongo\mongodb-win32-x86_64-windows-8.0.12"

REM Skip if already running
netstat -ano | find "LISTENING" | find ":27017" >nul
if not errorlevel 1 (
  echo [MongoDB] Already running on 27017 - skip.
  endlocal
  exit /b 0
)

if not exist "%ROOT%.mongo\data" mkdir "%ROOT%.mongo\data"
if not exist "%ROOT%.mongo\logs" mkdir "%ROOT%.mongo\logs"

echo [MongoDB] Starting mongod on 127.0.0.1:27017 ...
start "QUADRA MongoDB" /MIN "%MONGO_HOME%\bin\mongod.exe" --dbpath "%ROOT%.mongo\data" --bind_ip 127.0.0.1 --port 27017 --logpath "%ROOT%.mongo\logs\mongod.log" --logappend

REM wait ~6s (ping trick, works when stdin is redirected)
ping -n 7 127.0.0.1 >nul
echo [MongoDB] Started.
endlocal
