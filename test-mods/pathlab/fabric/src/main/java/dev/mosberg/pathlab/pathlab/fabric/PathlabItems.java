package dev.mosberg.pathlab.pathlab.fabric;

import dev.mosberg.pathlab.pathlab.Constants;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.Item;
import org.jspecify.annotations.NonNull;

import java.util.Objects;

public final class PathlabItems {
    public static final @NonNull Identifier PATHLAB_TOKEN_ID =
        Objects.requireNonNull(Identifier.fromNamespaceAndPath(Constants.MOD_ID, "pathlab_token"));
    public static final @NonNull ResourceKey<Item> PATHLAB_TOKEN_KEY =
        Objects.requireNonNull(ResourceKey.create(Registries.ITEM, PATHLAB_TOKEN_ID));
    public static final Item PATHLAB_TOKEN =
        register(
            BuiltInRegistries.ITEM,
            PATHLAB_TOKEN_KEY,
            new Item(new Item.Properties().setId(PATHLAB_TOKEN_KEY).stacksTo(64)));

    private PathlabItems() {}

    @SuppressWarnings("null")
    private static <T> T register(Registry<T> registry, ResourceKey<T> key, T value) {
        return Registry.register(registry, key, value);
    }
}
