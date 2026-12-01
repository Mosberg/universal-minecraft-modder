package com.example.examplemod.neoforge;

import com.example.examplemod.CommonClass;
import com.example.examplemod.Constants;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;

@Mod(Constants.MOD_ID)
public final class ExampleModNeoForge {
    public ExampleModNeoForge(IEventBus modEventBus) {
        CommonClass.init();
    }
}
