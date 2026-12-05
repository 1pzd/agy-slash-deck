# One-line Windows installer for SlashDeck (agy-slash-deck)
# Usage: irm https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.ps1 | iex

$ErrorActionPreference = 'Stop'
$Repo = '1pzd/agy-slash-deck'
$PluginsDir = Join-Path $env:USERPROFILE '.gemini\config\plugins'
$TargetDir = Join-Path $PluginsDir 'agy-slash-deck'
$TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("slashdeck-install-" + [System.Guid]::NewGuid().ToString('N'))

New-Item -ItemType Directory -Force -Path $PluginsDir | Out-Null
New-Item -ItemType Directory -Force -Path $TempDir | Out-Null

try {
  $ZipPath = Join-Path $TempDir 'slashdeck.zip'
  $ReleaseUrl = "https://github.com/$Repo/releases/latest/download/agy-slash-deck-plugin.zip"
  $FallbackUrl = "https://github.com/$Repo/archive/refs/heads/main.zip"

  Write-Host "[SlashDeck] Downloading package..." -ForegroundColor Cyan
  try {
    Invoke-WebRequest -Uri $ReleaseUrl -OutFile $ZipPath -UseBasicParsing
  } catch {
    Write-Host "[SlashDeck] Release asset not found, falling back to main branch archive..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $FallbackUrl -OutFile $ZipPath -UseBasicParsing
  }

  $ExtractDir = Join-Path $TempDir 'extract'
  Expand-Archive -Path $ZipPath -DestinationPath $ExtractDir -Force

  $PluginRoot = Get-ChildItem -Path $ExtractDir -Recurse -Filter 'plugin.json' | Select-Object -First 1
  if (-not $PluginRoot) {
    throw 'Could not locate plugin.json inside downloaded archive.'
  }

  $SourceRoot = $PluginRoot.DirectoryName
  New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
  Copy-Item -Path (Join-Path $SourceRoot '*') -Destination $TargetDir -Recurse -Force

  Write-Host "[SlashDeck] Installed successfully to: $TargetDir" -ForegroundColor Green
  Write-Host "[SlashDeck] Open Antigravity -> Customizations -> Plugins (or toggle SlashDeck if already running)." -ForegroundColor Gray
} finally {
  Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
}
