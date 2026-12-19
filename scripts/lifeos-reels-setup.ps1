# Run on your Windows PC. No Instagram credentials are passed on the command line.
param([switch]$Run,[switch]$DryRun)
$ErrorActionPreference = "Stop"
$Root = Join-Path $env:LOCALAPPDATA "LifeOS-Reels"
$Upstream = Join-Path $Root "upstream"
$Research = Join-Path $Root "research"
$Config = Join-Path $Research "config.json"
$Secret = Join-Path $Root "import-key.xml"
$LocalScript = Join-Path $Root "lifeos-reels-sync.py"
$Pinned = "7c4dae70538ba40ac5f4378ac3ec2538f1cd185b"
if (-not $Run) {
  if ((Read-Host "Install pinned third-party Instagram collector and local Whisper dependencies? (y/N)") -ne "y") { return }
  foreach ($cmd in @("git","python","ffmpeg","ffprobe")) {
    if (!(Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "$cmd is missing. Install it from its official source, reopen PowerShell, and retry." }
  }
  New-Item -ItemType Directory -Force $Root | Out-Null
  if (!(Test-Path $Upstream)) { git clone https://github.com/kb114/instagram-saved-reels.git $Upstream; if ($LASTEXITCODE) { throw "Clone failed" } }
  git -C $Upstream checkout --detach $Pinned
  if ($LASTEXITCODE -or (git -C $Upstream rev-parse HEAD) -ne $Pinned) { throw "Pinned source unavailable" }
  Copy-Item (Join-Path $PSScriptRoot "lifeos-reels-sync.py") $LocalScript -Force
  Copy-Item $PSCommandPath (Join-Path $Root "lifeos-reels-setup.ps1") -Force
  python (Join-Path $Upstream "scripts\onboard.py") --research-root $Research
  if ($LASTEXITCODE -or !(Test-Path $Config)) { throw "Onboarding incomplete" }
  Write-Host "Choose a dedicated collection. The next step sends ONLY that collection's caption/transcript text to your private LifeOS account."
  if ((Read-Host "Allow selected collection text import? (y/N)") -ne "y") { return }
  $Secure = Read-Host "LifeOS Intelligence > Reel research > import key" -AsSecureString
  $Secure | Export-Clixml $Secret
  Write-Host "Setup saved. Run the installed script with -Run -DryRun first."
  return
}
if (!(Test-Path $Config) -or !(Test-Path $LocalScript)) { throw "Run setup first" }
if ($DryRun) {
  python $LocalScript --upstream $Upstream --config $Config --dry-run
  exit $LASTEXITCODE
}
if (!(Test-Path $Secret)) { throw "No import key configured" }
$Secure = Import-Clixml $Secret
$env:LIFEOS_REEL_IMPORT_KEY = [System.Net.NetworkCredential]::new("",$Secure).Password
try { python $LocalScript --upstream $Upstream --config $Config; if ($LASTEXITCODE) { throw "Sync failed" } }
finally { Remove-Item Env:LIFEOS_REEL_IMPORT_KEY -ErrorAction SilentlyContinue }
