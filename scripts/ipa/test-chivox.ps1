$ErrorActionPreference='Stop'
$ipaProject=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $ipaProject
$ipaHadKey=-not [string]::IsNullOrWhiteSpace($env:CHIVOX_API_KEY)
$ipaPreviousLive=$env:ELA_CHIVOX_LIVE_TEST
$ipaPreviousMaven=$env:MAVEN_OPTS
try {
    if (-not $ipaHadKey) {
        $ipaKeyFile=Join-Path $ipaProject '.artifacts\chivox-local\api-key.dpapi'
        if (-not (Test-Path -LiteralPath $ipaKeyFile)) { throw 'Configure CHIVOX_API_KEY privately first.' }
        $ipaSecureKey=ConvertTo-SecureString ((Get-Content -LiteralPath $ipaKeyFile -Raw).Trim())
        try { $env:CHIVOX_API_KEY=[System.Net.NetworkCredential]::new('', $ipaSecureKey).Password }
        finally { $ipaSecureKey.Dispose() }
    }
    $env:ELA_CHIVOX_LIVE_TEST='1'
    $env:MAVEN_OPTS='-Xms64m -Xmx384m'
    Set-Location (Join-Path $ipaProject 'backend')
    $ipaLog=Join-Path $ipaProject '.artifacts\chivox-local\backend-test.log'
    Write-Host 'Running real Chivox adapter tests: up to 4 chargeable calls, no automatic retry/top-up.'
    & mvn.cmd -q '-Dtest=ChivoxClientTest,ChivoxAssessmentControllerTest,IpaAudioNormalizerTest,ChivoxLiveTest' '-DforkCount=0' test *> $ipaLog
    $ipaExit=$LASTEXITCODE
    Write-Host "Chivox Backend tests exit=$ipaExit. Report: .artifacts/chivox-local/live-report-demo85.json"
    $ipaReportPath=Join-Path $ipaProject '.artifacts\chivox-local\live-report-demo85.json'
    if(Test-Path -LiteralPath $ipaReportPath) {
        $ipaQuality=Get-Content -LiteralPath $ipaReportPath -Raw | ConvertFrom-Json
        Write-Host "Demo threshold=$($ipaQuality.threshold), decision smoke=$($ipaQuality.demoDecisionSmoke); false PASS=$($ipaQuality.falsePassAtThreshold), false reject=$($ipaQuality.falseRejectAtThreshold). This does not prove general pronunciation accuracy."
    }
    exit $ipaExit
} finally {
    Set-Location $ipaProject
    if(-not $ipaHadKey) { Remove-Item Env:CHIVOX_API_KEY -ErrorAction SilentlyContinue }
    $env:ELA_CHIVOX_LIVE_TEST=$ipaPreviousLive
    $env:MAVEN_OPTS=$ipaPreviousMaven
}
