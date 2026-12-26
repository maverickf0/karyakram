$ErrorActionPreference = 'Stop'
$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $AppDir

$Url = 'http://127.0.0.1:3000'
$Port = 3000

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

if (Test-PortListening -TargetPort $Port) {
  Write-Host "KaryaKram Suchi is already running at $Url"
  Start-Process $Url
  exit 0
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "[ERROR] Node.js is not installed. Please install Node.js 20+." -ForegroundColor Red
  Read-Host "Press Enter to close"
  exit 1
}

if (-not (Test-Path (Join-Path $AppDir 'node_modules'))) {
  Write-Host "Installing dependencies (first time only)..."
  npm install
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] npm install failed." -ForegroundColor Red
    Read-Host "Press Enter to close"
    exit 1
  }
}

if (-not (Test-Path (Join-Path $AppDir '.next'))) {
  Write-Host "Building app (first time only)..."
  npm run build
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] npm run build failed." -ForegroundColor Red
    Read-Host "Press Enter to close"
    exit 1
  }
}

Write-Host "Starting KaryaKram Suchi locally at $Url ..."
$serverProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run","start" -WorkingDirectory $AppDir -PassThru -NoNewWindow

# Wait up to 25 seconds for server to become ready
$ready = $false
for ($i = 0; $i -lt 50; $i++) {
  if (Test-PortListening -TargetPort $Port) {
    $ready = $true
    break
  }
  Start-Sleep -Milliseconds 500
}

if ($ready) {
  Write-Host "Ready! Opening browser at $Url"
  Start-Process $Url
} else {
  Write-Host "[WARN] Server is still starting. You can open $Url manually."
}

Write-Host "Keep this window minimized while using KaryaKram Suchi. Close it to stop the server."
if ($serverProc) {
  $serverProc.WaitForExit()
}
