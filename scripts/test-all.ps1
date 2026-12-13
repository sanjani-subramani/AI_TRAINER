# Runs every automated check. From the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1          (unit, contract, rule and AI tests)
#   powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1 -E2E     (also the Playwright test in Microsoft Edge)
param([switch]$E2E)
$root = Split-Path -Parent $PSScriptRoot
$py = Join-Path $root ".venv\Scripts\python.exe"
$env:PYTHONIOENCODING = "utf-8"
$failed = @()

Set-Location "$root\apps\api"; & $py -m pytest tests -q -p no:cacheprovider; if ($LASTEXITCODE) { $failed += "API pytest" }
Set-Location "$root\apps\ai";  & $py -m pytest tests -q -p no:cacheprovider; if ($LASTEXITCODE) { $failed += "AI pytest" }
Set-Location "$root\apps\ai";  & $py -m eval.compliance_eval; if ($LASTEXITCODE) { $failed += "Compliance Guard check" }
Set-Location $root; & $py -m ruff check apps\api apps\ai; if ($LASTEXITCODE) { $failed += "ruff" }
Set-Location "$root\apps\web"; npx jest; if ($LASTEXITCODE) { $failed += "Jest (web)" }
if ($E2E) {
  Set-Location "$root\e2e"; npx playwright test -c playwright.config.js; if ($LASTEXITCODE) { $failed += "Playwright" }
}
Set-Location $root
if ($failed.Count) { Write-Host ("FAILED: " + ($failed -join ", ")) -ForegroundColor Red; exit 1 }
Write-Host "All checks passed." -ForegroundColor Green
if (-not $E2E) { Write-Host "End-to-end too:  powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1 -E2E" }
