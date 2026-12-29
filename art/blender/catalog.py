"""What to render: characters by texture key, with their parts in drawing order, and still pictures."""

import effects
import embers
import heroes
import legends
import lords
import monsters
import abyss
import bastion
import brood
import pets
import recruits
import scenery
import bard
import mirror
import sea
import season
import sky
import story
import tactics
import secrets_of_stages as hidden
import squad
import tales
import trinkets
import village
import volcano
import warden

UNIT_STARS = (1, 2, 3)

CHARACTERS = {
    "commander": {
        "model": heroes.commander,
        "order": ["cloak", "legB", "legF", "armF.shoulder", "body", "head", "armB", "armF"],
    },
    "commander_grove": {
        "model": lords.grove_keeper,
        "scale": 0.93,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "commander_frost": {
        "model": lords.frost_king,
        "scale": 0.96,
        "order": ["cloak", "legB", "legF", "armF.shoulder", "body", "head", "armB", "armF"],
    },
    "commander_bard": {"model": bard.bard, "scale": 0.84, "order": ["cloak", "armB", "legB", "legF", "body", "head", "armF", "orb"]},
    "commander_shadow": {
        "model": lords.shadow_lord,
        "scale": 0.95,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_iron_vanguard": {
        "model": heroes.iron_vanguard,
        "film": {"attack": "mace", "hands": {"B": (-0.92, -0.25, 0.82), "F": (0.8, -0.5, 1.0)}, "carry": ("F",)},
        "stars": UNIT_STARS,
        "order": ["armF.shoulder", "legB", "armB", "legF", "body", "head", "armF"],
    },
    "unit_bark_guardian": {
        "model": heroes.bark_guardian,
        "stars": UNIT_STARS,
        "order": ["armF.shoulder", "armB", "legB", "legF", "body", "head", "armF"],
    },
    "unit_forest_ranger": {
        "model": heroes.forest_ranger,
        "film": {"attack": "bow", "hands": {"F": (0.68, -0.52, 1.13)}, "nock": (0.08, -0.28, 1.13), "carry": ("F", "B")},
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_void_acolyte": {
        "model": squad.void_acolyte,
        "film": {"attack": "staff", "hands": {"F": (0.76, -0.42, 1.12), "B": (-0.72, -0.42, 1.05)}, "upright": ("F",), "carry": ("F", "B")},
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_steel_gunner": {
        "model": squad.steel_gunner,
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armF"],
    },
    "unit_thorn_weaver": {
        "model": squad.thorn_weaver,
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_moss_colossus": {
        "model": squad.moss_colossus,
        "stars": UNIT_STARS,
        "scale": 0.96,
        "order": ["armF", "legF", "legB", "body", "head", "armB"],
    },
    "unit_void_archon": {
        "model": squad.void_archon,
        "stars": UNIT_STARS,
        "scale": 0.94,
        "order": ["wingB", "wingF", "tail", "armF.shoulder", "body", "head", "armF", "armB", "orb"],
    },
    "unit_frost_fox": {
        "model": recruits.frost_fox,
        "stars": UNIT_STARS,
        "order": ["tail", "cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_shadow_stalker": {
        "model": recruits.shadow_stalker,
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_mush_shaman": {
        "model": recruits.mush_shaman,
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_rune_tinker": {
        "model": recruits.rune_tinker,
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_frost_oracle": {
        "model": recruits.frost_oracle,
        "stars": UNIT_STARS,
        "scale": 0.97,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_ice_bear": {
        "model": recruits.ice_bear,
        "stars": UNIT_STARS,
        "scale": 0.95,
        "order": ["armF.shoulder", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_thorn_panther": {
        "model": legends.thorn_panther,
        "stars": UNIT_STARS,
        "order": ["tail", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_crystal_archer": {
        "model": legends.crystal_archer,
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_steel_duelist": {
        "model": legends.steel_duelist,
        "stars": UNIT_STARS,
        "scale": 0.96,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_storm_titan": {
        "model": legends.storm_titan,
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["orb", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_night_queen": {
        "model": legends.night_queen,
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["orb", "cloak", "body", "head", "armB", "armF"],
    },
    "unit_elder_stag": {
        "model": legends.elder_stag,
        "stars": UNIT_STARS,
        "scale": 0.94,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_magma_turtle": {
        "model": embers.magma_turtle,
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["cloak", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_flame_dancer": {
        "model": embers.flame_dancer,
        "stars": UNIT_STARS,
        "scale": 0.92,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_forge_smith": {
        "model": embers.forge_smith,
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_phoenix": {
        "model": embers.phoenix,
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["tail", "cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "ally_fire_sprite": {"model": embers.fire_sprite, "scale": 0.96, "order": ["armB", "legB", "legF", "body", "armF"]},
    "ally_shade": {"model": legends.shade, "scale": 0.96, "order": ["tail", "armB", "body", "armF"]},
    "ally_sprout": {"model": recruits.sprout, "order": ["armB", "legB", "legF", "body", "head", "armF"]},
    "ally_frost_turret": {"model": recruits.frost_turret, "order": ["body", "head", "armF"]},
    "ally_pet_fox": {"model": pets.fox, "scale": 0.96, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "ally_pet_owl": {"model": pets.owl, "scale": 0.96, "order": ["tail", "legB", "legF", "armB", "body", "head", "armF"]},
    "ally_pet_turtle": {"model": pets.turtle, "scale": 0.92, "order": ["armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_mist_slime": {"model": monsters.mist_slime, "scale": 0.82, "order": ["orb", "body", "orb.2"]},
    "enemy_forest_wolf": {
        "model": monsters.forest_wolf,
        "yaw": 62,
        "scale": 0.85,
        "order": ["legB", "legF", "tail", "body", "legF.near", "legB.near", "jaw", "head"],
    },
    "enemy_void_wraith": {
        "model": monsters.void_wraith,
        "order": ["tail", "armF.sleeve", "body", "head", "armB", "orb", "armF"],
    },
    "enemy_stone_golem": {
        "model": monsters.stone_golem,
        "scale": 0.92,
        "order": ["armF", "legF", "legB", "body", "head", "armB"],
    },
    "enemy_spore_bomb": {"model": brood.spore_bomb, "scale": 0.92, "order": ["legB", "legF", "orb", "body"]},
    "enemy_moss_witch": {"model": brood.moss_witch, "scale": 0.94, "order": ["body", "head", "armB", "orb", "armF"]},
    "enemy_shield_guard": {"model": brood.shield_guard, "scale": 0.98, "order": ["cloak", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_gold_champion": {"model": brood.gold_champion, "scale": 0.92, "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"]},
    "enemy_crystal_crab": {"model": abyss.crystal_crab, "scale": 0.79, "order": ["legB", "legF", "armB", "body", "head", "armF"]},
    "enemy_ember_imp": {"model": abyss.ember_imp, "scale": 0.96, "order": ["tail", "wingB", "wingF", "armB", "legB", "legF", "body", "head", "armF", "orb"]},
    "enemy_boss_crystal_dragon": {
        "model": abyss.crystal_dragon,
        "yaw": 20,
        "scale": 0.8,
        "order": ["tail", "wingB", "wingF", "legB", "legF", "body", "armB", "jaw", "head", "armF"],
    },
    "enemy_siege_ram": {
        "model": bastion.siege_ram,
        "yaw": 58,
        "scale": 0.86,
        "order": ["legB", "legF", "tail", "body", "legF.near", "legB.near", "head"],
    },
    "enemy_boss_frost_giant": {
        "model": bastion.frost_giant,
        "yaw": 14,
        "scale": 0.77,
        "order": ["armB", "legB", "legF", "body", "head", "jaw", "armF"],
    },
    "enemy_boss_mushroom_king": {"model": hidden.mushroom_king, "yaw": 14, "scale": 0.76, "order": ["armB", "legB", "legF", "body", "armF", "jaw", "head"]},
    "enemy_boss_mimic_king": {"model": hidden.mimic_king, "yaw": 20, "scale": 0.8, "order": ["legB", "legF", "body", "head", "jaw"]},
    "enemy_boss_shade_knight": {"model": hidden.shade_knight, "yaw": 16, "scale": 0.78, "order": ["cloak", "tail", "armB", "body", "head", "armF"]},
    "enemy_boss_snow_owl": {"model": hidden.snow_owl, "yaw": 14, "scale": 0.68, "order": ["tail", "armB", "legB", "legF", "body", "armF", "head"]},
    "enemy_cloud_ram": {"model": sky.cloud_ram, "scale": 0.94, "order": ["legB", "legF", "body", "head"]},
    "enemy_wind_hawk": {"model": sky.wind_hawk, "scale": 0.9, "order": ["tail", "wingB", "legB", "legF", "wingF", "body", "head", "orb"]},
    "enemy_boss_storm_lord": {"model": sky.storm_lord, "yaw": 16, "scale": 0.72, "order": ["armB", "tail", "body", "jaw", "head", "armF"]},
    "enemy_boss_sun_lion": {"model": sky.sun_lion, "yaw": 18, "scale": 0.74, "order": ["tail", "armB", "legB", "legF", "body", "cloak", "head", "armF"]},
    "enemy_shell_hermit": {"model": sea.shell_hermit, "scale": 0.82, "order": ["legB", "legF", "armB", "body", "head", "armF"]},
    "enemy_reef_shark": {"model": sea.reef_shark, "scale": 0.94, "order": ["tail", "armB", "legB", "legF", "body", "jaw", "head", "armF"]},
    "enemy_boss_kraken": {"model": sea.kraken, "yaw": 14, "scale": 0.72, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_boss_moon_jelly": {"model": sea.moon_jelly, "yaw": 14, "scale": 0.76, "order": ["tail", "armB", "body", "head", "armF"]},
    "enemy_mirror_guard": {"model": mirror.mirror_guard, "scale": 0.9, "order": ["armF", "legB", "legF", "body", "head", "armB"]},
    "enemy_glass_sprite": {"model": mirror.glass_sprite, "scale": 0.96, "order": ["wingB", "wingF", "armB", "body", "head", "armF"]},
    "enemy_boss_mirror_queen": {"model": mirror.mirror_queen, "yaw": 14, "scale": 0.72, "order": ["cloak", "armB", "body", "head", "armF"]},
    "enemy_boss_clock_rabbit": {"model": mirror.clock_rabbit, "yaw": 18, "scale": 0.8, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_basalt_beetle": {"model": volcano.basalt_beetle, "scale": 0.96, "order": ["legB", "legF", "body", "head"]},
    "enemy_cinder_bat": {"model": volcano.cinder_bat, "scale": 0.9, "order": ["wingB", "wingF", "tail", "body", "head"]},
    "enemy_boss_ancient_dragon": {
        "model": volcano.ancient_dragon,
        "yaw": 20,
        "scale": 0.7,
        "order": ["tail", "wingB", "wingF", "armB", "legB", "legF", "body", "jaw", "head", "armF"],
    },
    "enemy_boss_spring_turtle": {"model": volcano.spring_turtle, "yaw": 20, "scale": 0.78, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_boss_mist_treant": {
        "model": monsters.mist_treant,
        "yaw": 18,
        "scale": 0.83,
        "order": ["armF", "legB", "legF", "body", "jaw", "head", "armB"],
    },
    "enemy_boss_ruin_warden": {
        "model": warden.ruin_warden,
        "yaw": 20,
        "scale": 0.86,
        "order": ["armF.shoulder", "legB", "legF", "body", "head", "armB", "armF"],
    },
}

PICTURES = {
    **effects.PICTURES,
    **lords.PICTURES,
    **bard.PICTURES,
    **trinkets.PICTURES,
    **tales.PICTURES,
    **abyss.PROPS,
    **abyss.GROUND,
    **bastion.PROPS,
    **bastion.GROUND,
    **sky.PROPS,
    **sky.GROUND,
    **sky.ITEMS,
    **sea.PROPS,
    **sea.GROUND,
    **sea.ITEMS,
    **mirror.PROPS,
    **season.PROPS,
    **mirror.GROUND,
    **mirror.ITEMS,
    **volcano.PROPS,
    **volcano.GROUND,
    **volcano.ITEMS,
    **story.PICTURES,
    **tactics.PICTURES,
    **village.PICTURES,
    "prop_forest_tree": scenery.pine,
    "prop_forest_oak": scenery.oak,
    "prop_forest_bush": scenery.bush,
    "prop_forest_rock": scenery.boulder,
    "prop_forest_stump": scenery.stump,
    "prop_forest_mushroom": scenery.mushrooms,
    "prop_forest_grass": scenery.grass,
    "prop_forest_fern": scenery.fern,
    "ground_forest": scenery.forest_floor,
    "ground_forest_path": scenery.forest_path,
    "prop_ruin_pillar": scenery.pillar,
    "prop_ruin_column": scenery.column,
    "prop_ruin_rubble": scenery.rubble,
    "prop_ruin_brazier": scenery.brazier,
    "prop_ruin_urn": scenery.urn,
    "prop_ruin_grass": scenery.dry_grass,
    "prop_ruin_bramble": scenery.bramble,
    "ground_ruin": scenery.ruin_floor,
    "ground_ruin_path": scenery.ruin_path,
}
