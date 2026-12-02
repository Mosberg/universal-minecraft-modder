package com.example.examplemod.content;

/** Loader-neutral registration contract for the template's sample content. */
public interface IContentRegistrar {
    void registerBlock(String name);

    void registerBlockItem(String name);

    void registerSword(String name);

    /** Award experience points to the player. */
    default void awardXp(int amount) {
        if (amount <= 0) return;
        // XP awarding is handled by the skill system;
        // subclasses may override with content-specific logic.
    }

    /** Get the current skill level for this content type. */
    default int getSkillLevel() {
        return 1;
    }

    /** Get the current XP for this content type. */
    default int getSkillXp() {
        return 0;
    }
}
