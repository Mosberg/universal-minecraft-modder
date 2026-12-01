#!/usr/bin/env python3
"""Generate original procedural Goofy Gadgets 26.3 textures."""

from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
BLOCK_DIR = ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "block"
ITEM_DIR = ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "item"

BLOCKS = (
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
    "question_mark_machine",
)

ITEMS = (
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
    "question_mark",
)


def block_texture(name: str, seed: int) -> None:
    rng = random.Random(seed)
    image = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    colors = [
        (255, 90, 180, 255),
        (70, 220, 255, 255),
        (255, 230, 70, 255),
        (125, 255, 150, 255),
        (160, 110, 255, 255),
    ]
    base = colors[rng.randrange(len(colors))]
    draw.rectangle((0, 0, 15, 15), fill=base)
    for _ in range(18):
        x = rng.randrange(16)
        y = rng.randrange(16)
        color = colors[rng.randrange(len(colors))]
        draw.rectangle((x, y, min(15, x + rng.randrange(1, 3)), min(15, y + rng.randrange(1, 3))), fill=color)
    for x in range(0, 16, 4):
        draw.line((x, 0, x, 15), fill=(35, 35, 55, 120), width=1)
    for y in range(0, 16, 4):
        draw.line((0, y, 15, y), fill=(35, 35, 55, 120), width=1)
    image.save(BLOCK_DIR / f"{name}.png")


def item_texture(name: str, seed: int) -> None:
    rng = random.Random(seed)
    image = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    primary = (rng.randrange(80, 256), rng.randrange(80, 256), rng.randrange(80, 256), 255)
    secondary = (rng.randrange(80, 256), rng.randrange(80, 256), rng.randrange(80, 256), 255)
    draw.polygon([(8, 1), (14, 6), (13, 13), (8, 15), (2, 12), (1, 5)], fill=primary)
    draw.ellipse((5, 4, 11, 10), fill=secondary)
    for point in ((3, 3), (12, 4), (11, 12), (4, 13)):
        draw.rectangle((point[0], point[1], point[0] + 1, point[1] + 1), fill=(255, 255, 255, 255))
    draw.line((2, 14, 14, 2), fill=(35, 35, 55, 220), width=1)
    image.save(ITEM_DIR / f"{name}.png")


def main() -> None:
    BLOCK_DIR.mkdir(parents=True, exist_ok=True)
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    for index, name in enumerate(BLOCKS):
        block_texture(name, 9000 + index)
    for index, name in enumerate(ITEMS):
        item_texture(name, 12000 + index)
    item_texture("crystal_sword", 18000)
    item_texture("crystal_lamp", 18001)
    block_texture("crystal_lamp", 18002)
    extra_dirs = (
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "entity",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "gui",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "particle",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "painting",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "mob_effect",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "map",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "environment",
        ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures" / "colormap",
    )
    for directory in extra_dirs:
        directory.mkdir(parents=True, exist_ok=True)
    extras = {
        "entity/goofy_slime.png": (90, 220, 180, 255),
        "gui/goofy_tab.png": (180, 90, 255, 255),
        "particle/confetti.png": (255, 220, 80, 255),
        "painting/goofy_painting.png": (255, 120, 220, 255),
        "mob_effect/goofy_bounce.png": (120, 255, 180, 255),
        "map/goofy_map.png": (255, 170, 100, 255),
        "environment/goofy_sky.png": (100, 160, 255, 255),
        "colormap/goofy_colormap.png": (210, 130, 255, 255),
    }
    base = ROOT / "fabric" / "src" / "main" / "resources" / "assets" / "goofy_gadgets" / "textures"
    for relative, color in extras.items():
        image = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        draw.rectangle((1, 1, 14, 14), fill=color)
        draw.line((1, 14, 14, 1), fill=(255, 255, 255, 220), width=2)
        image.save(base / relative)


if __name__ == "__main__":
    main()
