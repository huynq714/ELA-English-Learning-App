param(
    [ValidateSet('Database', 'Backend', 'Expo', 'Android', 'OpenAndroid', 'Status', 'All')]
    [string]$Mode = 'Status',
    [string]$LanIp,
    [string]$AvdName = 'Medium_Phone',
    [string]$PostgresBin
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$state = Join-Path $projectRoot '.artifacts/windows-local'
Set-Location $projectRoot
if (-not $PostgresBin) {
    $PostgresBin = Join-Path $projectRoot '.artifacts/windows-setup/postgresql18/bin'
}
$sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android/Sdk' }

function Get-LocalLanIp {
    if ($LanIp) { $candidate = $LanIp }
    else {
        $networks = @(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' })
        if ($networks.Count -ne 1) { throw 'Supply -LanIp with the active Wi-Fi IPv4 address.' }
        $candidate = [string]$networks[0].IPv4Address.IPAddress
    }
    $parsed = $null
    if (-not [Net.IPAddress]::TryParse($candidate, [ref]$parsed) -or
        $parsed.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or
        $candidate -match '^(127\.|0\.)' -or $candidate -eq '10.0.2.2') {
        throw 'Supply the real Windows LAN IPv4 address.'
    }
    if (-not (Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq $candidate)) {
        throw 'The requested LAN address does not belong to this computer.'
    }
    return $candidate
}

function Assert-FreePort([int]$Port) {
    if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) {
        throw "Port $Port is occupied. Inspect the existing process before starting another server."
    }
}

function Start-LocalChild([string]$ChildMode) {
    New-Item -ItemType Directory -Force $state | Out-Null
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $arguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
        ('"{0}"' -f $PSCommandPath), '-Mode', $ChildMode,
        '-PostgresBin', ('"{0}"' -f $PostgresBin))
    if ($LanIp) { $arguments += @('-LanIp', $LanIp) }
    if ($ChildMode -eq 'Android') { $arguments += @('-AvdName', ('"{0}"' -f $AvdName)) }
    $process = Start-Process powershell.exe -ArgumentList $arguments -WorkingDirectory $projectRoot `
        -WindowStyle Hidden -RedirectStandardOutput (Join-Path $state "$ChildMode-$stamp.out.log") `
        -RedirectStandardError (Join-Path $state "$ChildMode-$stamp.err.log") -PassThru
    Write-Output "$ChildMode launcher PID=$($process.Id); logs: $state"
}

switch ($Mode) {
    'Database' {
        $postgres = Join-Path $PostgresBin 'postgres.exe'
        if (-not (Test-Path -LiteralPath $postgres)) { throw "PostgreSQL 18 binaries missing: $PostgresBin" }
        $version = & $postgres --version
        if ($LASTEXITCODE -or $version -notmatch 'PostgreSQL\) 18\.') { throw 'ELA requires PostgreSQL 18 (pg_unicode_fast).' }
        & (Join-Path $projectRoot 'docs/week5-testing/scripts/prepare-environment.ps1') `
            -PostgresBin $PostgresBin -StateDirectory $state
    }
    'Backend' {
        Assert-FreePort 8080
        $jar = Join-Path $projectRoot 'backend/target/english-learning-api-0.0.1-SNAPSHOT.jar'
        if (-not (Test-Path -LiteralPath $jar)) { throw 'Run mvn.cmd -f backend/pom.xml -DskipTests package first.' }
        $secrets = Import-Clixml -LiteralPath (Join-Path $state 'secrets.clixml')
        $env:DB_USERNAME = 'ela_week5'
        $env:DB_PASSWORD = [Net.NetworkCredential]::new('', $secrets.DbPassword).Password
        $env:AUTH_JWT_SECRET = [Net.NetworkCredential]::new('', $secrets.JwtSecret).Password
        $env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://127.0.0.1:55436/english_learning_fsrs_test'
        $env:SERVER_ADDRESS = '0.0.0.0'
        $env:SERVER_PORT = '8080'
        $env:SPRING_PROFILES_ACTIVE = 'dev'
        $env:ELA_IPA_CHIVOX_ENABLED = 'true'
        $ip = Get-LocalLanIp
        $env:ELA_WEB_ALLOWED_ORIGINS = "http://localhost:8081,http://127.0.0.1:8081,http://${ip}:8081"
        foreach ($service in @(@('GEMINI_API_KEY', 'gemini-local', 'api-key.dpapi'),
            @('CHIVOX_API_KEY', 'chivox-local', 'api-key.dpapi'),
            @('MAIL_USERNAME', 'mail-local', 'username.dpapi'),
            @('MAIL_APP_PASSWORD', 'mail-local', 'app-password.dpapi'))) {
            $name = $service[0]
            if (-not [Environment]::GetEnvironmentVariable($name, 'Process')) {
                $encryptedPath = Join-Path $projectRoot ".artifacts/$($service[1])/$($service[2])"
                if (Test-Path -LiteralPath $encryptedPath) {
                    $secure = ConvertTo-SecureString ([IO.File]::ReadAllText($encryptedPath).Trim())
                    try { [Environment]::SetEnvironmentVariable($name, [Net.NetworkCredential]::new('', $secure).Password, 'Process') }
                    finally { $secure.Dispose() }
                }
            }
            Write-Output "$name configured=$([bool][Environment]::GetEnvironmentVariable($name, 'Process'))"
        }
        $ffmpegBin = Join-Path $projectRoot '.artifacts/windows-setup/ffmpeg/bin'
        if (Test-Path -LiteralPath $ffmpegBin) { $env:PATH = "$ffmpegBin;$env:PATH" }
        try { & java.exe -Xms64m -Xmx384m -XX:MaxMetaspaceSize=256m -XX:ActiveProcessorCount=2 -jar $jar }
        finally { Remove-Item Env:DB_PASSWORD, Env:AUTH_JWT_SECRET, Env:GEMINI_API_KEY, Env:CHIVOX_API_KEY,
            Env:MAIL_USERNAME, Env:MAIL_APP_PASSWORD -ErrorAction SilentlyContinue }
        exit $LASTEXITCODE
    }
    'Expo' {
        Assert-FreePort 8081
        $ip = Get-LocalLanIp
        $env:ANDROID_HOME = $sdk
        $env:ANDROID_SDK_ROOT = $sdk
        $env:PATH = "$(Join-Path $sdk 'platform-tools');$env:PATH"
        $env:EXPO_PUBLIC_API_BASE_URL = "http://${ip}:8080"
        $env:EXPO_PUBLIC_IPA_CONTRAST_DEMO = '1'
        $env:EXPO_PUBLIC_IPA_SCORING_PROVIDER = 'chivox'
        $env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
        Write-Output "Frontend: http://${ip}:8081; API: $env:EXPO_PUBLIC_API_BASE_URL"
        & npx.cmd expo start --go --lan --port 8081 --max-workers 1
        exit $LASTEXITCODE
    }
    'Android' {
        $adb = Join-Path $sdk 'platform-tools/adb.exe'
        $emulator = Join-Path $sdk 'emulator/emulator.exe'
        if (-not (Test-Path -LiteralPath $emulator)) { throw "Android Emulator missing: $sdk" }
        $devices = & $adb devices
        if ($devices -match '^emulator-\d+\s+device') { Write-Output 'An Android Emulator is already connected.'; break }
        $avds = @(& $emulator -list-avds)
        if ($AvdName -notin $avds) { throw "AVD $AvdName not found. Available: $($avds -join ', ')" }
        $env:ANDROID_HOME = $sdk
        $env:ANDROID_SDK_ROOT = $sdk
        & $emulator -avd $AvdName -memory 2048 -cores 2 -gpu software -feature -Vulkan -no-snapshot -no-boot-anim
        exit $LASTEXITCODE
    }
    'OpenAndroid' {
        $adb = Join-Path $sdk 'platform-tools/adb.exe'
        if (-not (Test-Path -LiteralPath $adb)) { throw "ADB missing: $sdk" }
        $devices = @(& $adb devices)
        $emulators = @($devices | Where-Object { $_ -match '^emulator-\d+\s+device' })
        if ($emulators.Count -ne 1) { throw 'Start one Android Emulator and wait until adb devices reports device.' }
        $serial = ($emulators[0] -split '\s+')[0]
        $booted = & $adb -s $serial shell getprop sys.boot_completed
        if (($booted -join '').Trim() -ne '1') { throw 'Android is still booting. Wait for its home screen before opening ELA.' }
        $installed = & $adb -s $serial shell pm path host.exp.exponent
        if (-not $installed) { throw 'Install Expo Go for SDK 58 in the emulator first.' }
        # Compile the first native bundle on Windows before Expo Go requests it.
        # This avoids a client download timeout during a cold Metro build.
        $manifest = Invoke-RestMethod 'http://127.0.0.1:8081' -TimeoutSec 30 `
            -Headers @{ 'expo-platform' = 'android'; Accept = 'application/expo+json' }
        $bundleUri = [UriBuilder]::new([string]$manifest.launchAsset.url)
        if ($bundleUri.Scheme -ne 'http' -or $bundleUri.Port -ne 8081) { throw 'Unexpected Metro bundle URL.' }
        $bundleUri.Host = '127.0.0.1'
        New-Item -ItemType Directory -Force $state | Out-Null
        Invoke-WebRequest -UseBasicParsing -Uri $bundleUri.Uri -TimeoutSec 180 `
            -OutFile (Join-Path $state 'android-warmup.bundle')
        $ip = Get-LocalLanIp
        & $adb -s $serial shell am start -a android.intent.action.VIEW -d "exp://${ip}:8081"
        exit $LASTEXITCODE
    }
    'All' {
        $LanIp = Get-LocalLanIp
        & $PSCommandPath -Mode Database -PostgresBin $PostgresBin
        if (-not (Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue)) { Start-LocalChild Backend }
        if (-not (Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue)) { Start-LocalChild Expo }
        Write-Output 'Servers are starting; use -Mode Status to check health. Android: -Mode Android.'
    }
    'Status' {
        foreach ($port in 5432, 55436, 8080, 8081) {
            Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
                Select-Object LocalAddress, LocalPort, OwningProcess | Format-Table -AutoSize
        }
        try { Invoke-RestMethod 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 5 | ConvertTo-Json -Compress }
        catch { Write-Output 'Backend is not ready.' }
        if (Test-Path -LiteralPath (Join-Path $sdk 'platform-tools/adb.exe')) { & (Join-Path $sdk 'platform-tools/adb.exe') devices -l }
    }
}
