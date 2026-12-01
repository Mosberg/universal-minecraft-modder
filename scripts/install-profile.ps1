param(
    [switch]$OpenProfile
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$profile = Join-Path $PSScriptRoot "..\Universal-Minecraft-Modder.code-profile"
$resolved = (Resolve-Path $profile).Path

$extensions = @(
    "mosberg.universal-minecraft-modder",
    "redhat.java",
    "vscjava.vscode-java-debug",
    "vscjava.vscode-java-test",
    "vscjava.vscode-maven",
    "vscjava.vscode-gradle",
    "Lopleec.minecraft-workbench",
    "dukehoff.dukehoff-mcp-java",
    "github.copilot",
    "github.copilot-chat",
    "github.vscode-pull-request-github",
    "github.vscode-github-actions",
    "eamodio.gitlens",
    "mhutchie.git-graph",
    "usernamehw.errorlens",
    "aaron-bond.better-comments",
    "gruntfuggly.todo-tree",
    "esbenp.prettier-vscode",
    "redhat.vscode-yaml",
    "tamasfe.even-better-toml",
    "editorconfig.editorconfig",
    "davidanson.vscode-markdownlint",
    "yzhang.markdown-all-in-one",
    "bierner.markdown-mermaid",
    "mechatroner.rainbow-csv",
    "ms-vscode.hexeditor",
    "ms-vscode.powershell",
    "ms-vscode-remote.remote-wsl",
    "pkief.material-icon-theme",
    "beardedbear.beardedtheme",
    "ms-python.python",
    "ms-python.vscode-pylance",
    "ms-python.debugpy",
    "charliermarsh.ruff",
    "ms-azuretools.vscode-docker",
    "humao.rest-client"
)

foreach ($extension in $extensions) {
    code --install-extension $extension
}

Write-Host "Profile file: $resolved"
Write-Host "Import it via: Command Palette > Profiles: Import Profile..."

if ($OpenProfile) {
    code "$resolved"
}
