# One-time setup on Windows. Run from the repo root:  powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
# Needs: Python 3.11 or 3.12, and Node.js 20+ (both free). Docker, a GPU and Google Cloud are NOT needed.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "1/5 Python virtual environment (.venv) and packages" -ForegroundColor Cyan
if (-not (Test-Path ".venv")) { python -m venv .venv }
& .\.venv\Scripts\python -m pip install --upgrade pip
& .\.venv\Scripts\python -m pip install -r apps\api\requirements.txt -r apps\ai\requirements.txt

Write-Host "2/5 Web app packages (apps\web)" -ForegroundColor Cyan
Push-Location apps\web; npm ci; Pop-Location

Write-Host "3/5 End-to-end test packages (e2e) - uses the installed Microsoft Edge, no browser download" -ForegroundColor Cyan
Push-Location e2e; npm ci; Pop-Location

Write-Host "4/5 Settings files (local values only)" -ForegroundColor Cyan
if (-not (Test-Path ".env")) { Copy-Item .env.example .env; Write-Host "Created .env (AI service settings)" }
if (-not (Test-Path "apps\api\.env")) { Copy-Item apps\api\.env.example apps\api\.env; Write-Host "Created apps\api\.env" }

Write-Host "5/5 Practice database and training logins" -ForegroundColor Cyan
if (-not (Test-Path "apps\api\kcpl_training.db")) {
  Push-Location apps\api; & ..\..\.venv\Scripts\python -m app.manage init; Pop-Location
  Write-Host "Write the passwords above down now. They are not shown again." -ForegroundColor Yellow
} else {
  Write-Host "apps\api\kcpl_training.db already exists (kept). New password: cd apps\api; ..\..\.venv\Scripts\python -m app.manage password <user>"
}

Write-Host "Done. Start everything with:  powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1" -ForegroundColor Green
