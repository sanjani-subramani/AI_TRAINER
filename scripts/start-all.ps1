# Starts the three parts in their own windows, then opens the browser.
#   API (clone backend)  http://127.0.0.1:8000   AI service  http://127.0.0.1:8100   Web app  http://localhost:5173
# Run from the repo root:  powershell -ExecutionPolicy Bypass -File scripts\start-all.ps1
$root = Split-Path -Parent $PSScriptRoot
$py = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { Write-Host "Run scripts\setup.ps1 first." -ForegroundColor Red; exit 1 }
if (-not (Test-Path (Join-Path $root "apps\api\kcpl_training.db"))) {
  Write-Host "No practice database yet. Run scripts\setup.ps1 first (it creates the logins and prints their passwords)." -ForegroundColor Red
  exit 1
}

Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$host.UI.RawUI.WindowTitle='KCPL API 8000'; Set-Location '$root\apps\api'; & '$py' -m uvicorn app.main:app --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$host.UI.RawUI.WindowTitle='KCPL AI 8100'; Set-Location '$root\apps\ai'; & '$py' -m uvicorn app.main:app --port 8100"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$host.UI.RawUI.WindowTitle='KCPL web 5173'; Set-Location '$root\apps\web'; npm run dev -- --port 5173 --strictPort"

Write-Host "Waiting for the web app..." -ForegroundColor Cyan
for ($i = 0; $i -lt 60; $i++) {
  try { Invoke-WebRequest -UseBasicParsing http://localhost:5173 -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep -Seconds 2 }
}
Start-Process "http://localhost:5173"
Write-Host "Opened http://localhost:5173  (close the three PowerShell windows to stop)" -ForegroundColor Green
