# Starts the local MySQL 8.0.46 Server on port 3306 if not already listening.
$listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
    Write-Host "MySQL 8 is already running on port 3306." -ForegroundColor Green
    exit 0
}

$base = "$env:USERPROFILE\MySQL\mysql-8.0.46-winx64"
$mysqld = "$base\bin\mysqld.exe"
$ini = "$base\my.ini"

if (-not (Test-Path $mysqld)) {
    Write-Error "MySQL 8 binary not found at $mysqld. Please install or extract MySQL 8.0 first."
    exit 1
}

Write-Host "Starting MySQL 8.0.46 Server on port 3306..." -ForegroundColor Cyan
Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$ini`"" -WindowStyle Minimized
Start-Sleep -Seconds 2

if (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "MySQL 8 is ready on 127.0.0.1:3306 (schema: refira)." -ForegroundColor Green
} else {
    Write-Warning "MySQL 8 is still starting up. Wait a moment and retry."
}
