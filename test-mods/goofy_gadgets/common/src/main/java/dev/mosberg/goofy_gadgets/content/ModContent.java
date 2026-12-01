package dev.mosberg.goofy_gadgets.content;

/** Loader-neutral content declaration shared by every loader entry point. */
public final class ModContent {
    public static final String[] BLOCKS = {
        "rubber_chicken_block",
        "emergency_disco_block",
        "confetti_cannon_block",
        "suspicious_toast_oven",
        "rubber_duck_pond",
        "wobble_physics_block",
        "tiny_crown_pedestal",
        "nonsense_beacon",
        "bouncy_office_chair",
        "mystery_present",
        "floppy_disk_block",
        "loading_spinner",
        "rubber_band_boost_pad",
        "neon_toilet",
        "keyboard_tree",
        "penguin_cage",
        "reverse_snowman",
        "haunted_toaster",
        "moon_cheese",
        "giant_dice",
        "clown_traffic_cone",
        "runaway_laptop",
        "office_plant",
        "birthday_cake",
        "sock_launcher",
        "evil_frying_pan",
        "tiny_black_hole",
        "banana_peel",
        "infinite_muffin",
        "question_mark_machine"
    };

    public static final String[] ITEMS = {
        "rubber_chicken",
        "screaming_potato",
        "wobble_wand",
        "tiny_crown",
        "whoopee_cushion",
        "banjo_of_mild_annoyance",
        "gravity_spoon",
        "pocket_disco",
        "suspicious_toast",
        "cosmic_jellybeans",
        "confetti_cannon",
        "nonsense_key",
        "floppy_disk",
        "loading_spinner_item",
        "rubber_band",
        "neon_burger",
        "keyboard_key",
        "penguin_egg",
        "reverse_snowball",
        "haunted_bread",
        "moon_cheese_slice",
        "giant_dice_item",
        "clown_horn",
        "runaway_laptop_item",
        "office_plant_seed",
        "birthday_candle",
        "sock",
        "frying_pan",
        "tiny_black_hole_item",
        "banana_peel_item",
        "muffin",
        "question_mark"
    };

    public static void register(IContentRegistrar registrar) {
        registrar.registerBlock("crystal_lamp");
        registrar.registerBlockItem("crystal_lamp");
        registrar.registerSword("crystal_sword");
        for (String block : BLOCKS) {
            registrar.registerBlock(block);
            registrar.registerBlockItem(block);
        }
        for (String item : ITEMS) {
            registrar.registerItem(item);
        }
    }

    private ModContent() {}
}
