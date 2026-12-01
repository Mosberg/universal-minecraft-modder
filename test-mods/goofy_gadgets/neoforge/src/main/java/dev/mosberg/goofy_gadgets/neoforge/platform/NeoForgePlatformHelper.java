package dev.mosberg.goofy_gadgets.neoforge.platform;

import dev.mosberg.goofy_gadgets.platform.services.IPlatformHelper;
import net.neoforged.fml.ModList;
import net.neoforged.fml.loading.FMLEnvironment;
import dev.mosberg.goofy_gadgets.neoforge.GoofyGadgetsConfig;

public final class NeoForgePlatformHelper implements IPlatformHelper {
    @Override
    public String getPlatformName() {
        return "NeoForge";
    }

    @Override
    public boolean isModLoaded(String modId) {
        return ModList.get().isLoaded(modId);
    }

    @Override
    public boolean isDevelopmentEnvironment() {
        return !FMLEnvironment.isProduction();
    }

    @Override
    public int getLampLightLevel() {
        return GoofyGadgetsConfig.LAMP_LIGHT_LEVEL.get();
    }
}
