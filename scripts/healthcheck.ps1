# ==============================================================================
# Munashi Toolbox - Health Check Utility (PowerShell)
# Verifies Backend API, Frontend Web, and SQLite/PostgreSQL Database
# ==============================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   MUNASHI TOOLBOX SYSTEM HEALTH CHECK" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$allHealthy = $true

# 1. Backend Health Check
Write-Host -NoNewline "[*] Checking Backend API (http://127.0.0.1:8000/api/v1/health/)... "
try {
    $backendRes = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/health/" -Method Get -TimeoutSec 3 -ErrorAction Stop
    Write-Host "ONLINE (Status: $($backendRes.status))" -ForegroundColor Green
} catch {
    Write-Host "OFFLINE / UNREACHABLE ($($_.Exception.Message))" -ForegroundColor Red
    $allHealthy = $false
}

# 2. Frontend Health Check
Write-Host -NoNewline "[*] Checking Frontend Web Server (http://127.0.0.1:5173/)... "
try {
    $webRes = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -Method Get -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop
    Write-Host "ONLINE (HTTP $($webRes.StatusCode))" -ForegroundColor Green
} catch {
    Write-Host "OFFLINE / UNREACHABLE ($($_.Exception.Message))" -ForegroundColor Yellow
}

# 3. Database Check
$dbPath = "F:\Toolbox\backend\db.sqlite3"
Write-Host -NoNewline "[*] Checking Database File ($dbPath)... "
if (Test-Path $dbPath) {
    $sizeKb = [math]::Round((Get-Item $dbPath).Length / 1KB, 2)
    Write-Host "EXISTS ($sizeKb KB)" -ForegroundColor Green
} else {
    Write-Host "NOT FOUND" -ForegroundColor Red
    $allHealthy = $false
}

Write-Host "==========================================================" -ForegroundColor Cyan
if ($allHealthy) {
    Write-Host "[SUCCESS] Munashi Toolbox core services are healthy!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "[WARNING] One or more service checks reported issues." -ForegroundColor Yellow
    exit 1
}
