# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.2.x | ✅ |
| < 0.2 | ❌ |

## Reporting a vulnerability

Please report vulnerabilities privately through
[GitHub Security Advisories](https://github.com/Mosberg/universal-minecraft-modder/security/advisories/new).
Do not open a public issue. Expect an acknowledgement within 7 days.

Relevant areas include:

- **Webview**: content-security-policy bypasses, and message handlers that open files or run commands
  outside the allowlist.
- **MCP server and CLI**: path traversal or writes outside the requested project. The
  `umm_new_project` and `umm_update_versions` tools write files.
- **Scaffolding**: template substitution that injects code through mod names or descriptions.
- **Supply chain**: the Gradle wrapper jar in `templates/multi-loader/gradle/wrapper`, GitHub Actions
  and npm dev dependencies.

## Design notes

- The extension runs Gradle only through the project's own wrapper, as visible VS Code tasks.
- Version lookups only make HTTPS GET requests to Fabric meta, Modrinth, maven.neoforged.net,
  files.minecraftforge.net, maven.minecraftforge.net and services.gradle.org. No user data is sent.
- `umm validate` flags tokens committed in `gradle.properties` and build scripts. Keep publishing
  tokens in `~/.gradle/gradle.properties` or in CI secrets.
