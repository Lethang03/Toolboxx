# ==============================================================================
# Munashi Toolbox - Windows Standalone Automated Backup Scheduler Launcher
# Executes verified encrypted database & media backup and registers scheduler state.
# Can be run manually or registered via Windows Task Scheduler.
# ==============================================================================

param(
    [switch]$RunOnce,
    [switch]$Daemon,
    [int]$IntervalHours = 24,
    [int]$RetentionDays = 7,
    [switch]$NoEncrypt
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoDir = Split-Path -Parent $ScriptDir
$PythonExe = "C:\Users\HtHa1\AppData\Local\Python\pythoncore-3.14-64\python.exe"

if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python.exe"
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " MUNASHI TOOLBOX — AUTOMATED BACKUP SCHEDULER" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Repo Directory : $RepoDir"
Write-Host "Python Executable : $PythonExe"
Write-Host "Retention Policy  : $RetentionDays days"
Write-Host "Encryption        : $(if ($NoEncrypt) { 'Disabled' } else { 'AES-256 (Fernet)' })"
Write-Host ""

$ArgsList = @("backend\scripts\scheduler_backup.py")

if ($Daemon) {
    $ArgsList += "--daemon"
    $ArgsList += "--interval-hours"
    $ArgsList += "$IntervalHours"
} else {
    $ArgsList += "--run-once"
}

if ($NoEncrypt) {
    $ArgsList += "--no-encrypt"
}

$ArgsList += "--retention-days"
$ArgsList += "$RetentionDays"

Push-Location $RepoDir
try {
    & $PythonExe $ArgsList
} finally {
    Pop-Location
}
