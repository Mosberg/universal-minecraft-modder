param(
    [Parameter(Mandatory=$true)]
    [string]$ModId,
    [Parameter(Mandatory=$true)]
    [string]$Destination
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ($ModId -notmatch '^[a-z][a-z0-9_-]*$') {
    throw "Mod ID must be lowercase and contain only letters, digits, hyphens, or underscores."
}

$template = Join-Path $PSScriptRoot "..\templates\multi-loader"
$target = Join-Path $Destination $ModId
Copy-Item -LiteralPath $template -Destination $target -Recurse
Write-Output "Created Minecraft multi-loader project at $target"
