package com.example.examplemod.fabric;

import com.example.examplemod.CommonClass;
import com.example.examplemod.content.ModContent;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.resources.Identifier;
import net.fabricmc.api.ModInitializer;
import com.example.examplemod.fabric.network.ExampleModNetworking;
import com.example.examplemod.fabric.dev.ExampleModBridge;
import com.example.examplemod.fabric.ExampleModPlayerAttachment;

import java.util.function.Consumer;

public final class ExampleModFabric implements ModInitializer {
    @Override
    public void onInitialize() {
        CommonClass.init();
        ModContent.register(new ExampleModContent());
        ExampleModNetworking.registerServer();
        ExampleModBridge.startIfDevelopment();
        Registry.register(BuiltInRegistries.TEST_FUNCTION,
            Identifier.fromNamespaceAndPath(com.example.examplemod.Constants.MOD_ID, "crystal_lamp_light"),
            (Consumer<GameTestHelper>) helper -> {
                BlockPos pos = new BlockPos(1, 1, 1);
                helper.setBlock(pos, net.minecraft.core.registries.BuiltInRegistries.BLOCK
                    .getValue(Identifier.fromNamespaceAndPath(com.example.examplemod.Constants.MOD_ID, "crystal_lamp")));
                helper.assertTrue(helper.getBlockState(pos).getLightEmission() >= 12,
                    "Crystal lamp must emit light level 12 or higher");
                helper.succeed();
            });
    }
}
