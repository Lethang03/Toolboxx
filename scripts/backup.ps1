# ==============================================================================
# Munashi Toolbox - Database & Media Backup Wrapper (PowerShell)
# ==============================================================================

$PythonExe = "C:\Users\HtHa1\AppData\Local\Python\pythoncore-3.14-64\python.exe"
$BackupScript = "F:\Toolbox\backend\scripts\backup_database.py"

Write-Host "[*] Executing Munashi Toolbox Backup..." -ForegroundColor Cyan
& $PythonExe $BackupScript

if ($LASTEXITCODE -eq 0) {
    Write-Host "[+] Backup completed successfully!" -ForegroundColor Green
} else {
    Write-Host "[-] Backup failed with exit code $LASTEXITCODE" -ForegroundColor Red
}
exit $LASTEXITCODE
