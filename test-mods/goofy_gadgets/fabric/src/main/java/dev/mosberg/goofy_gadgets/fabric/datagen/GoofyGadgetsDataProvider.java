package dev.mosberg.goofy_gadgets.fabric.datagen;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import dev.mosberg.goofy_gadgets.Constants;
import dev.mosberg.goofy_gadgets.content.ModContent;
import net.fabricmc.fabric.api.datagen.v1.FabricPackOutput;
import net.minecraft.data.CachedOutput;
import net.minecraft.data.DataProvider;
import net.minecraft.data.PackOutput;
import net.minecraft.resources.Identifier;

import java.util.concurrent.CompletableFuture;

public final class GoofyGadgetsDataProvider implements DataProvider {
    private final FabricPackOutput output;

    public GoofyGadgetsDataProvider(FabricPackOutput output) {
        this.output = output;
    }

    @Override
    public CompletableFuture<?> run(CachedOutput cache) {
        JsonObject lang = new JsonObject();
        lang.addProperty("block.goofy_gadgets.crystal_lamp", "Crystal Lamp");
        lang.addProperty("item.goofy_gadgets.crystal_lamp", "Crystal Lamp");
        lang.addProperty("item.goofy_gadgets.crystal_sword", "Crystal Sword");
        lang.addProperty("tag.item.goofy_gadgets.gadgets", "Goofy Gadgets");
        for (String block : ModContent.BLOCKS) {
            String name = titleCase(block);
            lang.addProperty("block." + Constants.MOD_ID + "." + block, name);
            lang.addProperty("item." + Constants.MOD_ID + "." + block, name);
        }
        for (String item : ModContent.ITEMS) {
            lang.addProperty("item." + Constants.MOD_ID + "." + item, titleCase(item));
        }

        PackOutput.PathProvider langProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "lang");
        PackOutput.PathProvider blockModelProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "models/block");
        PackOutput.PathProvider blockStateProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "blockstates");
        PackOutput.PathProvider itemModelProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "models/item");
        PackOutput.PathProvider itemDefinitionProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "items");
        PackOutput.PathProvider recipeProvider =
            output.createPathProvider(PackOutput.Target.DATA_PACK, "recipe");
        PackOutput.PathProvider lootProvider =
            output.createPathProvider(PackOutput.Target.DATA_PACK, "loot_table/blocks");
        PackOutput.PathProvider itemTagProvider =
            output.createPathProvider(PackOutput.Target.DATA_PACK, "tags/item");
        PackOutput.PathProvider blockTagProvider =
            output.createPathProvider(PackOutput.Target.DATA_PACK, "tags/block");

        java.util.ArrayList<CompletableFuture<?>> writes = new java.util.ArrayList<>();
        Identifier langId = Identifier.fromNamespaceAndPath(Constants.MOD_ID, "en_us");
        writes.add(DataProvider.saveStable(cache, lang, langProvider.json(langId)));

        JsonObject itemTag = new JsonObject();
        itemTag.addProperty("replace", false);
        JsonArray itemValues = new JsonArray();
        for (String item : ModContent.ITEMS) {
            itemValues.add(Constants.MOD_ID + ":" + item);
        }
        itemTag.add("values", itemValues);
        writes.add(DataProvider.saveStable(cache, itemTag,
            itemTagProvider.json(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "gadgets"))));

        JsonObject blockTag = new JsonObject();
        blockTag.addProperty("replace", false);
        JsonArray blockValues = new JsonArray();

        for (String block : ModContent.BLOCKS) {
            Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, block);

            JsonObject lampModel = new JsonObject();
            lampModel.addProperty("parent", "minecraft:block/cube_all");
            JsonObject textures = new JsonObject();
            textures.addProperty("all", Constants.MOD_ID + ":block/" + block);
            lampModel.add("textures", textures);
            writes.add(DataProvider.saveStable(cache, lampModel, blockModelProvider.json(id)));

            JsonObject state = new JsonObject();
            state.addProperty("model", Constants.MOD_ID + ":block/" + block);
            JsonObject variants = new JsonObject();
            variants.add("", state);
            JsonObject blockState = new JsonObject();
            blockState.add("variants", variants);
            writes.add(DataProvider.saveStable(cache, blockState, blockStateProvider.json(id)));

            JsonObject blockItemModel = new JsonObject();
            blockItemModel.addProperty("type", "minecraft:model");
            blockItemModel.addProperty("model", Constants.MOD_ID + ":block/" + block);
            JsonObject itemDefinition = new JsonObject();
            itemDefinition.add("model", blockItemModel);
            writes.add(DataProvider.saveStable(cache, itemDefinition,
                itemDefinitionProvider.json(id)));

            JsonObject loot = new JsonObject();
            loot.addProperty("type", "minecraft:block");
            JsonArray pools = new JsonArray();
            JsonObject pool = new JsonObject();
            pool.addProperty("rolls", 1);
            JsonArray entries = new JsonArray();
            JsonObject entry = new JsonObject();
            entry.addProperty("type", "minecraft:item");
            entry.addProperty("name", Constants.MOD_ID + ":" + block);
            entries.add(entry);
            pool.add("entries", entries);
            pools.add(pool);
            loot.add("pools", pools);
            writes.add(DataProvider.saveStable(cache, loot, lootProvider.json(id)));

            blockValues.add(Constants.MOD_ID + ":" + block);
        }
        blockTag.add("values", blockValues);
        writes.add(DataProvider.saveStable(cache, blockTag,
            blockTagProvider.json(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "gadgets"))));

        JsonObject crystalLampDefinition = new JsonObject();
        JsonObject crystalLampModelRef = new JsonObject();
        crystalLampModelRef.addProperty("type", "minecraft:model");
        crystalLampModelRef.addProperty("model", Constants.MOD_ID + ":block/crystal_lamp");
        crystalLampDefinition.add("model", crystalLampModelRef);
        writes.add(DataProvider.saveStable(cache, crystalLampDefinition,
            itemDefinitionProvider.json(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_lamp"))));

        Identifier crystalLampId = Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_lamp");
        JsonObject crystalLampBlockModel = new JsonObject();
        crystalLampBlockModel.addProperty("parent", "minecraft:block/cube_all");
        JsonObject crystalLampTextures = new JsonObject();
        crystalLampTextures.addProperty("all", Constants.MOD_ID + ":block/crystal_lamp");
        crystalLampBlockModel.add("textures", crystalLampTextures);
        writes.add(DataProvider.saveStable(cache, crystalLampBlockModel, blockModelProvider.json(crystalLampId)));

        JsonObject crystalLampVariant = new JsonObject();
        crystalLampVariant.addProperty("model", Constants.MOD_ID + ":block/crystal_lamp");
        JsonObject crystalLampVariants = new JsonObject();
        crystalLampVariants.add("", crystalLampVariant);
        JsonObject crystalLampBlockState = new JsonObject();
        crystalLampBlockState.add("variants", crystalLampVariants);
        writes.add(DataProvider.saveStable(cache, crystalLampBlockState, blockStateProvider.json(crystalLampId)));

        JsonObject crystalLampLoot = new JsonObject();
        crystalLampLoot.addProperty("type", "minecraft:block");
        JsonArray crystalLampPools = new JsonArray();
        JsonObject crystalLampPool = new JsonObject();
        crystalLampPool.addProperty("rolls", 1);
        JsonArray crystalLampEntries = new JsonArray();
        JsonObject crystalLampEntry = new JsonObject();
        crystalLampEntry.addProperty("type", "minecraft:item");
        crystalLampEntry.addProperty("name", Constants.MOD_ID + ":crystal_lamp");
        crystalLampEntries.add(crystalLampEntry);
        crystalLampPool.add("entries", crystalLampEntries);
        crystalLampPools.add(crystalLampPool);
        crystalLampLoot.add("pools", crystalLampPools);
        writes.add(DataProvider.saveStable(cache, crystalLampLoot, lootProvider.json(crystalLampId)));

        JsonObject crystalSwordDefinition = new JsonObject();
        JsonObject crystalSwordModelRef = new JsonObject();
        crystalSwordModelRef.addProperty("type", "minecraft:model");
        crystalSwordModelRef.addProperty("model", Constants.MOD_ID + ":item/crystal_sword");
        crystalSwordDefinition.add("model", crystalSwordModelRef);
        writes.add(DataProvider.saveStable(cache, crystalSwordDefinition,
            itemDefinitionProvider.json(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_sword"))));

        for (String item : ModContent.ITEMS) {
            Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, item);
            JsonObject itemModel = new JsonObject();
            itemModel.addProperty("parent", "minecraft:item/generated");
            JsonObject textures = new JsonObject();
            textures.addProperty("layer0", Constants.MOD_ID + ":item/" + item);
            itemModel.add("textures", textures);
            writes.add(DataProvider.saveStable(cache, itemModel, itemModelProvider.json(id)));

            JsonObject itemDefinition = new JsonObject();
            JsonObject modelRef = new JsonObject();
            modelRef.addProperty("type", "minecraft:model");
            modelRef.addProperty("model", Constants.MOD_ID + ":item/" + item);
            itemDefinition.add("model", modelRef);
            writes.add(DataProvider.saveStable(cache, itemDefinition, itemDefinitionProvider.json(id)));

            JsonObject recipe = new JsonObject();
            recipe.addProperty("type", "minecraft:crafting_shapeless");
            recipe.addProperty("category", "misc");
            JsonArray ingredients = new JsonArray();
            ingredients.add("minecraft:redstone");
            recipe.add("ingredients", ingredients);
            JsonObject result = new JsonObject();
            result.addProperty("id", Constants.MOD_ID + ":" + item);
            result.addProperty("count", 1);
            recipe.add("result", result);
            writes.add(DataProvider.saveStable(cache, recipe, recipeProvider.json(id)));
        }

        JsonObject swordModel = new JsonObject();
        swordModel.addProperty("parent", "minecraft:item/handheld");
        JsonObject swordTextures = new JsonObject();
        swordTextures.addProperty("layer0", Constants.MOD_ID + ":item/crystal_sword");
        swordModel.add("textures", swordTextures);
        writes.add(DataProvider.saveStable(cache, swordModel,
            itemModelProvider.json(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_sword"))));

        return CompletableFuture.allOf(writes.toArray(CompletableFuture[]::new));
    }

    private static String titleCase(String value) {
        String[] parts = value.split("_");
        StringBuilder result = new StringBuilder();
        for (String part : parts) {
            if (!result.isEmpty()) result.append(' ');
            if (!part.isEmpty()) {
                result.append(Character.toUpperCase(part.charAt(0))).append(part.substring(1));
            }
        }
        return result.toString();
    }

    @Override
    public String getName() {
        return "Goofy Gadgets content";
    }
}
