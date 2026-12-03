# ==========================================================
#  QUADRA Coffee - MongoDB (chay tach biet, khong bi tat khi dong terminal)
#  Dung cho VS Code tasks.json
# ==========================================================
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$mongoHome = Join-Path $root '.mongo\mongodb-win32-x86_64-windows-8.0.12'
$mongoExe = Join-Path $mongoHome 'bin\mongod.exe'
$dataDir = Join-Path $root '.mongo\data'
$logDir = Join-Path $root '.mongo\logs'
$logFile = Join-Path $logDir 'mongod.log'

if (-not (Test-Path $mongoExe)) {
    Write-Host "[MongoDB] KHONG tim thay: $mongoExe" -ForegroundColor Red
    Write-Host "[MongoDB] Hay tai ban portable 8.0.12 vao .mongo\ truoc." -ForegroundColor Yellow
    exit 1
}

# Da chay tren 27017 -> bo qua
$listening = Get-NetTCPConnection -LocalPort 27017 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
    Write-Host "[MongoDB] Da chay tren 27017 (PID $($listening[0].OwningProcess)) - bo qua."
    exit 0
}

if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Force -Path $dataDir | Out-Null }
if (-not (Test-Path $logDir))  { New-Item -ItemType Directory -Force -Path $logDir  | Out-Null }

Write-Host "[MongoDB] Dang khoi dong mongod tren 127.0.0.1:27017 ..."
$arguments = @(
    "--dbpath", "`"$dataDir`""
    "--bind_ip", "127.0.0.1"
    "--port", "27017"
    "--logpath", "`"$logFile`""
    "--logappend"
)
# Start-Process tao process tach biet -> khong bi tat khi dong terminal / task
Start-Process -FilePath $mongoExe -ArgumentList $arguments -WindowStyle Minimized

# Cho mongod thoi gian khoi dong roi kiem tra port
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Milliseconds 500
    $conn = Get-NetTCPConnection -LocalPort 27017 -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        Write-Host "[MongoDB] Da chay tren 27017 (PID $($conn[0].OwningProcess))." -ForegroundColor Green
        exit 0
    }
}

Write-Host "[MongoDB] KHONG khoi dong duoc. Xem log: $logFile" -ForegroundColor Red
exit 1
