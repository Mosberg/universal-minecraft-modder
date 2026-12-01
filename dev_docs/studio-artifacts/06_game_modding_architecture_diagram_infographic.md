# Game Modding Architecture Diagram - Infographic Summary

## Visual Architecture Overview

- **Layer 1: Entry Point**: DLL Proxying (`winmm.dll`, `version.dll`, `dxgi.dll`) & Direct Memory Injection.
- **Layer 2: Engine Detours**: Trampoline Detours, MinHook, VTable Hooking.
- **Layer 3: Managed Bridges**: BepInEx (Unity), CoreCLR Injection (.NET), Knot / FML (Minecraft JVM).
- **Layer 4: Virtual File System**: USVFS pak layering, VFS priority suffixes, runtime asset replacement.
- **Layer 5: Performance Stack**: Stutter fixes, FSR 4 upscaling, shader precompilation, and memory management.
