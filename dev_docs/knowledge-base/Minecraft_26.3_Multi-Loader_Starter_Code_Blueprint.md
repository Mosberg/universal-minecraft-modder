# Minecraft 26.3 Multi-Loader Starter Repository Blueprint

> **Status, verified 2026-12-01.** Current stable toolchain for Minecraft **26.3**, the latest release; 26.4 is in
> pre-release: Java 25, Gradle 9.9.3, Fabric Loom 1.19.6 (`net.fabricmc.fabric-loom`), Fabric Loader 0.20.1,
> Fabric API 0.167.0+26.3, NeoForge 26.3.0.118 with ModDevGradle 2.0.149, Forge 66.1.9 with ForgeGradle 7.0.41.
> Versions in the text below are minimums or were correct when it was researched. For live values, run
> `node scripts/umm.mjs versions --mc 26.3` or use Mod Studio's **Versions** tab. "`um`" commands refer to the
> separate [rehan-remade/universal-modder](https://github.com/rehan-remade/universal-modder) CLI. This
> repository's equivalents are `umm validate` (including the secret scan), `umm versions` and `umm new`.

- Subprojects: common, fabric, and neoforge wired in settings.gradle with matching rootProject.name and java_version=25 in gradle.properties.
- ServiceLoader bridge: IPlatformHelper, Services.java (ServiceLoader.load), Constants.java, CommonClass.java, and META-INF/services/com.example.mymod.platform.services.IPlatformHelper.
- Shared content bootstrapper (ModContent.java) registers CRYSTAL_LAMP (lightLevel 12), CRYSTAL_LAMP_ITEM, and CRYSTAL_SWORD via Fabric and NeoForge DeferredRegister hooks.
- Includes Fabric & NeoForge model datagen, @GameTest verification for CRYSTAL_LAMP placement and light emission (>= 12), and GitHub Actions CI (.github/workflows/build.yml) running um publish check and ./gradlew build --configuration-cache.
