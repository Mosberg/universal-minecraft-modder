---
name: mixins-and-access
description: Write, register and debug Mixins (SpongePowered Mixin + MixinExtras), access wideners and access transformers for Fabric, NeoForge and Forge. Use when a change needs to hook or modify vanilla code that has no loader event or API.
---

# Mixins and Access Changes

Mixins are the last resort. First check for a loader event, Fabric API callback, NeoForge event,
data-driven hook (tags, loot modifiers, data maps) or a public API.

## Checklist for every mixin

1. **Target the stable thing.** Prefer `@ModifyExpressionValue`, `@WrapOperation`, `@ModifyReturnValue`
   or `@Inject` at `HEAD`/`RETURN` (MixinExtras) over `@Redirect` and `@Overwrite`. Those two break
   other mods.
2. **Package.** Mixins go in a dedicated package, e.g. `<pkg>.mixin` with a `client` subpackage.
   Never reference mixin classes from normal code.
3. **Config** `<modid>.mixins.json`:

   ```json
   {
     "required": true,
     "minVersion": "0.8",
     "package": "com.example.mymod.mixin",
     "compatibilityLevel": "JAVA_25",
     "mixins": ["LivingEntityMixin"],
     "client": ["client.MinecraftClientMixin"],
     "injectors": { "defaultRequire": 1 }
   }
   ```

   Use `JAVA_21` for 1.20.5 to 1.21.11 and `JAVA_17` for 1.18 to 1.20.4.
4. **Register.**
   - Fabric: `"mixins": ["<modid>.mixins.json"]` in `fabric.mod.json`.
   - NeoForge: add `[[mixins]] config = "<modid>.mixins.json"` to `neoforge.mods.toml`.
   - Forge: add `[[mixins]]` (1.20.5+) or a `MixinConfigs` manifest attribute in older versions.
   - Multi-loader: keep the config and mixins in `common` and register them from each loader.
5. **Side safety.** Client-only targets belong in `"client"`. A server crash with
   `Attempted to load class ... for invalid dist DEDICATED_SERVER` means a client mixin is in `"mixins"`.
6. **Validate.** `umm_validate` checks that configs exist, that `package` is set, and that every
   listed class exists.

## Example (MixinExtras)

```java
@Mixin(LivingEntity.class)
abstract class LivingEntityMixin {
    @ModifyReturnValue(method = "getMaxHealth", at = @At("RETURN"))
    private float mymod$bonusHealth(float original) {
        return original + 2.0F;
    }
}
```

Prefix injected members with `modid$` to avoid clashes. Use `@Unique` for new fields and methods.

## Access wideners and access transformers

- Fabric: set `"accessWidener": "<modid>.accesswidener"` in `fabric.mod.json`. From 26.x Loom the
  term is "class tweaker". Example: `accessWidener v2 named` and then `accessible field net/minecraft/world/entity/Entity level Lnet/minecraft/world/level/Level;`
- NeoForge/Forge: `src/main/resources/META-INF/accesstransformer.cfg` (MDG picks it up by default),
  e.g. `public net.minecraft.world.entity.Entity level`.
- Re-run `./gradlew build`, or Loom gen sources / MDG IDE sync, so the IDE sees the change.

## Debugging

- Add `-Dmixin.debug.export=true` to the run JVM args to dump transformed classes to `.mixin.out/`.
- `InvalidInjectionException ... found 0 targets`: the method name or descriptor changed.
  Re-check it against the current (unobfuscated on 26.x) sources.
- On 26.x, mixin targets use Mojang names directly. On obfuscated versions, Loom/MDG remap refmaps.
  Do not hand-write intermediary names.
