package dev.mosberg.goofy_gadgets.fabric;

import dev.mosberg.goofy_gadgets.Constants;
import dev.mosberg.goofy_gadgets.content.IContentRegistrar;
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
import dev.mosberg.goofy_gadgets.fabric.platform.GoofyGadgetsFabricConfig;

public final class GoofyGadgetsContent implements IContentRegistrar {
    @Override
    public void registerBlock(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, name);
        ResourceKey<Block> key = ResourceKey.create(Registries.BLOCK, id);
        Registry.register(BuiltInRegistries.BLOCK, key,
            new Block(BlockBehaviour.Properties.of().setId(key).strength(1.5f)
                .lightLevel(state -> GoofyGadgetsFabricConfig.LAMP_LIGHT_LEVEL)));
    }

    @Override
    public void registerBlockItem(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, name);
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id);
        Block block = BuiltInRegistries.BLOCK.getValue(id);
        Registry.register(BuiltInRegistries.ITEM, key, new BlockItem(block, new Item.Properties().setId(key)));
    }

    @Override
    public void registerSword(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, name);
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id);
        Registry.register(BuiltInRegistries.ITEM, key,
            new Item(new Item.Properties().setId(key).stacksTo(1).sword(ToolMaterial.DIAMOND, 3.0f, -2.4f)));
    }

    @Override
    public void registerItem(String name) {
        Identifier id = Identifier.fromNamespaceAndPath(Constants.MOD_ID, name);
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, id);
        Registry.register(BuiltInRegistries.ITEM, key,
            new Item(new Item.Properties().setId(key).stacksTo(64)));
    }
}
