param([switch]$PrepareOnly)
$ErrorActionPreference='Stop'
$tpProject=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $tpProject
$tpHadKey=-not [string]::IsNullOrWhiteSpace($env:TONEPERFECT_API_KEY)
$tpPreviousEncoding=$env:PYTHONIOENCODING
try {
    if(-not $PrepareOnly -and -not $tpHadKey) {
        $tpKeyFile=Join-Path $tpProject '.artifacts\toneperfect-local\api-key.dpapi'
        if(-not (Test-Path -LiteralPath $tpKeyFile)){throw 'Run configure-toneperfect-key.ps1 privately first.'}
        $tpSecure=ConvertTo-SecureString ((Get-Content -LiteralPath $tpKeyFile -Raw).Trim())
        try{$env:TONEPERFECT_API_KEY=[System.Net.NetworkCredential]::new('', $tpSecure).Password}
        finally{$tpSecure.Dispose()}
    }
    $env:PYTHONIOENCODING='utf-8'
    $tpPython=Join-Path $tpProject '.artifacts\e2e-gop-venv\Scripts\python.exe'
    if($PrepareOnly){& $tpPython scripts/ipa/poc_toneperfect.py --prepare-only}
    else {
        Write-Host 'LIVE API test: at most 7 requests; test/example/fallback scores rejected. No subscription or automatic retry.'
        & $tpPython scripts/ipa/poc_toneperfect.py
    }
    $tpExit=$LASTEXITCODE
    Write-Host "TonePerfect test exit=$tpExit. Report: .artifacts/toneperfect-local/report.json"
    exit $tpExit
} finally {
    if(-not $tpHadKey){Remove-Item Env:TONEPERFECT_API_KEY -ErrorAction SilentlyContinue}
    $env:PYTHONIOENCODING=$tpPreviousEncoding
}
