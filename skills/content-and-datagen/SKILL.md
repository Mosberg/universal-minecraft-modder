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

## XP and Progression System

This skill includes a comprehensive experience and progression system for Minecraft mod content.

### Experience Orbs

When related content is mined or interacted with, experience orbs are awarded:

```java
public void awardXp(int amount) {
    if (amount <= 0) return;
    PlayerEntity player = ...; // source player
    player.giveExperience(amount);
    // Alternatively, spawn an orb at the player position:
    if (world != null) {
        world.spawn(EntityTypes.EXPERIENCE_ORB, new ExperienceOrbEntity(world, player.getX(), player.getY() + 1, player.getZ(), amount));
    }
}
```

### Skill Levels and Progression

Each content type has associated skill levels 1-100 with XP requirements following a quadratic progression formula: `xp = level * level * 100`. The progression table is:

| Level | XP Required | Level | XP Required |
|------|-------------|------|-------------|
| 1    | 0           | 51   | 260,100     |
| 2    | 100         | 52   | 270,400     |
| 3    | 400         | 53   | 280,900     |
| ...  | ...         | ...  | ...         |
| 50   | 245,000     | 99   | 970,200     |
| 100  | 500,000     | 100  | 500,000     |

### XP Gain Sources

- Mining related blocks: 1-5 XP per ore quantity
- Defeating related entities: 5-15 XP
- Crafting related items: 2-8 XP
- Smelting/furnace related: 1-3 XP
- Completing related GameTests: 50-200 XP
- Breaking related blocks with silk touch: bonus XP

### Level Unlocks

Each level grants specific unlocks related to the content type:

- Level 5: Access to advanced crafting recipes
- Level 10: Special variant recipes or subtypes
- Level 25: Unique enchantments or attributes
- Level 50: Rare drop tables or bonus chances
- Level 100: Cosmetic effects, particle trails, or title display

### Configuration

```hocon
# Skill configuration
skill {
    experience-orb-base = 5
    level-up-formula = "quadratic"
    max-level = 100
    enable-game-tests = true
    content-type = "crystal_lamp"
}
```

### Integration with GameTests

GameTests can validate skill progression:

```java
@Test
void testSkillProgression(GameTestHelper helper) {
    // Place required blocks
    helper.setBlock(new BlockPos(0, 64, 0), ModContent.BLOCK.get());
    // Award XP through gameplay
    helper.awardXp(100);
    // Verify level progression
    assertTrue(helper.getPlayer().experienceLevel >= 1);
}
```
