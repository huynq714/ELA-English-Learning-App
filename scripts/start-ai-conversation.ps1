param(
    [ValidateSet('Backend','Expo','Status')][string]$Mode='Status',
    [string]$LanIp,
    [string]$Database='english_learning_db',
    [switch]$Chivox
)
$ErrorActionPreference='Stop'
$aiRoot=Split-Path $PSScriptRoot -Parent
if($Mode -eq 'Backend'){
    $aiKeyPath=Join-Path $aiRoot '.artifacts/gemini-local/api-key.dpapi'
    if(-not $env:GEMINI_API_KEY -and (Test-Path -LiteralPath $aiKeyPath)){
        $aiSecure=ConvertTo-SecureString ((Get-Content -LiteralPath $aiKeyPath -Raw).Trim())
        try{$env:GEMINI_API_KEY=[Net.NetworkCredential]::new('',$aiSecure).Password}finally{$aiSecure.Dispose()}
    }
    Write-Host "Gemini configured=$(-not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)). No key is printed or sent to Expo."
    if(-not $env:GEMINI_MODEL){$env:GEMINI_MODEL='gemini-3.1-flash-lite'}
}
$aiArgs=@{Mode=$Mode;Database=$Database;Chivox=$Chivox}
if($LanIp){$aiArgs.LanIp=$LanIp}
& (Join-Path $aiRoot 'scripts/start-ipa-demo.ps1') @aiArgs
exit $LASTEXITCODE
