param(
    [Parameter(Mandatory=$true)]
    [ValidateSet('Gemini','Chivox','MailUsername','MailAppPassword')]
    [string]$Service,
    [Security.SecureString]$Value
)
$ErrorActionPreference='Stop'
$paths=@{
    Gemini='gemini-local/api-key.dpapi'
    Chivox='chivox-local/api-key.dpapi'
    MailUsername='mail-local/username.dpapi'
    MailAppPassword='mail-local/app-password.dpapi'
}
if(-not $Value) { $Value=Read-Host "Enter $Service (hidden)" -AsSecureString }
if($Value.Length -eq 0) { throw 'The setting cannot be empty.' }
$root=Split-Path $PSScriptRoot -Parent
$destination=Join-Path $root ".artifacts/$($paths[$Service])"
New-Item -ItemType Directory -Force (Split-Path $destination) | Out-Null
if(Test-Path -LiteralPath $destination) { Copy-Item -LiteralPath $destination -Destination ($destination+'.previous') }
[IO.File]::WriteAllText($destination,(ConvertFrom-SecureString $Value))
Write-Output "$Service stored for the current Windows user. Restart the local backend to apply it."
