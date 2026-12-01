package dev.mosberg.pathlab.pathlab.fabric;

import dev.mosberg.pathlab.pathlab.Constants;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.Item;

public final class PathlabItems {
    public static final Identifier PATHLAB_TOKEN_ID =
        Identifier.fromNamespaceAndPath(Constants.MOD_ID, "pathlab_token");
    public static final ResourceKey<Item> PATHLAB_TOKEN_KEY =
        ResourceKey.create(Registries.ITEM, PATHLAB_TOKEN_ID);
    public static final Item PATHLAB_TOKEN =
        Registry.register(
            BuiltInRegistries.ITEM,
            PATHLAB_TOKEN_KEY,
            new Item(new Item.Properties().setId(PATHLAB_TOKEN_KEY).stacksTo(64)));

    private PathlabItems() {}
}
