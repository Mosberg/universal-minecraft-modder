package com.example.examplemod.fabric;

import com.example.examplemod.CommonClass;
import net.fabricmc.api.ModInitializer;

public final class ExampleModFabric implements ModInitializer {
    @Override
    public void onInitialize() {
        CommonClass.init();
    }
}
