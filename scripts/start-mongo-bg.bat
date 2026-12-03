@echo off
REM ==========================================================
REM  QUADRA Coffee - Start MongoDB in background (no pause)
REM  MongoDB chay TACH BIET - khong bi tat khi dong terminal
REM ==========================================================
setlocal
set "SCRIPT_DIR=%~dp0"
set "PS_SCRIPT=%SCRIPT_DIR%start-mongo-vscode.ps1"

if not exist "%PS_SCRIPT%" (
  echo [MongoDB] KHONG tim thay %PS_SCRIPT%
  endlocal
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%"
endlocal
exit /b %ERRORLEVEL%
