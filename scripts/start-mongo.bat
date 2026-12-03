@echo off
REM ==========================================================
REM  QUADRA Coffee - Start MongoDB (portable, local)
REM  Mở file này bằng double-click hoặc chạy trong VS Code Terminal
REM ==========================================================
setlocal
set "SCRIPT_DIR=%~dp0"
set "PS_SCRIPT=%SCRIPT_DIR%start-mongo-vscode.ps1"

if not exist "%PS_SCRIPT%" (
  echo [MongoDB] KHONG tim thay %PS_SCRIPT%
  echo [MongoDB] Hay tai ban portable 8.0.12 vao .mongo\ truoc.
  endlocal
  exit /b 1
)

REM Chay tach biet qua .ps1 -> khong bi tat khi dong cua so nay
powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%"

echo.
echo [MongoDB] Da chay nen. Ban co the dong cua so nay - MongoDB van tiep tuc chay.
endlocal
exit /b 0
