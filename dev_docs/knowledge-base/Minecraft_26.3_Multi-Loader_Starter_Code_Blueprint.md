# Minecraft 26.3 Multi-Loader Starter Repository Blueprint

<!-- AUTO:status (generated from data/versions.json by npm run docs:update) -->
> [!NOTE]
> **Status, verified 2026-12-21.** Latest Minecraft release: **26.4.1** (2026-12-17); latest
> snapshot: 26.4.1. Current toolchain: Java 25, Gradle 9.9.4, Fabric Loom 1.20.2
> (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1, Fabric API 0.170.0+26.4.1, NeoForge 26.4.1.4-beta with
> ModDevGradle 2.0.151, Forge 68.0.1 with ForgeGradle 7.0.42. Versions in the text below are minimums or
> were correct when researched; for live values run `node scripts/umm.mjs versions --mc 26.4.1`.
> "`um`" commands refer to the separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI; this repository's equivalents are `umm validate`, `umm versions` and `umm new`.
<!-- /AUTO:status -->

- Subprojects: common, fabric, and neoforge wired in settings.gradle with matching rootProject.name and java_version=25 in gradle.properties.
- ServiceLoader bridge: IPlatformHelper, Services.java (ServiceLoader.load), Constants.java, CommonClass.java, and META-INF/services/com.example.mymod.platform.services.IPlatformHelper.
- Shared content bootstrapper (ModContent.java) registers CRYSTAL_LAMP (lightLevel 12), CRYSTAL_LAMP_ITEM, and CRYSTAL_SWORD via Fabric and NeoForge DeferredRegister hooks.
- Includes Fabric & NeoForge model datagen, @GameTest verification for CRYSTAL_LAMP placement and light emission (>= 12), and GitHub Actions CI (.github/workflows/build.yml) running um publish check and ./gradlew build --configuration-cache.
