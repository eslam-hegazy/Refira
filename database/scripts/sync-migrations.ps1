# Syncs SQL migrations from database/migrations/ into backend/src/main/resources/db/migration/
# so Railway Docker builds (Root Directory: backend) stay 100% self-contained.
$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$src = Join-Path $repoRoot 'database\migrations'
$dst = Join-Path $repoRoot 'backend\src\main\resources\db\migration'

Copy-Item "$src\*.sql" $dst -Force
Write-Host "Synced $( (Get-ChildItem "$src\*.sql").Count ) Flyway migrations to $dst" -ForegroundColor Green
