# Minecraft Multi-Loader Mod

This starter separates loader-independent code from Fabric and NeoForge entry points.

## Structure

- `common`: shared mod logic and platform abstraction
- `fabric`: Fabric entry point and metadata
- `neoforge`: NeoForge entry point and metadata

## Commands

```powershell
.\gradlew.bat build --configuration-cache
.\gradlew.bat :fabric:runClient
.\gradlew.bat :fabric:runServer
.\gradlew.bat :fabric:runDatagen
.\gradlew.bat check
```
