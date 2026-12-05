$ErrorActionPreference='Stop'
$ipaProject=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$ipaPreviousLocation=Get-Location
$ipaHadKey=-not [string]::IsNullOrWhiteSpace($env:CHIVOX_API_KEY)
$ipaPreviousLive=$env:ELA_CHIVOX_CATALOGUE_LIVE
$ipaPreviousMaven=$env:MAVEN_OPTS
try {
    Set-Location $ipaProject
    & node scripts/ipa/prepare-chivox-human-smoke.mjs
    if($LASTEXITCODE -ne 0){throw 'Failed to prepare existing human audio.'}
    if(-not $ipaHadKey) {
        $ipaSecureKey=ConvertTo-SecureString ((Get-Content -LiteralPath '.artifacts/chivox-local/api-key.dpapi' -Raw).Trim())
        try {$env:CHIVOX_API_KEY=[System.Net.NetworkCredential]::new('', $ipaSecureKey).Password}
        finally {$ipaSecureKey.Dispose()}
    }
    $env:ELA_CHIVOX_CATALOGUE_LIVE='1'
    $env:MAVEN_OPTS='-Xms64m -Xmx384m'
    Set-Location (Join-Path $ipaProject 'backend')
    Write-Host 'Testing existing human recordings with real Chivox; one call per clip, no retries/top-up.'
    & mvn.cmd -q '-Dtest=ChivoxCatalogueLiveTest' '-DforkCount=0' test *> (Join-Path $ipaProject '.artifacts/chivox-local/catalogue-live.log')
    $ipaExit=$LASTEXITCODE
    Write-Host "Chivox human catalogue smoke exit=$ipaExit; see ignored catalogue-human-results.json. Not learner accuracy validation or iPhone acceptance."
    exit $ipaExit
} finally {
    if(-not $ipaHadKey){Remove-Item Env:CHIVOX_API_KEY -ErrorAction SilentlyContinue}
    $env:ELA_CHIVOX_CATALOGUE_LIVE=$ipaPreviousLive
    $env:MAVEN_OPTS=$ipaPreviousMaven
    Set-Location $ipaPreviousLocation
}
