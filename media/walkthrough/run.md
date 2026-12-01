# Run and debug

| Command | Shortcut | Runs |
| --- | --- | --- |
| Minecraft: Build | `Ctrl+Alt+M B` | `gradlew build` |
| Minecraft: Run Client | `Ctrl+Alt+M C` | `:<loader>:runClient` |
| Minecraft: Debug Client | `Ctrl+Alt+M D` | `runClient --debug-jvm`, then attaches the Java debugger on port 5005 |
| Minecraft: Run Data Generation | | `runDatagen` (Fabric) or `runData`/`runClientData` (NeoForge) |
| Minecraft: Run Game Tests | | `runGameTestServer` / `runGametest` / `test` |

In multi-loader projects you pick the loader once. Set `umm.runLoader` to skip the question.

Tasks run through the project's own Gradle wrapper. They use `umm.javaHome` when it is set, and
compiler errors appear in the Problems panel. When a run fails, the extension offers to open the
latest log or crash report.
