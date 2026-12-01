package com.example.examplemod.neoforge;

import com.example.examplemod.CommonClass;
import com.example.examplemod.Constants;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.neoforged.neoforge.registries.DeferredBlock;
import net.neoforged.neoforge.registries.DeferredItem;
import net.neoforged.neoforge.registries.DeferredRegister;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.item.ToolMaterial;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.data.event.GatherDataEvent;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.config.ModConfig;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.gametest.framework.GameTestHelper;
import net.neoforged.neoforge.registries.DeferredHolder;

import java.util.function.Consumer;
import com.example.examplemod.neoforge.network.ExampleModNetworking;
import net.neoforged.neoforge.attachment.AttachmentType;
import com.mojang.serialization.Codec;
import net.neoforged.neoforge.registries.DeferredRegister;
import net.neoforged.neoforge.registries.NeoForgeRegistries;

@Mod(Constants.MOD_ID)
public final class ExampleModNeoForge {
    private static final DeferredRegister.Blocks BLOCKS = DeferredRegister.createBlocks(Constants.MOD_ID);
    private static final DeferredRegister.Items ITEMS = DeferredRegister.createItems(Constants.MOD_ID);
    public static final DeferredBlock<Block> CRYSTAL_LAMP = BLOCKS.registerSimpleBlock(
        "crystal_lamp",
        properties -> properties
            .setId(ResourceKey.create(Registries.BLOCK, Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_lamp")))
            .strength(1.5f)
            .lightLevel(state -> ExampleModConfig.LAMP_LIGHT_LEVEL.get()));
    public static final DeferredItem<net.minecraft.world.item.BlockItem> CRYSTAL_LAMP_ITEM =
        ITEMS.registerSimpleBlockItem("crystal_lamp", CRYSTAL_LAMP);
    public static final DeferredItem<Item> CRYSTAL_SWORD = ITEMS.registerItem(
        "crystal_sword",
        properties -> new Item(properties
            .setId(ResourceKey.create(Registries.ITEM, Identifier.fromNamespaceAndPath(Constants.MOD_ID, "crystal_sword")))
            .stacksTo(1)
            .sword(ToolMaterial.DIAMOND, 3.0f, -2.4f)));
    private static final DeferredRegister<Consumer<GameTestHelper>> TEST_FUNCTIONS =
        DeferredRegister.create(BuiltInRegistries.TEST_FUNCTION, Constants.MOD_ID);
    public static final DeferredHolder<Consumer<GameTestHelper>, Consumer<GameTestHelper>> CRYSTAL_LAMP_LIGHT =
        TEST_FUNCTIONS.register("crystal_lamp_light", () -> (Consumer<GameTestHelper>) helper -> {
            BlockPos pos = new BlockPos(1, 1, 1);
            helper.setBlock(pos, CRYSTAL_LAMP.get());
            helper.assertTrue(helper.getBlockState(pos).getLightEmission() >= 12,
                "Crystal lamp must emit light level 12 or higher");
            helper.succeed();
        });
    private static final DeferredRegister<AttachmentType<?>> ATTACHMENT_TYPES =
        DeferredRegister.create(NeoForgeRegistries.ATTACHMENT_TYPES, Constants.MOD_ID);
    public static final net.neoforged.neoforge.registries.DeferredHolder<AttachmentType<?>, AttachmentType<Integer>> CRYSTAL_SCORE =
        ATTACHMENT_TYPES.register("crystal_score", () ->
            AttachmentType.builder(() -> 0)
                .serialize(Codec.INT.fieldOf("crystal_score"))
                .copyOnDeath()
                .build());

    public ExampleModNeoForge(IEventBus modEventBus, ModContainer modContainer) {
        CommonClass.init();
        modContainer.registerConfig(ModConfig.Type.LOCAL, ExampleModConfig.SPEC);
        modEventBus.addListener(GatherDataEvent.Client.class, event ->
            event.createProvider(ExampleModLanguageProvider::new));
        modEventBus.addListener(RegisterPayloadHandlersEvent.class,
            ExampleModNetworking::register);
        BLOCKS.register(modEventBus);
        ITEMS.register(modEventBus);
        TEST_FUNCTIONS.register(modEventBus);
        ATTACHMENT_TYPES.register(modEventBus);
    }
}
