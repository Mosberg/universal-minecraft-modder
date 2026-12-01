param(
    [string]$ProjectPath = (Get-Location).Path
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Set-Location $ProjectPath

$required = @("build.gradle", "settings.gradle", "gradle.properties")
foreach ($file in $required) {
    if (-not (Test-Path (Join-Path $ProjectPath $file))) {
        throw "Missing required project file: $file"
    }
}

if (Test-Path (Join-Path $ProjectPath "gradlew.bat")) {
    & .\gradlew.bat build --configuration-cache
} elseif (Test-Path (Join-Path $ProjectPath "gradlew")) {
    & bash ./gradlew build --configuration-cache
} else {
    throw "No Gradle Wrapper found."
}
