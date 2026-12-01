package dev.mosberg.goofy_gadgets.neoforge;

import dev.mosberg.goofy_gadgets.Constants;
import dev.mosberg.goofy_gadgets.content.ModContent;
import net.minecraft.data.PackOutput;
import net.neoforged.neoforge.common.data.LanguageProvider;

public final class GoofyGadgetsLanguageProvider extends LanguageProvider {
    public GoofyGadgetsLanguageProvider(PackOutput output) {
        super(output, Constants.MOD_ID, "en_us");
    }

    @Override
    protected void addTranslations() {
        addBlock(GoofyGadgetsNeoForge.CRYSTAL_LAMP, "Crystal Lamp");
        addItem(GoofyGadgetsNeoForge.CRYSTAL_LAMP_ITEM, "Crystal Lamp");
        addItem(GoofyGadgetsNeoForge.CRYSTAL_SWORD, "Crystal Sword");
        for (String block : ModContent.BLOCKS) {
            add("block." + Constants.MOD_ID + "." + block, titleCase(block));
            add("item." + Constants.MOD_ID + "." + block, titleCase(block));
        }
        for (String item : ModContent.ITEMS) {
            add("item." + Constants.MOD_ID + "." + item, titleCase(item));
        }
    }

    private static String titleCase(String value) {
        String[] parts = value.split("_");
        StringBuilder result = new StringBuilder();
        for (String part : parts) {
            if (!result.isEmpty()) result.append(' ');
            if (!part.isEmpty()) result.append(Character.toUpperCase(part.charAt(0))).append(part.substring(1));
        }
        return result.toString();
    }
}
