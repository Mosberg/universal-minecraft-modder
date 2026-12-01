# Static validation (fast, no Gradle) followed by a Gradle build. Requires Node.js 20+.
param(
    [string]$ProjectPath = (Get-Location).Path,
    [switch]$SkipBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

& node (Join-Path $PSScriptRoot "umm.mjs") validate $ProjectPath
if ($LASTEXITCODE -ne 0) { throw "Static validation failed." }
if ($SkipBuild) { return }

Push-Location $ProjectPath
try {
    if (Test-Path "gradlew.bat") {
        & .\gradlew.bat build
    } elseif (Test-Path "gradlew") {
        & sh ./gradlew build
    } else {
        throw "No Gradle wrapper found in $ProjectPath."
    }
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed." }
} finally {
    Pop-Location
}
