$ErrorActionPreference = 'Stop'
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $AppDir

$Url = 'http://127.0.0.1:3000'
$Port = 3000
$ElectronBin = Join-Path $AppDir 'node_modules\.bin\electron.cmd'

function Test-PortListening {
  param([int]$TargetPort)
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect('127.0.0.1', $TargetPort, $null, $null)
    $connected = $iar.AsyncWaitHandle.WaitOne(300, $false)
    if ($connected) {
      $client.EndConnect($iar)
      $client.Close()
      return $true
    }
    $client.Close()
    return $false
  } catch {
    return $false
  }
}

function Launch-DesktopApp {
  if (Test-Path $ElectronBin) {
    Start-Process -FilePath $ElectronBin -ArgumentList '.' -WorkingDirectory $AppDir -WindowStyle Hidden
    return
  }
  Start-Process $Url
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "[ERROR] Node.js is not installed. Please install Node.js 20+." -ForegroundColor Red
  exit 1
}

if (-not (Test-Path (Join-Path $AppDir 'node_modules'))) {
  npm install
  if ($LASTEXITCODE -ne 0) { exit 1 }
}

if (Test-PortListening -TargetPort $Port) {
  # Server is already running — just open/focus the Electron Desktop App window
  Launch-DesktopApp
  exit 0
}

# Start Next.js hot-reload dev server silently in the background
$serverProc = Start-Process -FilePath 'node.exe' -ArgumentList 'node_modules/next/dist/bin/next','dev','-H','0.0.0.0','-p','3000' -WorkingDirectory $AppDir -WindowStyle Hidden -PassThru

# Wait up to 30 seconds for server to become ready
for ($i = 0; $i -lt 60; $i++) {
  if (Test-PortListening -TargetPort $Port) {
    break
  }
  Start-Sleep -Milliseconds 500
}

# Launch native Electron Desktop App window (no browser!)
Launch-DesktopApp
