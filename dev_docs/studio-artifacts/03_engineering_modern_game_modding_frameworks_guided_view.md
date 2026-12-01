# Engineering Modern Game Modding Frameworks - Guided View

## Overview

A detailed technical tour of modern game modding frameworks, runtime hooking techniques, binary instrumentation, and asset pipeline integration across UE5, Unity, Skyrim, and Minecraft.

### Key Architectural Pillars

1. **Runtime Instrumentation**: Native DLL proxying (`dxgi.dll`, `version.dll`) and managed runtime injection (BepInEx, Mono/IL2CPP).
2. **Minecraft JVM Architecture**: Fabric Knot vs. NeoForge ModDevGradle, SpongePowered Mixins, and Access Wideners/Transformers.
3. **Asset Pipeline Integration**: Automated data generation (`runDatagen`), Blockbench model serialization, and LibreSprite texture pipelines.
