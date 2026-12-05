$ErrorActionPreference='Stop'
$aiRoot=Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$aiPath=Join-Path $aiRoot '.artifacts/gemini-local/api-key.dpapi'
& git -C $aiRoot check-ignore --quiet -- '.artifacts/gemini-local/api-key.dpapi'
if($LASTEXITCODE -ne 0){throw 'Secret destination is not Git-ignored.'}
if(Test-Path -LiteralPath $aiPath){throw 'Encrypted key already exists; existing key preserved.'}
$aiKey=Read-Host 'Gemini API key (hidden; never paste it into chat)' -AsSecureString
try {
    if($aiKey.Length -lt 20){throw 'API key is missing or too short.'}
    New-Item -ItemType Directory -Force (Split-Path $aiPath -Parent) | Out-Null
    [IO.File]::WriteAllText($aiPath,(ConvertFrom-SecureString $aiKey))
} finally {$aiKey.Dispose()}
Write-Host 'Gemini key encrypted for this Windows user in Git-ignored artifacts. No plaintext key printed or saved.'
