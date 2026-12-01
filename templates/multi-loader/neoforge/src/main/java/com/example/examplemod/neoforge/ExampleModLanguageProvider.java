package com.example.examplemod.neoforge;

import com.example.examplemod.Constants;
import net.minecraft.data.PackOutput;
import net.neoforged.neoforge.common.data.LanguageProvider;

public final class ExampleModLanguageProvider extends LanguageProvider {
    public ExampleModLanguageProvider(PackOutput output) {
        super(output, Constants.MOD_ID, "en_us");
    }

    @Override
    protected void addTranslations() {
        addBlock(ExampleModNeoForge.CRYSTAL_LAMP, "Crystal Lamp");
        addItem(ExampleModNeoForge.CRYSTAL_LAMP_ITEM, "Crystal Lamp");
        addItem(ExampleModNeoForge.CRYSTAL_SWORD, "Crystal Sword");
    }
}
