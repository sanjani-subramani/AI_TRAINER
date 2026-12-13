# Runs every automated check. From the repo root:  powershell -ExecutionPolicy Bypass -File scripts\test-all.ps1
$root = Split-Path -Parent $PSScriptRoot
$py = Join-Path $root ".venv\Scripts\python.exe"
$failed = @()
Set-Location "$root\apps\api"; & $py -m pytest tests -q -p no:cacheprovider; if ($LASTEXITCODE) { $failed += "API pytest" }
Set-Location "$root\apps\ai";  & $py -m pytest tests -q -p no:cacheprovider; if ($LASTEXITCODE) { $failed += "AI pytest" }
Set-Location $root; & $py -m ruff check apps\api apps\ai; if ($LASTEXITCODE) { $failed += "ruff" }
Set-Location "$root\apps\web"
npx tsc -b; if ($LASTEXITCODE) { $failed += "TypeScript" }
npm run lint; if ($LASTEXITCODE) { $failed += "ESLint" }
npx vitest run; if ($LASTEXITCODE) { $failed += "Vitest" }
Set-Location $root
if ($failed.Count) { Write-Host ("FAILED: " + ($failed -join ", ")) -ForegroundColor Red; exit 1 }
Write-Host "All checks passed. End-to-end (needs the app running or startable): cd apps\web; npx playwright test" -ForegroundColor Green
