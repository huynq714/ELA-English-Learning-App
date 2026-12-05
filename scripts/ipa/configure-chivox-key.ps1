$ErrorActionPreference = 'Stop'
$ipaProject = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
Set-Location $ipaProject
if ([string]::IsNullOrWhiteSpace($env:CHIVOX_API_KEY)) {
    throw 'CHIVOX_API_KEY is absent in this terminal. Configure it privately first.'
}
& git check-ignore --quiet -- '.artifacts/chivox-local/api-key.dpapi'
if ($LASTEXITCODE -ne 0) { throw 'Secret destination is not Git-ignored; nothing written.' }
$ipaSecretDirectory = Join-Path $ipaProject '.artifacts\chivox-local'
$ipaSecretFile = Join-Path $ipaSecretDirectory 'api-key.dpapi'
if (Test-Path -LiteralPath $ipaSecretFile) {
    $ipaExisting=ConvertTo-SecureString ((Get-Content -LiteralPath $ipaSecretFile -Raw).Trim())
    try {
        if ([System.Net.NetworkCredential]::new('', $ipaExisting).Password -ceq $env:CHIVOX_API_KEY) {
            Write-Host 'The same encrypted Chivox key is already prepared; existing file kept unchanged.'
            exit 0
        }
        throw 'A different encrypted key exists; refusing to replace it.'
    } finally { $ipaExisting.Dispose() }
}
New-Item -ItemType Directory -Path $ipaSecretDirectory -Force | Out-Null
$ipaSecret = ConvertTo-SecureString $env:CHIVOX_API_KEY -AsPlainText -Force
try {
    [IO.File]::WriteAllText($ipaSecretFile,(ConvertFrom-SecureString $ipaSecret))
} finally { $ipaSecret.Dispose() }
Write-Host 'Chivox key prepared with Windows user-bound DPAPI encryption, in Git-ignored artifacts. No plaintext key written or displayed.'
