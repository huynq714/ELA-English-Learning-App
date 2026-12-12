param(
    [ValidateSet('Backend','Expo','Configure','Status','Stop')][string]$Mode = 'Status',
    [string]$LanIp
)
$ErrorActionPreference = 'Stop'
$demoRoot = Split-Path $PSScriptRoot -Parent
$demoState = Join-Path $demoRoot '.artifacts/docker-demo'
$demoSettings = Join-Path $demoState 'settings.clixml'
$demoProject = 'ela-demo-v2'
$compose = @('compose','--project-name',$demoProject,'--file',(Join-Path $demoRoot 'compose.yaml'))
Set-Location $demoRoot

function Get-DemoLanIp {
    if ($LanIp) { $candidate = $LanIp }
    else {
        $networks = @(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' })
        if ($networks.Count -ne 1) { throw 'Multiple networks/VPN detected. Add -LanIp with your Wi-Fi IPv4.' }
        $candidate = [string]$networks[0].IPv4Address.IPAddress
    }
    $parsed = $null
    if (-not [Net.IPAddress]::TryParse($candidate,[ref]$parsed) -or
        $parsed.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or
        $candidate -match '^(127\.|0\.)' -or $candidate -eq '10.0.2.2' -or
        -not (Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq $candidate)) {
        throw 'Use this computer''s real Wi-Fi IPv4 address.'
    }
    return $candidate
}
function Test-DemoDocker {
    try { & docker.exe info --format '{{.ServerVersion}}' *> $null; return $LASTEXITCODE -eq 0 }
    catch { return $false }
}
function Assert-DemoDocker {
    if (-not (Get-Command docker.exe -ErrorAction SilentlyContinue)) { throw 'Install/open Docker Desktop with Linux containers first.' }
    if (-not (Test-DemoDocker)) {
        Write-Host 'Starting Docker Desktop. Complete its first-time setup manually if prompted.'
        try { & docker.exe desktop start --detach; if ($LASTEXITCODE) { throw 'Desktop start failed' } }
        catch { throw 'Open Docker Desktop and wait for Engine running, then repeat the command.' }
        $deadline = (Get-Date).AddSeconds(90)
        while ((Get-Date) -lt $deadline -and -not (Test-DemoDocker)) { Start-Sleep -Seconds 2 }
        if (-not (Test-DemoDocker)) { throw 'Docker Engine is not ready. Check Docker Desktop/WSL; no database was reset.' }
    }
    $kind = & docker.exe info --format '{{.OSType}}'
    if ($LASTEXITCODE -or ($kind -join '').Trim() -ne 'linux') { throw 'Switch Docker Desktop to Linux containers.' }
    & docker.exe compose version
    if ($LASTEXITCODE) { throw 'Docker Compose is required (current Docker Desktop includes it).' }
}
function New-DemoSecret {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes); return ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force }
    finally { $rng.Dispose(); [Array]::Clear($bytes,0,$bytes.Length) }
}
function Get-DemoPlain([Security.SecureString]$Value) { return [Net.NetworkCredential]::new('',$Value).Password }
function Get-DemoConfiguration([bool]$Configure) {
    $existing = Test-Path -LiteralPath $demoSettings
    if ($existing) {
        try { $settings = Import-Clixml -LiteralPath $demoSettings; $null = Get-DemoPlain $settings.DbPassword; $null = Get-DemoPlain $settings.JwtSecret }
        catch { throw 'Cannot decrypt local settings. Use the same Windows account; do not delete the settings or reset the database.' }
    } else {
        # New random credentials may only initialize a NEW, dedicated volume.
        $volumes = @(& docker.exe volume ls --format '{{.Name}}')
        if ($LASTEXITCODE) { throw 'Cannot inspect Docker volumes safely.' }
        if ($volumes -contains ($demoProject+'_postgres_data')) {
            throw 'Demo database exists but its encrypted settings are missing. Restore settings.clixml; credentials were not regenerated.'
        }
        $settings = [pscustomobject]@{Version=1;DbName='ela_demo';DbUser='ela_demo';DbPassword=(New-DemoSecret);JwtSecret=(New-DemoSecret);MailUsername=$null;MailPassword=$null;Gemini=$null;Chivox=$null}
    }
    if (-not $existing -or $Configure) {
        foreach ($item in @(
            @('MailUsername','MAIL_USERNAME','mail-local/username.dpapi','Gmail sender address for OTP'),
            @('MailPassword','MAIL_APP_PASSWORD','mail-local/app-password.dpapi','Gmail App Password (not the Gmail login password)'),
            @('Gemini','GEMINI_API_KEY','gemini-local/api-key.dpapi','Gemini API key'),
            @('Chivox','CHIVOX_API_KEY','chivox-local/api-key.dpapi','Chivox API key'))) {
            $property=$item[0];$old=$settings.$property
            if (-not $Configure -or -not $old) {
                $envValue=[Environment]::GetEnvironmentVariable($item[1],'Process')
                if (-not [string]::IsNullOrWhiteSpace($envValue)) { $old=ConvertTo-SecureString $envValue -AsPlainText -Force }
                elseif (Test-Path -LiteralPath (Join-Path $demoRoot ('.artifacts/'+$item[2]))) {
                    try { $old=ConvertTo-SecureString ([IO.File]::ReadAllText((Join-Path $demoRoot ('.artifacts/'+$item[2]))).Trim()) }
                    catch { $old=$null }
                }
                $envValue=$null
            }
            if ($Configure -or -not $old) {
                $suffix=if($old){' (hidden; Enter keeps saved value)'}else{' (hidden)'}
                $inputValue=Read-Host ($item[3]+$suffix) -AsSecureString
                if ($inputValue.Length) { $old=$inputValue }
                else { $inputValue.Dispose() }
            }
            if (-not $old -or [string]::IsNullOrWhiteSpace((Get-DemoPlain $old))) { throw "Missing $($item[3]). No fake credential was created." }
            $settings.$property=$old
        }
        New-Item -ItemType Directory -Force $demoState | Out-Null
        if ($existing) { Copy-Item -LiteralPath $demoSettings -Destination ($demoSettings+'.previous') }
        $settings | Export-Clixml -LiteralPath $demoSettings
        Write-Host 'Settings saved with Windows user-bound encryption in Git-ignored .artifacts. No key/password printed.'
    }
    return $settings
}
function Set-DemoEnvironment($Settings,[string]$Ip) {
    $env:POSTGRES_DB=$Settings.DbName
    $env:POSTGRES_USER=$Settings.DbUser
    $env:POSTGRES_PASSWORD=Get-DemoPlain $Settings.DbPassword
    $env:AUTH_JWT_SECRET=Get-DemoPlain $Settings.JwtSecret
    $env:MAIL_USERNAME=(Get-DemoPlain $Settings.MailUsername).Trim()
    $env:MAIL_APP_PASSWORD=(Get-DemoPlain $Settings.MailPassword) -replace '\s',''
    $env:GEMINI_API_KEY=Get-DemoPlain $Settings.Gemini
    $env:CHIVOX_API_KEY=Get-DemoPlain $Settings.Chivox
    $env:POSTGRES_PORT='5433'
    $env:API_BIND_ADDRESS='0.0.0.0'
    $env:API_PORT='8080'
    $env:SPRING_PROFILES_ACTIVE='dev'
    $env:ELA_IPA_CHIVOX_ENABLED='true'
    $env:ELA_WEB_ALLOWED_ORIGINS="http://localhost:8081,http://127.0.0.1:8081,http://${Ip}:8081"
    if (-not $env:GEMINI_MODEL) { $env:GEMINI_MODEL='gemini-3.1-flash-lite' }
}

switch ($Mode) {
    'Backend' {
        Assert-DemoDocker
        $ip=Get-DemoLanIp
        foreach ($pair in @(@(8080,'backend'),@(5433,'db'))) {
            if (Get-NetTCPConnection -LocalPort $pair[0] -State Listen -ErrorAction SilentlyContinue) {
                $owned=@(& docker.exe ps -q --filter "label=com.docker.compose.project=$demoProject" --filter "label=com.docker.compose.service=$($pair[1])")
                if ($LASTEXITCODE -or -not ($owned -join '').Trim()) { throw "Port $($pair[0]) is used by another service. Stop that service yourself; nothing was killed." }
            }
        }
        $settings=Get-DemoConfiguration $false
        Set-DemoEnvironment $settings $ip
        & docker.exe @compose config --quiet
        if ($LASTEXITCODE) { throw 'Compose configuration failed; no containers started.' }
        Write-Host 'Building/starting PostgreSQL + Backend. The first run downloads Docker images and Java dependencies.'
        & docker.exe @compose up --build --wait --wait-timeout 240
        if ($LASTEXITCODE) { throw 'Docker startup failed. Run -Mode Status and inspect Docker Desktop logs; no automatic reset or retry was performed.' }
        $health=Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 8
        if ($health.status -ne 'UP') { throw 'Backend has not passed the real HTTP health check.' }
        Write-Host "Backend UP: http://${ip}:8080. Open a SECOND terminal and run this script with -Mode Expo."
        Write-Host 'The new demo DB has six Decks and 90 words. Register your ELA account in the app; no default app password exists.'
        Write-Host 'Ctrl+C stops log viewing only. Use -Mode Stop to stop demo containers without deleting data.'
        & docker.exe @compose logs --follow --tail 30 backend
    }
    'Configure' {
        Assert-DemoDocker
        $null=Get-DemoConfiguration $true
        Write-Host 'Configuration updated. Restart with -Mode Backend; DB password and JWT were preserved.'
    }
    'Expo' {
        if (-not (Get-Command node.exe -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'Install Node.js LTS before running Expo.' }
        $health=Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 5
        if ($health.status -ne 'UP') { throw 'Start Backend in the first terminal and wait for UP.' }
        $lock=Join-Path $demoRoot 'package-lock.json';$hash=(Get-FileHash -LiteralPath $lock -Algorithm SHA256).Hash
        $marker=Join-Path $demoState 'npm-lock.sha256'
        $saved=if(Test-Path -LiteralPath $marker){([IO.File]::ReadAllText($marker)).Trim()}else{''}
        if (-not (Test-Path -LiteralPath 'node_modules/expo/package.json') -or $hash -ne $saved) {
            & npm.cmd ci --no-audit --no-fund
            if ($LASTEXITCODE) { throw 'Frontend dependency installation failed. No automatic retry was performed.' }
            New-Item -ItemType Directory -Force $demoState | Out-Null
            [IO.File]::WriteAllText($marker,$hash)
        }
        if (-not $env:ANDROID_HOME -and (Test-Path -LiteralPath (Join-Path $env:LOCALAPPDATA 'Android/Sdk'))) { $env:ANDROID_HOME=Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
        $arguments=@{Mode='Expo'};if($LanIp){$arguments.LanIp=$LanIp}
        & (Join-Path $demoRoot 'scripts/start-redesign.ps1') @arguments
        exit $LASTEXITCODE
    }
    'Status' {
        Assert-DemoDocker
        & docker.exe ps --all --filter "label=com.docker.compose.project=$demoProject" --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
        try { $health=Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 5; Write-Host "Backend health: $($health.status)" }
        catch { Write-Host 'Backend health: unavailable' }
    }
    'Stop' {
        Assert-DemoDocker
        if (-not (Test-Path -LiteralPath $demoSettings)) { throw 'Encrypted demo settings are missing; no volume was removed.' }
        Set-DemoEnvironment (Get-DemoConfiguration $false) '127.0.0.1'
        & docker.exe @compose stop
        if ($LASTEXITCODE) { throw 'Could not stop demo containers.' }
        Write-Host 'Demo containers stopped. Database volume and encrypted settings kept.'
    }
}
