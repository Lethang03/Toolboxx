# ==============================================================================
# Munashi Toolbox - Database & Media Restore Wrapper (PowerShell)
# ==============================================================================
param(
    [string]$BackupDir = "",
    [string]$TargetDb = "",
    [string]$TargetMedia = ""
)

$PythonExe = "C:\Users\HtHa1\AppData\Local\Python\pythoncore-3.14-64\python.exe"
$RestoreScript = "F:\Toolbox\backend\scripts\restore_database.py"

$ArgsList = @()
if ($BackupDir) { $ArgsList += "--backup-dir"; $ArgsList += $BackupDir }
if ($TargetDb) { $ArgsList += "--target-db"; $ArgsList += $TargetDb }
if ($TargetMedia) { $ArgsList += "--target-media"; $ArgsList += $TargetMedia }

Write-Host "[*] Executing Munashi Toolbox Restore..." -ForegroundColor Cyan
& $PythonExe $RestoreScript @ArgsList

if ($LASTEXITCODE -eq 0) {
    Write-Host "[+] Restore and verification succeeded!" -ForegroundColor Green
} else {
    Write-Host "[-] Restore failed with exit code $LASTEXITCODE" -ForegroundColor Red
}
exit $LASTEXITCODE
