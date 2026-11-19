@echo off
REM ==========================================================
REM  QUADRA Coffee - Start MongoDB (portable, local)
REM  Mở file này bằng double-click hoặc chạy trong VS Code Terminal
REM ==========================================================
setlocal
set ROOT=%~dp0
set MONGO_HOME=%ROOT%.mongo\mongodb-win32-x86_64-windows-8.0.12

if not exist "%ROOT%.mongo\data" mkdir "%ROOT%.mongo\data"
if not exist "%ROOT%.mongo\logs" mkdir "%ROOT%.mongo\logs"

echo [MongoDB] Dang khoi dong mongod tren 127.0.0.1:27017 ...
"%MONGO_HOME%\bin\mongod.exe" ^
  --dbpath "%ROOT%.mongo\data" ^
  --bind_ip 127.0.0.1 ^
  --port 27017 ^
  --logpath "%ROOT%.mongo\logs\mongod.log" ^
  --logappend

echo.
echo [MongoDB] Da dung. Nhan phim bat ky de thoat.
pause
endlocal
