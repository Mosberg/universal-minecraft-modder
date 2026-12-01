package dev.mosberg.goofy_gadgets.fabric;

import dev.mosberg.goofy_gadgets.CommonClass;
import dev.mosberg.goofy_gadgets.content.ModContent;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.resources.Identifier;
import net.fabricmc.api.ModInitializer;
import dev.mosberg.goofy_gadgets.fabric.network.GoofyGadgetsNetworking;
import dev.mosberg.goofy_gadgets.fabric.dev.GoofyGadgetsBridge;
import dev.mosberg.goofy_gadgets.fabric.GoofyGadgetsPlayerAttachment;

import java.util.function.Consumer;

public final class GoofyGadgetsFabric implements ModInitializer {
    @Override
    public void onInitialize() {
        CommonClass.init();
        ModContent.register(new GoofyGadgetsContent());
        GoofyGadgetsNetworking.registerServer();
        GoofyGadgetsBridge.startIfDevelopment();
        Registry.register(BuiltInRegistries.TEST_FUNCTION,
            Identifier.fromNamespaceAndPath(dev.mosberg.goofy_gadgets.Constants.MOD_ID, "crystal_lamp_light"),
            (Consumer<GameTestHelper>) helper -> {
                BlockPos pos = new BlockPos(1, 1, 1);
                helper.setBlock(pos, net.minecraft.core.registries.BuiltInRegistries.BLOCK
                    .getValue(Identifier.fromNamespaceAndPath(dev.mosberg.goofy_gadgets.Constants.MOD_ID, "crystal_lamp")));
                helper.assertTrue(helper.getBlockState(pos).getLightEmission() >= 12,
                    "Crystal lamp must emit light level 12 or higher");
                helper.succeed();
            });
    }
}
