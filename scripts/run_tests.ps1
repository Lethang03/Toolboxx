# ==============================================================================
# Munashi Toolbox - Master Test Runner (PowerShell)
# Runs Pytest Backend Suites and Playwright E2E Suites
# ==============================================================================

$PythonExe = "C:\Users\HtHa1\AppData\Local\Python\pythoncore-3.14-64\python.exe"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   MUNASHI TOOLBOX MASTER TEST RUNNER" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Backend Pytest Suite
Write-Host "`n[1/3] Running Backend Pytest Suites..." -ForegroundColor Cyan
& $PythonExe -m pytest F:\Toolbox\backend\tests\ -q
$backendStatus = $LASTEXITCODE

# 2. Batch 06 E2E Test
Write-Host "`n[2/3] Running Batch 06 E2E Suite (AI + Billing + SSO)..." -ForegroundColor Cyan
node F:\Toolbox\frontend\tests\batch_06_ai_billing_sso_e2e.mjs
$b06Status = $LASTEXITCODE

# 3. Batch 07 Full System Acceptance Test
Write-Host "`n[3/3] Running Batch 07 Full System Acceptance E2E Suite..." -ForegroundColor Cyan
node F:\Toolbox\frontend\tests\batch_07_full_system_audit_e2e.mjs
$b07Status = $LASTEXITCODE

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "   TEST RESULTS SUMMARY" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Backend Unit & Integration Tests: $(if ($backendStatus -eq 0) { 'PASS' } else { 'FAIL' })" -ForegroundColor $(if ($backendStatus -eq 0) { 'Green' } else { 'Red' })
Write-Host "Batch 06 Real Services E2E:       $(if ($b06Status -eq 0) { 'PASS' } else { 'FAIL' })" -ForegroundColor $(if ($b06Status -eq 0) { 'Green' } else { 'Red' })
Write-Host "Batch 07 System Acceptance E2E:   $(if ($b07Status -eq 0) { 'PASS' } else { 'FAIL' })" -ForegroundColor $(if ($b07Status -eq 0) { 'Green' } else { 'Red' })

if ($backendStatus -eq 0 -and $b06Status -eq 0 -and $b07Status -eq 0) {
    Write-Host "`n[SUCCESS] All test suites passed 100%!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "`n[FAILURE] One or more test suites failed." -ForegroundColor Red
    exit 1
}
