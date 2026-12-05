$ErrorActionPreference='Stop'
$tpProject=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $tpProject
& git check-ignore --quiet -- '.artifacts/toneperfect-local/api-key.dpapi'
if($LASTEXITCODE -ne 0){throw 'Secret destination is not Git-ignored; nothing written.'}
$tpEntered=$null
try {
    if([string]::IsNullOrWhiteSpace($env:TONEPERFECT_API_KEY)) {
        $tpEntered=Read-Host 'Paste LIVE TonePerfect API key (hidden), then Enter' -AsSecureString
        $tpKey=[System.Net.NetworkCredential]::new('', $tpEntered).Password.Trim()
    }else{$tpKey=$env:TONEPERFECT_API_KEY.Trim()}
    if(-not $tpKey.StartsWith('tp_live_',[StringComparison]::Ordinal)) {
        throw 'A tp_live_ key is required. tp_test_ returns fixed examples and cannot validate pronunciation.'
    }
    $tpDirectory=Join-Path $tpProject '.artifacts\toneperfect-local'
    $tpDestination=Join-Path $tpDirectory 'api-key.dpapi'
    if(Test-Path -LiteralPath $tpDestination) {
        $tpExisting=ConvertTo-SecureString ((Get-Content -LiteralPath $tpDestination -Raw).Trim())
        try {
            if([System.Net.NetworkCredential]::new('', $tpExisting).Password -cne $tpKey) {
                throw 'A different encrypted TonePerfect key already exists; refusing to overwrite.'
            }
            Write-Host 'The same encrypted LIVE key is already prepared; unchanged.'
            exit 0
        }finally{$tpExisting.Dispose()}
    }
    New-Item -ItemType Directory -Path $tpDirectory -Force | Out-Null
    $tpSecure=ConvertTo-SecureString $tpKey -AsPlainText -Force
    try{[IO.File]::WriteAllText($tpDestination,(ConvertFrom-SecureString $tpSecure))}
    finally{$tpSecure.Dispose()}
    Write-Host 'LIVE key prepared with Windows user-bound DPAPI encryption in Git-ignored artifacts. No plaintext key written/displayed.'
}finally{if($tpEntered){$tpEntered.Dispose()};Remove-Variable tpKey -ErrorAction SilentlyContinue}
