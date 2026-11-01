# ==============================================================================
# Munashi Toolbox - Start Development Servers (PowerShell)
# ==============================================================================

$PythonExe = "C:\Users\HtHa1\AppData\Local\Python\pythoncore-3.14-64\python.exe"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   STARTING MUNASHI TOOLBOX DEVELOPMENT SERVERS" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Start Django Backend in a new window
Write-Host "[*] Launching Django Backend on http://127.0.0.1:8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'F:\Toolbox\backend'; & '$PythonExe' manage.py runserver 0.0.0.0:8000"

# 2. Start Vite Frontend in a new window
Write-Host "[*] Launching Vite Frontend on http://127.0.0.1:5173..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'F:\Toolbox\frontend'; npm run dev"

Write-Host "[SUCCESS] Dev servers started in separate background windows." -ForegroundColor Green
Write-Host "Backend API:  http://127.0.0.1:8000/api/v1/health/"
Write-Host "Frontend App: http://127.0.0.1:5173/"
