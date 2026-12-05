$ErrorActionPreference='Stop'
$ipaProject=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $ipaProject
Add-Type -AssemblyName System.Net.Http
$ipaClient=[System.Net.Http.HttpClient]::new()
$ipaClient.Timeout=[TimeSpan]::FromSeconds(115)
$ipaReport=@()
$ipaToken=$null
function Send-IpaClip([string]$spoken,[string]$target,[string]$token) {
    $ipaForm=[System.Net.Http.MultipartFormDataContent]::new()
    $ipaRequest=$null
    $ipaResponse=$null
    try {
        $ipaPath=Join-Path $ipaProject ('.artifacts\openpronounce-tmp\ela-openpronounce-_saqr4r4\'+$spoken+'.wav')
        $ipaBytes=[System.Net.Http.ByteArrayContent]::new([IO.File]::ReadAllBytes($ipaPath))
        $ipaBytes.Headers.ContentType=[System.Net.Http.Headers.MediaTypeHeaderValue]::new('audio/wav')
        $ipaForm.Add($ipaBytes,'audio','record.wav')
        $ipaForm.Add([System.Net.Http.StringContent]::new($target),'targetText')
        $ipaSound=if($target -eq 'ship'){'kit'}else{'fleece'}
        $ipaForm.Add([System.Net.Http.StringContent]::new($ipaSound),'soundId')
        $ipaRequest=[System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post,'http://127.0.0.1:8080/api/v1/ipa/reference?mode=chivox')
        $ipaRequest.Content=$ipaForm
        if($token) { $ipaRequest.Headers.Authorization=[System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$token) }
        $ipaResponse=$ipaClient.SendAsync($ipaRequest).GetAwaiter().GetResult()
        $ipaBody=$ipaResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $ipaParsed=$null
        try { $ipaParsed=$ipaBody | ConvertFrom-Json } catch { $ipaParsed=@{code='NON_JSON_RESPONSE'} }
        return @{spoken=$spoken;target=$target;http=[int]$ipaResponse.StatusCode;result=$ipaParsed}
    } finally {
        if($ipaResponse){$ipaResponse.Dispose()}
        if($ipaRequest){$ipaRequest.Dispose()}else{$ipaForm.Dispose()}
    }
}
try {
    $ipaReport+=Send-IpaClip 'ship' 'ship' $null
    $ipaReport+=Send-IpaClip 'ship' 'ship' 'invalid-test-token'
    if($ipaReport[0].http -ne 401 -or $ipaReport[1].http -ne 401) {
        throw 'Missing/wrong JWT was not rejected with 401. Check real backend configuration before proceeding.'
    }
    $ipaEmail=Read-Host 'Existing ELA account email (not Chivox account)'
    $ipaPasswordSecure=Read-Host 'Existing ELA password (hidden)' -AsSecureString
    try {
        $ipaLoginBody=@{email=$ipaEmail;password=[System.Net.NetworkCredential]::new('', $ipaPasswordSecure).Password} | ConvertTo-Json -Compress
        $ipaContent=[System.Net.Http.StringContent]::new($ipaLoginBody,[Text.Encoding]::UTF8,'application/json')
        try {
            $ipaLogin=$ipaClient.PostAsync('http://127.0.0.1:8080/api/v1/auth/login',$ipaContent).GetAwaiter().GetResult()
            try {
                if(-not $ipaLogin.IsSuccessStatusCode) { throw "ELA login failed HTTP $([int]$ipaLogin.StatusCode); no credentials displayed." }
                $ipaToken=($ipaLogin.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json).accessToken
                if(-not $ipaToken) { throw 'Login did not return an access token.' }
            } finally { $ipaLogin.Dispose() }
        } finally { $ipaContent.Dispose(); Remove-Variable ipaLoginBody -ErrorAction SilentlyContinue }
    } finally { $ipaPasswordSecure.Dispose() }
    foreach($ipaCase in @(@{spoken='ship';target='ship'},@{spoken='sheep';target='sheep'},@{spoken='ship';target='sheep'},@{spoken='sheep';target='ship'})) {
        $ipaReport+=Send-IpaClip $ipaCase.spoken $ipaCase.target $ipaToken
    }
    $ipaDestination=Join-Path $ipaProject '.artifacts\chivox-local\api-live-report-demo85.json'
    $ipaReport | ConvertTo-Json -Depth 16 | Set-Content -LiteralPath $ipaDestination -Encoding UTF8
    foreach($ipaRow in $ipaReport) { Write-Host "$($ipaRow.spoken) -> $($ipaRow.target): HTTP $($ipaRow.http), status=$($ipaRow.result.status), score=$($ipaRow.result.score), verdict=$($ipaRow.result.demoVerdict)" }
    Write-Host 'Report saved without password/JWT/API key. This is not iPhone or independent pronunciation accuracy acceptance.'
    if (@($ipaReport | Select-Object -Skip 2 | Where-Object { $_.http -ne 200 }).Count -gt 0) {
        throw 'Authenticated IPA requests failed; inspect the saved report. Do not mark HTTP/JWT integration PASS.'
    }
    foreach($ipaRow in @($ipaReport | Select-Object -Skip 2)) {
        $ipaExpected=if($ipaRow.result.score -ge 85){'PASS'}else{'FAIL'}
        if($ipaRow.result.status -eq 'REFERENCE' -and ($ipaRow.result.demoPassThreshold -ne 85 -or $ipaRow.result.demoVerdict -ne $ipaExpected)) {
            throw 'Backend does not return the new 85-point demo rule. Restart Backend before accepting this test.'
        }
    }
} finally { $ipaToken=$null;$ipaClient.Dispose() }
