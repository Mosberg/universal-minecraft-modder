---
name: content-and-datagen
description: Add Minecraft content (items, blocks, block entities, creative tabs, recipes, tags, loot tables, models, translations, sounds) on Fabric and NeoForge, generate the JSON with data generation, and verify it with GameTests. Use when adding or changing game content.
---

# Content, Data Generation and GameTests

## Registration patterns

**Multi-loader:** declare content in `common` behind a tiny registration abstraction, then register
it per loader. Do not create `ItemStack`s statically: on 26.1+ that throws before a world exists.

Fabric:

```java
public static final Item RUBY = Registry.register(BuiltInRegistries.ITEM, id("ruby"),
    new Item(new Item.Properties().setId(ResourceKey.create(Registries.ITEM, id("ruby")))));
```

NeoForge:

```java
public static final DeferredRegister.Items ITEMS = DeferredRegister.createItems(Constants.MOD_ID);
public static final DeferredItem<Item> RUBY = ITEMS.registerSimpleItem("ruby");
// in the @Mod constructor:
ITEMS.register(modEventBus);
```

Since 1.21.2, item and block properties need their registry id (`setId(...)`). The NeoForge
`registerSimpleItem` and `registerSimpleBlock` helpers handle it.

## Resources (namespace = mod id)

```text
assets/<modid>/lang/en_us.json            item.<modid>.ruby = "Ruby"
assets/<modid>/items/ruby.json            item model definition (1.21.4+)
assets/<modid>/models/item/ruby.json
assets/<modid>/textures/item/ruby.png     16x16 PNG
data/<modid>/recipe/ruby_block.json       singular folder names since 1.21
data/<modid>/loot_table/blocks/...
data/<namespace>/tags/item/...
```

## Data generation (prefer it over hand-written JSON)

- **Fabric:** add a `fabric-datagen` entrypoint implementing `DataGeneratorEntrypoint` and enable
  `fabricApi { configureDataGeneration { client = true } }` in `fabric/build.gradle`. Then run
  `./gradlew :fabric:runDatagen`. Output goes to `src/main/generated`.
- **NeoForge:** subscribe to `GatherDataEvent.Client` (and `.Server`) on the mod bus and add providers
  (`ModelProvider`, `LanguageProvider`, `RecipeProvider.Runner`, `BlockTagsProvider`, `LootTableProvider`).
  Then run `./gradlew :neoforge:runData` (or `runClientData`). Output goes to `src/generated/resources`,
  which the template already adds as a resource directory.
- Commit generated files. Re-run datagen after content changes and check the diff.

## GameTests

- NeoForge: the `gameTestServer` run (`./gradlew :neoforge:runGameTestServer`) runs every registered
  test and exits non-zero on failure.
- Fabric: add the `fabric-gametest-api` entrypoint (`fabric-gametest`) and run `runGametest` when
  configured.
- A good test places the content in a structure template and asserts behaviour, for example that a
  lamp emits light level 12 or above. Unit-test pure logic in `common` with JUnit (`:common:test`).

## Finish

`umm_validate` catches missing lang folders, mismatched ids and broken descriptors. Then run
`./gradlew build`, GameTests and one dev client launch to check textures and names in game.
