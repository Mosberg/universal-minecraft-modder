package com.example.examplemod.fabric.datagen;

import com.google.gson.JsonObject;
import net.fabricmc.fabric.api.datagen.v1.FabricPackOutput;
import net.minecraft.data.CachedOutput;
import net.minecraft.data.DataProvider;
import net.minecraft.data.PackOutput;
import net.minecraft.resources.Identifier;
import org.jspecify.annotations.NonNull;

import java.util.concurrent.CompletableFuture;

public final class ExampleModDataProvider implements DataProvider {
    private final FabricPackOutput output;

    public ExampleModDataProvider(FabricPackOutput output) {
        this.output = output;
    }

    @Override
    public @NonNull CompletableFuture<?> run(@NonNull CachedOutput cache) {
        JsonObject lang = new JsonObject();
        lang.addProperty("block.examplemod.crystal_lamp", "Crystal Lamp");
        lang.addProperty("item.examplemod.crystal_lamp", "Crystal Lamp");
        lang.addProperty("item.examplemod.crystal_sword", "Crystal Sword");

        JsonObject lampModel = new JsonObject();
        lampModel.addProperty("parent", "minecraft:block/cube_all");
        JsonObject lampTextures = new JsonObject();
        lampTextures.addProperty("all", "examplemod:block/crystal_lamp");
        lampModel.add("textures", lampTextures);

        JsonObject lampState = new JsonObject();
        lampState.addProperty("model", "examplemod:block/crystal_lamp");
        JsonObject variants = new JsonObject();
        variants.add("", lampState);
        JsonObject lampBlockState = new JsonObject();
        lampBlockState.add("variants", variants);

        JsonObject itemModel = new JsonObject();
        itemModel.addProperty("parent", "minecraft:item/generated");
        JsonObject itemTextures = new JsonObject();
        itemTextures.addProperty("layer0", "examplemod:item/crystal_sword");
        itemModel.add("textures", itemTextures);

        PackOutput.PathProvider langProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "lang");
        PackOutput.PathProvider blockModelProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "models/block");
        PackOutput.PathProvider blockStateProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "blockstates");
        PackOutput.PathProvider itemModelProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "models/item");

        Identifier langId = Identifier.fromNamespaceAndPath("examplemod", "en_us");
        Identifier lampId = Identifier.fromNamespaceAndPath("examplemod", "crystal_lamp");
        Identifier swordId = Identifier.fromNamespaceAndPath("examplemod", "crystal_sword");

        return CompletableFuture.allOf(
            DataProvider.saveStable(cache, lang, langProvider.json(langId)),
            DataProvider.saveStable(cache, lampModel, blockModelProvider.json(lampId)),
            DataProvider.saveStable(cache, lampBlockState, blockStateProvider.json(lampId)),
            DataProvider.saveStable(cache, itemModel, itemModelProvider.json(swordId)));
    }

    @Override
    public @NonNull String getName() {
        return "Example Mod content";
    }
}
