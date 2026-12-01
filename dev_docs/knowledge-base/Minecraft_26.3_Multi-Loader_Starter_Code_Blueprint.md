# Minecraft 26.3 Multi-Loader Starter Repository Blueprint
- Subprojects: common, fabric, and neoforge wired in settings.gradle with matching rootProject.name and java_version=25 in gradle.properties.
- ServiceLoader bridge: IPlatformHelper, Services.java (ServiceLoader.load), Constants.java, CommonClass.java, and META-INF/services/com.example.mymod.platform.services.IPlatformHelper.
- Shared content bootstrapper (ModContent.java) registers CRYSTAL_LAMP (lightLevel 12), CRYSTAL_LAMP_ITEM, and CRYSTAL_SWORD via Fabric and NeoForge DeferredRegister hooks.
- Includes Fabric & NeoForge model datagen, @GameTest verification for CRYSTAL_LAMP placement and light emission (>= 12), and GitHub Actions CI (.github/workflows/build.yml) running um publish check and ./gradlew build --configuration-cache.
