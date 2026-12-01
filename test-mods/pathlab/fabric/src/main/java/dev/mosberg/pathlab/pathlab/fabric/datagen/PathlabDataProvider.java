package dev.mosberg.pathlab.pathlab.fabric.datagen;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import net.fabricmc.fabric.api.datagen.v1.FabricPackOutput;
import net.minecraft.data.CachedOutput;
import net.minecraft.data.DataProvider;
import net.minecraft.data.PackOutput;
import net.minecraft.resources.Identifier;
import org.jspecify.annotations.NonNull;

import java.util.concurrent.CompletableFuture;

public final class PathlabDataProvider implements DataProvider {
    private final FabricPackOutput output;

    public PathlabDataProvider(FabricPackOutput output) {
        this.output = output;
    }

    @Override
    public @NonNull CompletableFuture<?> run(@NonNull CachedOutput cache) {
        JsonObject lang = new JsonObject();
        lang.addProperty("item.pathlab.pathlab_token", "Pathlab Test Token");
        lang.addProperty(
            "modmenu.descriptionTranslation.pathlab",
            "Offline singleplayer test harness for LM Studio, Baritone and a trained RL waypoint policy.");

        JsonObject itemDefinition = new JsonObject();
        JsonObject itemModel = new JsonObject();
        itemModel.addProperty("type", "minecraft:model");
        itemModel.addProperty("model", "pathlab:item/pathlab_token");
        itemDefinition.add("model", itemModel);

        JsonObject flatModel = new JsonObject();
        flatModel.addProperty("parent", "minecraft:item/generated");
        JsonObject textures = new JsonObject();
        textures.addProperty("layer0", "pathlab:item/pathlab_token");
        flatModel.add("textures", textures);

        JsonObject recipe = new JsonObject();
        recipe.addProperty("type", "minecraft:crafting_shapeless");
        recipe.addProperty("category", "misc");
        JsonArray ingredients = new JsonArray();
        for (int i = 0; i < 4; i++) {
            ingredients.add("minecraft:redstone");
        }
        recipe.add("ingredients", ingredients);
        JsonObject result = new JsonObject();
        result.addProperty("id", "pathlab:pathlab_token");
        result.addProperty("count", 1);
        recipe.add("result", result);

        PackOutput.PathProvider langProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "lang");
        PackOutput.PathProvider itemDefinitionProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "items");
        PackOutput.PathProvider flatModelProvider =
            output.createPathProvider(PackOutput.Target.RESOURCE_PACK, "models/item");
        PackOutput.PathProvider recipeProvider =
            output.createPathProvider(PackOutput.Target.DATA_PACK, "recipe");

        Identifier langId = Identifier.fromNamespaceAndPath("pathlab", "en_us");
        Identifier itemDefinitionId = Identifier.fromNamespaceAndPath("pathlab", "pathlab_token");
        Identifier flatModelId = Identifier.fromNamespaceAndPath("pathlab", "pathlab_token");
        Identifier recipeId = Identifier.fromNamespaceAndPath("pathlab", "pathlab_token");

        return CompletableFuture.allOf(
            DataProvider.saveStable(cache, lang, langProvider.json(langId)),
            DataProvider.saveStable(cache, itemDefinition, itemDefinitionProvider.json(itemDefinitionId)),
            DataProvider.saveStable(cache, flatModel, flatModelProvider.json(flatModelId)),
            DataProvider.saveStable(cache, recipe, recipeProvider.json(recipeId)));
    }

    @Override
    public @NonNull String getName() {
        return "Pathlab content";
    }
}
