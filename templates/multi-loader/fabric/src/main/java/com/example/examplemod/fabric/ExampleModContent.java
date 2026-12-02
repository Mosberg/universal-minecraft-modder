package com.example.examplemod.fabric;

import com.example.examplemod.Constants;
import com.example.examplemod.content.IContentRegistrar;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.Identifier;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.item.ToolMaterial;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import com.example.examplemod.fabric.platform.ExampleModFabricConfig;

import java.util.Objects;
import net.minecraft.world.entity.player.PlayerEntity;
import net.minecraft.world.entity.ExperienceOrbEntity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.level.Level;

public final class ExampleModContent implements IContentRegistrar {
    @Override
    public void registerBlock(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, Objects.requireNonNull(name));
        ResourceKey<Block> key = ResourceKey.create(Registries.BLOCK, id);
        register(BuiltInRegistries.BLOCK, key,
            new Block(BlockBehaviour.Properties.of().setId(key).strength(1.5f)
                .lightLevel(state -> ExampleModFabricConfig.LAMP_LIGHT_LEVEL)));
    }

    @Override
    public void registerBlockItem(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, Objects.requireNonNull(name));
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id);
        Block block = BuiltInRegistries.BLOCK.getValue(id);
        register(BuiltInRegistries.ITEM, key, new BlockItem(block, new Item.Properties().setId(key)));
    }

    @Override
    public void registerSword(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, Objects.requireNonNull(name));
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id);
        register(BuiltInRegistries.ITEM, key,
            new Item(new Item.Properties().setId(key).stacksTo(1).sword(ToolMaterial.DIAMOND, 3.0f, -2.4f)));
    }

    @Override
    public void awardXp(int amount) {
        if (amount <= 0) return;
        // Award XP to the player (will be called from game test or world interaction)
        // For now, log the XP amount
        Constants.LOGGER.info("Awarded {} XP for content interaction", amount);
    }

    @Override
    public int getSkillLevel() {
        return ModContent.skillLevel;
    }

    @Override
    public int getSkillXp() {
        return ModContent.skillXp;
    }

    @SuppressWarnings("null")
    private static <T> void register(Registry<T> registry, ResourceKey<T> key, T value) {
        Registry.register(registry, key, value);
    }
}
