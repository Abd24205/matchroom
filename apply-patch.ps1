# Usage (from the matchroom folder):
#   powershell -ExecutionPolicy Bypass -File .\apply-patch.ps1 "C:\path\to\patch.zip"
# Add -NoPush to commit without pushing.
param([Parameter(Mandatory = $true)][string]$Zip, [switch]$NoPush)
$ErrorActionPreference = "Stop"

if (-not (Test-Path $Zip)) { throw "Zip not found: $Zip" }
if (-not (Test-Path ".\web") -or -not (Test-Path ".\supabase")) { throw "Run this from the matchroom project folder." }

$tmp = Join-Path $env:TEMP ("mr_" + [guid]::NewGuid())
Expand-Archive -Path $Zip -DestinationPath $tmp
Copy-Item -Path "$tmp\*" -Destination . -Recurse -Force
Remove-Item -Recurse -Force $tmp

$name = [IO.Path]::GetFileNameWithoutExtension($Zip)
Write-Host "Applied $name" -ForegroundColor Green

git add .
git commit -m "Apply $name"
if (-not $NoPush) { git push; Write-Host "Pushed. Vercel will redeploy in about 2 minutes." -ForegroundColor Green }
Write-Host "If this patch has a new .sql file in supabase\, paste it into the Supabase SQL Editor and run it." -ForegroundColor Yellow
