param(
    [ValidateSet('Backend','Expo','Status')][string]$Mode = 'Status',
    [string]$LanIp,
    [string]$Database = 'english_learning_db',
    [ValidateRange(1,65535)][int]$DbPort = 5432
)

$ErrorActionPreference = 'Stop'
$redesignRoot = Split-Path $PSScriptRoot -Parent
Set-Location $redesignRoot

function Read-RedesignSecret([string]$Prompt) {
    $secret = Read-Host $Prompt -AsSecureString
    try { return [Net.NetworkCredential]::new('', $secret).Password }
    finally { $secret.Dispose() }
}

function Get-RedesignLanIp {
    if ($LanIp) { $candidate = $LanIp }
    else {
        $connections = @(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' })
        if ($connections.Count -ne 1) { throw 'Supply -LanIp with the current Wi-Fi IPv4 address.' }
        $candidate = [string]$connections[0].IPv4Address.IPAddress
    }
    $parsed = $null
    if (-not [Net.IPAddress]::TryParse($candidate, [ref]$parsed) -or
        $parsed.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or
        $candidate -match '^(127\.|0\.)' -or $candidate -eq '10.0.2.2' -or
        -not (Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq $candidate)) {
        throw 'Use the actual Wi-Fi IPv4 belonging to this computer.'
    }
    return $candidate
}

function Assert-RedesignPortFree([int]$Port) {
    if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $Port is occupied. Stop your previous server with Ctrl+C before starting another one."
    }
}

function Import-RedesignSetting([string]$Name, [string]$RelativePath, [string]$Prompt, [bool]$Hidden = $true) {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($Name, 'Process'))) {
        $path = Join-Path $redesignRoot $RelativePath
        if (Test-Path -LiteralPath $path) {
            try {
                $encrypted = ConvertTo-SecureString ([IO.File]::ReadAllText($path).Trim())
                try { $value = [Net.NetworkCredential]::new('', $encrypted).Password }
                finally { $encrypted.Dispose() }
            } catch { throw "$Name could not be decrypted for this Windows account. Set the process variable or use scripts/set-local-service.ps1 to replace that setting." }
        } else {
            $value = if ($Hidden) { Read-RedesignSecret $Prompt } else { Read-Host $Prompt }
        }
        if ([string]::IsNullOrWhiteSpace($value)) { throw "$Name is required. No replacement or mock value was supplied." }
        [Environment]::SetEnvironmentVariable($Name, $value, 'Process')
        $value = $null
    }
}

switch ($Mode) {
    'Backend' {
        Assert-RedesignPortFree 8080
        $ip = Get-RedesignLanIp
        if ($Database -notmatch '^[A-Za-z0-9_-]+$') { throw 'Supply the existing PostgreSQL database name with -Database.' }
        foreach ($command in @('java.exe','mvn.cmd','ffmpeg.exe','ffprobe.exe')) {
            if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "Missing $command on PATH." }
        }
        if (-not $env:DB_USERNAME) { $env:DB_USERNAME = Read-Host 'Existing PostgreSQL username (not your ELA login)' }
        $env:DB_USERNAME = $env:DB_USERNAME.Trim()
        if ([string]::IsNullOrWhiteSpace($env:DB_USERNAME) -or $env:DB_USERNAME -match '[\\\r\n]') { throw 'Enter only the existing PostgreSQL role name.' }
        if (-not $env:DB_PASSWORD) { $env:DB_PASSWORD = Read-RedesignSecret 'Existing PostgreSQL password (hidden)' }
        if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) { throw 'DB_PASSWORD is required.' }

        # Persist only the local JWT signing key so restarting this launcher does not
        # unnecessarily invalidate existing sessions. No database is created or changed.
        $jwtPath = Join-Path $redesignRoot '.artifacts/local-launch/auth-jwt.dpapi'
        if (-not $env:AUTH_JWT_SECRET) {
            if (Test-Path -LiteralPath $jwtPath) {
                Import-RedesignSetting 'AUTH_JWT_SECRET' '.artifacts/local-launch/auth-jwt.dpapi' 'JWT secret (hidden)'
            } else {
                $bytes = New-Object byte[] 32
                $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
                try { $rng.GetBytes($bytes); $env:AUTH_JWT_SECRET = [Convert]::ToBase64String($bytes) }
                finally { $rng.Dispose(); [Array]::Clear($bytes, 0, $bytes.Length) }
                Write-Host 'Created a local JWT signing key. Sign in again in Expo once.'
            }
        }
        if (-not (Test-Path -LiteralPath $jwtPath)) {
            New-Item -ItemType Directory -Force (Split-Path $jwtPath) | Out-Null
            $secureJwt = ConvertTo-SecureString $env:AUTH_JWT_SECRET -AsPlainText -Force
            try { [IO.File]::WriteAllText($jwtPath, (ConvertFrom-SecureString $secureJwt)) }
            finally { $secureJwt.Dispose() }
        }
        Import-RedesignSetting 'MAIL_USERNAME' '.artifacts/mail-local/username.dpapi' 'Gmail sender address for OTP' $false
        Import-RedesignSetting 'MAIL_APP_PASSWORD' '.artifacts/mail-local/app-password.dpapi' 'Gmail App Password (hidden; not your Gmail login password)'
        $env:MAIL_APP_PASSWORD = $env:MAIL_APP_PASSWORD -replace '\s', ''
        Import-RedesignSetting 'GEMINI_API_KEY' '.artifacts/gemini-local/api-key.dpapi' 'Gemini API key (hidden)'
        Import-RedesignSetting 'CHIVOX_API_KEY' '.artifacts/chivox-local/api-key.dpapi' 'Chivox API key (hidden)'
        $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$DbPort/$Database"
        $env:SPRING_PROFILES_ACTIVE = 'dev'
        $env:SPRING_JPA_HIBERNATE_DDL_AUTO = 'validate'
        $env:ELA_IPA_CHIVOX_ENABLED = 'true'
        $env:ELA_IPA_CONTRAST_ENABLED = 'false'
        $env:SERVER_ADDRESS = '0.0.0.0'
        $env:SERVER_PORT = '8080'
        $env:ELA_WEB_ALLOWED_ORIGINS = "http://localhost:8081,http://127.0.0.1:8081,http://${ip}:8081"
        if (-not $env:GEMINI_MODEL) { $env:GEMINI_MODEL = 'gemini-3.1-flash-lite' }
        Write-Host "Backend: http://${ip}:8080; OTP + Gemini + Chivox. Existing database only; no migration or seed."
        Write-Host 'Google/Apple sign-in remains a demo; no Google OAuth credential is requested.'
        Set-Location (Join-Path $redesignRoot 'backend')
        & mvn.cmd '-Dspring-boot.run.jvmArguments=-Xms64m -Xmx384m -XX:MaxMetaspaceSize=256m -XX:ActiveProcessorCount=2' spring-boot:run
        exit $LASTEXITCODE
    }
    'Expo' {
        Assert-RedesignPortFree 8081
        $ip = Get-RedesignLanIp
        if (-not (Test-Path -LiteralPath 'node_modules/expo/package.json')) { throw 'Install frontend dependencies with npm.cmd ci first.' }
        $health = Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 5
        if ($health.status -ne 'UP') { throw 'Start Backend and wait for health UP first.' }
        if (-not $env:ANDROID_HOME -and (Test-Path -LiteralPath 'D:\Android\Sdk')) { $env:ANDROID_HOME = 'D:\Android\Sdk' }
        if ($env:ANDROID_HOME) {
            $env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
            $env:PATH = "$(Join-Path $env:ANDROID_HOME 'platform-tools');$(Join-Path $env:ANDROID_HOME 'emulator');$env:PATH"
        }
        if (-not $env:ANDROID_AVD_HOME -and (Test-Path -LiteralPath 'D:\Android\Avd')) { $env:ANDROID_AVD_HOME = 'D:\Android\Avd' }
        $env:EXPO_PUBLIC_API_BASE_URL = "http://${ip}:8080"
        $env:EXPO_PUBLIC_IPA_CONTRAST_DEMO = '1'
        $env:EXPO_PUBLIC_IPA_SCORING_PROVIDER = 'chivox'
        $env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
        Write-Host "Shared iPhone/Android API: $env:EXPO_PUBLIC_API_BASE_URL"
        Write-Host 'Scan the QR on iPhone. Press a to open a connected Android emulator.'
        & npx.cmd --no-install expo start --go --lan --clear --port 8081 --max-workers 1
        exit $LASTEXITCODE
    }
    'Status' {
        foreach ($port in @($DbPort,8080,8081)) {
            Write-Host "Port ${port}: listening=$([bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue))"
        }
        Write-Host "LAN IPv4: $(Get-RedesignLanIp)"
        try { $health = Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 3; Write-Host "Backend health: $($health.status)" }
        catch { Write-Host 'Backend health: unavailable' }
    }
}
