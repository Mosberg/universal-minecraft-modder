package com.example.examplemod.content;

/** Loader-neutral content declaration shared by every loader entry point. */
public final class ModContent {
    public static void register(IContentRegistrar registrar) {
        registrar.registerBlock("crystal_lamp");
        registrar.registerBlockItem("crystal_lamp");
        registrar.registerSword("crystal_sword");
        registrar.awardXp(100); // Award XP for content registration
    }

    // Skill progression fields
    public static int skillLevel = 1;
    public static int skillXp = 0;
    public static int skillXpToLevel = 100; // XP needed for level 2

    private ModContent() {}
}
