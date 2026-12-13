# One-time setup on Windows. Run from the repo root:  powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
# Needs: Python 3.11+ and Node.js 20+ (both free). Docker is NOT needed.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "1/4 Python virtual environment (.venv)" -ForegroundColor Cyan
if (-not (Test-Path ".venv")) { python -m venv .venv }
& .\.venv\Scripts\python -m pip install --upgrade pip
& .\.venv\Scripts\python -m pip install -r apps\api\requirements.txt -r apps\ai\requirements.txt

Write-Host "2/4 pnpm (JavaScript package manager)" -ForegroundColor Cyan
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) { npm install -g pnpm@9 }

Write-Host "3/4 Web app packages" -ForegroundColor Cyan
pnpm install

Write-Host "4/4 Settings file" -ForegroundColor Cyan
if (-not (Test-Path ".env")) { Copy-Item .env.example .env; Write-Host "Created .env from .env.example" }

Write-Host "Done. Start everything with:  powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1" -ForegroundColor Green
