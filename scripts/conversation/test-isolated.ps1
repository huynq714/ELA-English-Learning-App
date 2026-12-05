param([string]$PgBin='C:\Program Files\PostgreSQL\18\bin',[switch]$KeepPostgres)
$ErrorActionPreference='Stop'
$aiRoot=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $aiRoot
$aiDir=Join-Path $aiRoot '.artifacts/ai-conversation-test-pg'
$aiData=Join-Path $aiDir 'data'
$aiLog=Join-Path $aiRoot '.artifacts/ai-conversation-source'
New-Item -ItemType Directory -Force $aiLog,$aiDir | Out-Null
$aiStarted=$false
$aiPreviousJdbc=$env:ELA_AI_TEST_JDBC
$aiPreviousMaven=$env:MAVEN_OPTS
try {
    if(-not (Test-Path -LiteralPath (Join-Path $aiData 'PG_VERSION'))){
        & (Join-Path $PgBin 'initdb.exe') -D $aiData -U ela_ai_test --auth=trust --encoding=UTF8 --locale=C *> (Join-Path $aiLog 'initdb.log')
        if($LASTEXITCODE -ne 0){throw 'Cannot initialize private PostgreSQL fixture cluster; existing files preserved.'}
    }
    & (Join-Path $PgBin 'pg_ctl.exe') -D $aiData status *> $null
    if($LASTEXITCODE -ne 0){
        if(Get-NetTCPConnection -LocalPort 55439 -State Listen -ErrorAction SilentlyContinue){throw 'Port55439 occupied by another process; refusing to reuse it.'}
        & (Join-Path $PgBin 'pg_ctl.exe') -D $aiData -l (Join-Path $aiDir 'server.log') -o '-p 55439 -h 127.0.0.1' -w start
        if($LASTEXITCODE -ne 0){throw 'Cannot start private PostgreSQL fixture cluster.'}
        $aiStarted=$true
    }
    $aiActualDir=& (Join-Path $PgBin 'psql.exe') -h 127.0.0.1 -p 55439 -U ela_ai_test -d postgres -At -c "SHOW data_directory"
    if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath(($aiActualDir -join '').Trim()).TrimEnd('\','/') -ine [IO.Path]::GetFullPath($aiData).TrimEnd('\','/')){
        throw 'PostgreSQL fixture data_directory mismatch; refusing any schema write.'
    }
    $aiTable=& (Join-Path $PgBin 'psql.exe') -h 127.0.0.1 -p 55439 -U ela_ai_test -d postgres -At -c "SELECT to_regclass('public.users')"
    if($LASTEXITCODE -ne 0){throw 'Cannot reach isolated fixture cluster.'}
    if([string]::IsNullOrWhiteSpace(($aiTable -join ''))){
        & (Join-Path $PgBin 'psql.exe') -h 127.0.0.1 -p 55439 -U ela_ai_test -d postgres -v ON_ERROR_STOP=1 -f database/week3/schema.sql *> (Join-Path $aiLog 'schema.log')
        if($LASTEXITCODE -ne 0){throw 'Private schema setup failed. Development DB was not touched.'}
    }
    $env:ELA_AI_TEST_JDBC='jdbc:postgresql://127.0.0.1:55439/postgres'
    $env:MAVEN_OPTS='-Xms64m -Xmx384m'
    & mvn.cmd -q -f backend/pom.xml '-Dtest=ConversationTest,ConversationPostgresTest,ConversationAudioTest' '-DforkCount=0' test *> (Join-Path $aiLog 'tests-backend.log')
    if($LASTEXITCODE -ne 0){throw 'Backend/real PostgreSQL tests failed; inspect ignored tests-backend.log.'}
    & node --test scripts/conversation/test-contracts.mjs
    if($LASTEXITCODE -ne 0){throw 'Frontend conversation contract tests failed.'}
    Write-Host 'PASS: conversation rules + isolated real PostgreSQL + frontend contracts. AI provider is a test fixture here, not live Gemini or iPhone acceptance.'
} finally {
    $env:ELA_AI_TEST_JDBC=$aiPreviousJdbc
    $env:MAVEN_OPTS=$aiPreviousMaven
    if($aiStarted -and -not $KeepPostgres){& (Join-Path $PgBin 'pg_ctl.exe') -D $aiData -w stop}
}
