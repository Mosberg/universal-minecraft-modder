package com.example.examplemod.content;

/** Loader-neutral content declaration shared by every loader entry point. */
public final class ModContent {
    public static void register(IContentRegistrar registrar) {
        registrar.registerBlock("crystal_lamp");
        registrar.registerBlockItem("crystal_lamp");
        registrar.registerSword("crystal_sword");
    }

    private ModContent() {}
}
