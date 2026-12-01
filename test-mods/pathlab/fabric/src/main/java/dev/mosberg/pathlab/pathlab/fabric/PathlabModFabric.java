package dev.mosberg.pathlab.pathlab.fabric;

import dev.mosberg.pathlab.pathlab.CommonClass;
import net.fabricmc.api.ModInitializer;

public final class PathlabModFabric implements ModInitializer {
    @Override
    public void onInitialize() {
        CommonClass.init();
        PathlabItems.PATHLAB_TOKEN.asItem();
    }
}
