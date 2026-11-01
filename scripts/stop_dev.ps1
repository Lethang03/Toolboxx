# ==============================================================================
# Munashi Toolbox - Stop Development Processes (PowerShell)
# ==============================================================================

Write-Host "[*] Stopping running development server processes..." -ForegroundColor Cyan

# Stop Django / Python runserver
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*manage.py runserver*" } | ForEach-Object {
    Write-Host "[+] Terminating Python Django process: $($_.ProcessId)" -ForegroundColor Yellow
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}

# Stop Vite / Node dev server
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*vite*" -or $_.CommandLine -like "*npm run dev*" } | ForEach-Object {
    Write-Host "[+] Terminating Vite/Node process: $($_.ProcessId)" -ForegroundColor Yellow
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}

Write-Host "[SUCCESS] Development servers stopped." -ForegroundColor Green
