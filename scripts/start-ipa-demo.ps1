param(
    [ValidateSet('Backend','Engine','Expo','Status')][string]$Mode = 'Status',
    [string]$LanIp,
    [string]$Database = 'english_learning_db',
    [switch]$Chivox
)
$ErrorActionPreference = 'Stop'
$ipaRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ipaRoot

function Read-IpaSecret([string]$Prompt) {
    $inputSecret = Read-Host $Prompt -AsSecureString
    return [System.Net.NetworkCredential]::new('', $inputSecret).Password
}
function Get-IpaLanIp {
    if ($LanIp) { $candidate = $LanIp }
    else {
        $connections = @(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' })
        if ($connections.Count -ne 1) { throw 'Multiple/no active networks. Supply -LanIp with your Wi-Fi IPv4.' }
        $candidate = $connections[0].IPv4Address.IPAddress
    }
    $parsed = $null
    if (-not [System.Net.IPAddress]::TryParse($candidate, [ref]$parsed) -or
        $parsed.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork -or
        $candidate -like '127.*' -or $candidate -eq '0.0.0.0' -or $candidate -eq '10.0.2.2') {
        throw 'Use the actual Wi-Fi LAN IPv4, not localhost or emulator gateway.'
    }
    return $candidate
}

switch ($Mode) {
    'Backend' {
        $postgres = @(Get-Service '*postgres*')
        if ($postgres.Count -eq 1 -and $postgres[0].Status -ne 'Running') { Start-Service $postgres[0].Name }
        if (-not $env:DB_USERNAME) { $env:DB_USERNAME = Read-Host 'Existing PostgreSQL username' }
        $env:DB_USERNAME = $env:DB_USERNAME.Trim()
        if ([string]::IsNullOrWhiteSpace($env:DB_USERNAME) -or $env:DB_USERNAME -match '[\\\r\n]') {
            throw 'Invalid PostgreSQL username. Enter only the role name, e.g. postgres, without a trailing backslash or command formatting.'
        }
        if (-not $env:DB_PASSWORD) { $env:DB_PASSWORD = Read-IpaSecret 'PostgreSQL password (hidden)' }
        if (-not $env:AUTH_JWT_SECRET) {
            Write-Host 'AUTH_JWT_SECRET is absent. A new random local session key will be generated; sign in again in Expo.'
            $bytes = New-Object byte[] 32
            $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
            try { $rng.GetBytes($bytes); $env:AUTH_JWT_SECRET = [Convert]::ToBase64String($bytes) }
            finally { $rng.Dispose(); [Array]::Clear($bytes, 0, $bytes.Length) }
        }
        $env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:5432/$Database"
        $env:SPRING_PROFILES_ACTIVE = 'dev'
        $env:ELA_IPA_CONTRAST_ENABLED = 'true'
        if ($Chivox) {
            $ipaEncryptedKey=Join-Path $ipaRoot '.artifacts\chivox-local\api-key.dpapi'
            if (-not $env:CHIVOX_API_KEY -and (Test-Path -LiteralPath $ipaEncryptedKey)) {
                $ipaSecureKey=ConvertTo-SecureString ((Get-Content -LiteralPath $ipaEncryptedKey -Raw).Trim())
                try { $env:CHIVOX_API_KEY=[System.Net.NetworkCredential]::new('', $ipaSecureKey).Password }
                finally { $ipaSecureKey.Dispose() }
            }
            if (-not $env:CHIVOX_API_KEY) { $env:CHIVOX_API_KEY = Read-IpaSecret 'Chivox API key (hidden)' }
            if ([string]::IsNullOrWhiteSpace($env:CHIVOX_API_KEY)) { throw 'Chivox key is required for -Chivox mode.' }
            $env:ELA_IPA_CHIVOX_ENABLED = 'true'
            Write-Host 'Chivox trial endpoint enabled. Provider scores do not update progress or streak.'
        }
        $env:SERVER_ADDRESS = '0.0.0.0'
        $env:SERVER_PORT = '8080'
        Write-Host 'Starting IPA development backend on port 8080. Secrets stay in this process; no .env is written.'
        $ipaLogDirectory = Join-Path $ipaRoot '.artifacts\e2e-gop-review'
        New-Item -ItemType Directory -Force $ipaLogDirectory | Out-Null
        $ipaLog = Join-Path $ipaLogDirectory 'acceptance-backend.log'
        Write-Host "Backend log: $ipaLog"
        Set-Location (Join-Path $ipaRoot 'backend')
        $ipaPreviousErrorPreference = $ErrorActionPreference
        try {
            $ErrorActionPreference = 'Continue'
            & mvn.cmd spring-boot:run 2>&1 | Tee-Object -FilePath $ipaLog
            $ipaExit = $LASTEXITCODE
        } finally { $ErrorActionPreference = $ipaPreviousErrorPreference }
        exit $ipaExit
    }
    'Engine' {
        try {
            $health = Invoke-RestMethod 'http://127.0.0.1:8091/health' -TimeoutSec 3
            if ($health.status -eq 'UP' -and $health.mode -eq 'DEMO_EXPERIMENTAL') {
                Write-Host 'Experimental engine already UP on loopback 8091.'; exit 0
            }
            throw 'Unexpected service is listening on 8091.'
        } catch {
            if (Get-NetTCPConnection -LocalPort 8091 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 8091 is occupied; do not start duplicate inference.' }
        }
        $env:ELA_IPA_CONTRAST_DEMO = '1'
        & (Join-Path $ipaRoot '.artifacts/e2e-gop-venv/Scripts/python.exe') 'scripts/ipa/contrast_demo_service.py'
        exit $LASTEXITCODE
    }
    'Expo' {
        $ip = Get-IpaLanIp
        $env:EXPO_PUBLIC_API_BASE_URL = "http://${ip}:8080"
        $env:EXPO_PUBLIC_IPA_CONTRAST_DEMO = '1'
        $env:EXPO_PUBLIC_IPA_SCORING_PROVIDER = if($Chivox){'chivox'}else{'contrast'}
        $env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
        Write-Host "IPA demo LAN API: $env:EXPO_PUBLIC_API_BASE_URL"
        & npx.cmd expo start --go --lan --clear --port 8081 --max-workers 1
        exit $LASTEXITCODE
    }
    'Status' {
        foreach ($port in @(5432,8080,8091,8081)) {
            $listening = [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
            Write-Host "Port ${port}: listening=$listening"
        }
        foreach ($name in @('DB_USERNAME','DB_PASSWORD','AUTH_JWT_SECRET')) {
            Write-Host "${name}: configured=$([bool][Environment]::GetEnvironmentVariable($name))"
        }
        Write-Host "LAN IPv4: $(Get-IpaLanIp)"
    }
}
