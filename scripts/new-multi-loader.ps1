# Thin wrapper around the cross-platform CLI (scripts/umm.mjs). Requires Node.js 20+.
param(
    [Parameter(Mandatory = $true)]
    [string]$ModId,
    [Parameter(Mandatory = $true)]
    [string]$Destination,
    [string]$Name,
    [string]$Group = "com.example",
    [string]$Author = $env:USERNAME,
    [string]$Description,
    [string]$License = "MIT",
    [string[]]$Loaders = @("fabric", "neoforge"),
    [string]$MinecraftVersion,
    [switch]$NoCi,
    [switch]$Offline
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$cli = Join-Path $PSScriptRoot "umm.mjs"
$cliArgs = @("new", $ModId, "--dest", $Destination, "--group", $Group, "--author", $Author, "--license", $License, "--loaders", ($Loaders -join ","))
if ($Name) { $cliArgs += @("--name", $Name) }
if ($Description) { $cliArgs += @("--description", $Description) }
if ($MinecraftVersion) { $cliArgs += @("--mc", $MinecraftVersion) }
if ($NoCi) { $cliArgs += "--no-ci" }
if ($Offline) { $cliArgs += "--offline" }

& node $cli @cliArgs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
