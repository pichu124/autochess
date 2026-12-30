"""What to render: characters by texture key, with their parts in drawing order, and still pictures."""

import answers
import effects
import embers
import gods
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
        "film": {"attack": "slash", "hands": {"F": (0.7, -0.44, 0.98), "B": (-0.69, -0.17, 0.77)}},
        "order": ["cloak", "legB", "legF", "armF.shoulder", "body", "head", "armB", "armF"],
    },
    "commander_grove": {
        "model": lords.grove_keeper,
        "film": {"attack": "staff", "hands": {"F": (0.76, -0.46, 1.04), "B": (-0.66, -0.24, 0.87)}, "upright": ("F",), "carry": ("F",)},
        "scale": 0.93,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "commander_frost": {
        "model": lords.frost_king,
        "film": {"attack": "hammer", "hands": {"F": (0.79, -0.46, 0.98), "B": (-0.73, -0.19, 0.77)}, "carry": ("F",)},
        "scale": 0.96,
        "order": ["cloak", "legB", "legF", "armF.shoulder", "body", "head", "armB", "armF"],
    },
    "commander_bard": {"model": bard.bard, "film": {"attack": "strum", "hands": {"B": (-0.6, -0.36, 0.98)}, "carry": ("F", "B"), "follow": {"orb": "body"}}, "scale": 0.84, "order": ["cloak", "armB", "legB", "legF", "body", "head", "armF", "orb"]},
    "commander_shadow": {
        "model": lords.shadow_lord,
        "film": {"attack": "staff", "hands": {"F": (0.78, -0.46, 1.1), "B": (-0.72, -0.26, 0.96)}, "upright": ("F",), "carry": ("F",)},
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
        "film": {"attack": "shield", "hands": {"B": (-0.85, -0.25, 0.65)}, "carry": ("F",)},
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
        "film": {"attack": "gun", "hands": {}, "carry": ("F",)},
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armF"],
    },
    "unit_thorn_weaver": {
        "model": squad.thorn_weaver,
        "film": {"attack": "staff", "hands": {"F": (0.88, -0.35, 1.42), "B": (-0.34, -0.46, 0.9)}, "carry": ("F",), "follow": {"cloak": "head"}},
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_moss_colossus": {
        "model": squad.moss_colossus,
        "film": {"lie": 0.25, "attack": "smash", "hands": {}, "stride": 24},
        "stars": UNIT_STARS,
        "scale": 0.96,
        "order": ["armF", "legF", "legB", "body", "head", "armB"],
    },
    "unit_void_archon": {
        "model": squad.void_archon,
        "film": {"attack": "staff", "hands": {"F": (0.88, -0.62, 1.28), "B": (-0.59, -0.69, 1.21)}, "flies": True, "follow": {"orb": "armF", "tail": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.94,
        "order": ["wingB", "wingF", "tail", "armF.shoulder", "body", "head", "armF", "armB", "orb"],
    },
    "unit_frost_fox": {
        "model": recruits.frost_fox,
        "film": {"lie": 0.25, "attack": "thrust", "hands": {"F": (0.8, -0.48, 1.24), "B": (-0.68, -0.48, 0.94)}},
        "stars": UNIT_STARS,
        "order": ["tail", "cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_shadow_stalker": {
        "model": recruits.shadow_stalker,
        "film": {"attack": "twin", "hands": {"F": (0.82, -0.5, 1.34), "B": (-0.82, -0.5, 1.0)}},
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_mush_shaman": {
        "model": recruits.mush_shaman,
        "film": {"attack": "staff", "hands": {"F": (0.76, -0.44, 1.12), "B": (-0.66, -0.34, 1.1)}, "upright": ("F",), "carry": ("F",), "stride": 26},
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_rune_tinker": {
        "model": recruits.rune_tinker,
        "film": {"attack": "hammer", "hands": {"F": (0.88, -0.46, 1.1), "B": (-0.75, -0.48, 0.68)}, "carry": ("F",)},
        "stars": UNIT_STARS,
        "order": ["legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_frost_oracle": {
        "model": recruits.frost_oracle,
        "film": {"attack": "staff", "hands": {"F": (0.8, -0.46, 1.16), "B": (-0.72, -0.42, 1.14)}, "upright": ("F",), "carry": ("F", "B"), "stride": 20, "follow": {"cloak": "head"}},
        "stars": UNIT_STARS,
        "scale": 0.97,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_ice_bear": {
        "model": recruits.ice_bear,
        "film": {"attack": "hammer", "hands": {"F": (1.08, -0.56, 1.26), "B": (-1.0, -0.46, 0.76)}, "carry": ("F",), "stride": 28},
        "stars": UNIT_STARS,
        "scale": 0.95,
        "order": ["armF.shoulder", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_thorn_panther": {
        "model": legends.thorn_panther,
        "film": {"attack": "twin", "hands": {"F": (0.8, -0.5, 1.24), "B": (-0.8, -0.5, 1.0)}},
        "stars": UNIT_STARS,
        "order": ["tail", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_crystal_archer": {
        "model": legends.crystal_archer,
        "film": {"attack": "bow", "hands": {"F": (0.86, -0.62, 1.22)}, "nock": (-0.3, -0.62, 1.22), "carry": ("F", "B")},
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "head", "armF", "armB"],
    },
    "unit_steel_duelist": {
        "model": legends.steel_duelist,
        "film": {"attack": "thrust", "hands": {"F": (0.88, -0.46, 1.12), "B": (-0.5, -0.42, 0.9)}},
        "stars": UNIT_STARS,
        "scale": 0.96,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_storm_titan": {
        "model": legends.storm_titan,
        "film": {"attack": "smash", "hands": {}, "stride": 28, "follow": {"orb": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["orb", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_night_queen": {
        "model": legends.night_queen,
        "film": {"attack": "staff", "hands": {"F": (0.8, -0.44, 1.2), "B": (-0.78, -0.42, 1.3)}, "flies": True, "upright": ("F",), "follow": {"cloak": "head", "orb": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["orb", "cloak", "body", "head", "armB", "armF"],
    },
    "unit_elder_stag": {
        "model": legends.elder_stag,
        "film": {"attack": "staff", "hands": {"F": (0.82, -0.46, 1.18), "B": (-0.78, -0.4, 1.18)}, "upright": ("F",), "carry": ("F",)},
        "stars": UNIT_STARS,
        "scale": 0.94,
        "order": ["cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_magma_turtle": {
        "model": embers.magma_turtle,
        "film": {"attack": "claws", "hands": {"F": (0.9, -0.6, 1.0), "B": (-0.9, -0.6, 0.95)}, "stride": 26, "follow": {"cloak": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["cloak", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_flame_dancer": {
        "model": embers.flame_dancer,
        "film": {"attack": "twin", "hands": {"F": (0.78, -0.5, 1.28), "B": (-0.78, -0.5, 1.02)}, "follow": {"cloak": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.92,
        "order": ["cloak", "legB", "legF", "armB", "body", "head", "armF"],
    },
    "unit_forge_smith": {
        "model": embers.forge_smith,
        "film": {"attack": "hammer", "hands": {"F": (0.86, -0.46, 1.06), "B": (-0.82, -0.44, 0.9)}, "carry": ("F",), "follow": {"cloak": "body"}},
        "stars": UNIT_STARS,
        "order": ["cloak", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_phoenix": {
        "model": embers.phoenix,
        "film": {"attack": "staff", "hands": {"F": (0.8, -0.46, 1.14), "B": (-0.74, -0.42, 1.26)}, "upright": ("F",), "carry": ("F",), "follow": {"cloak": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["tail", "cloak", "legB", "legF", "body", "head", "armB", "armF"],
    },
    "unit_time_maiden": {
        "model": gods.time_maiden,
        "film": {"attack": "staff", "hands": {"F": (0.8, -0.44, 1.16), "B": (-0.76, -0.42, 1.3)}, "flies": True, "upright": ("F",), "follow": {"cloak": "head", "orb": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.9,
        "order": ["orb", "cloak", "body", "head", "armB", "armF"],
    },
    "unit_fortune_god": {
        "model": gods.fortune_god,
        "film": {"attack": "staff", "hands": {"F": (0.84, -0.48, 1.12), "B": (-0.8, -0.44, 1.06)}, "carry": ("F", "B"), "stride": 24, "follow": {"orb": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.92,
        "order": ["orb", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_dragon_king": {
        "model": gods.dragon_king,
        "film": {"attack": "staff", "hands": {"F": (0.9, -0.48, 1.14), "B": (-0.84, -0.42, 1.04)}, "upright": ("F",), "carry": ("F", "B"), "stride": 28, "follow": {"cloak": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.88,
        "order": ["tail", "cloak", "legB", "legF", "body", "armB", "head", "armF"],
    },
    "unit_echo_thief": {
        "model": gods.echo_thief,
        "film": {"attack": "twin", "hands": {"F": (0.74, -0.46, 1.18), "B": (-0.74, -0.46, 1.02)}, "follow": {"cloak": "body", "orb": "body"}},
        "stars": UNIT_STARS,
        "scale": 0.92,
        "order": ["orb", "cloak", "legB", "legF", "armB", "body", "head", "armF"],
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
        "film": {"attack": "claws", "hands": {"F": (0.96, -0.5, 0.94), "B": (-0.96, -0.5, 0.94)}, "stride": 24, "cell": 360},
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
        "film": {"attack": "hammer", "hands": {"F": (1.16, -0.42, 0.98), "B": (-1.16, -0.42, 0.98)}, "carry": ("F",), "stride": 26, "cell": 360},
        "yaw": 14,
        "scale": 0.77,
        "order": ["armB", "legB", "legF", "body", "head", "jaw", "armF"],
    },
    "enemy_boss_mushroom_king": {"model": hidden.mushroom_king, "film": {"attack": "smash", "hands": {"F": (1.2, -0.5, 0.64), "B": (-1.2, -0.5, 0.64)}, "stride": 24, "follow": {"jaw": "body"}, "cell": 360}, "yaw": 14, "scale": 0.76, "order": ["armB", "legB", "legF", "body", "armF", "jaw", "head"]},
    "enemy_boss_mimic_king": {"model": hidden.mimic_king, "film": {"attack": "bite", "hands": {}, "stride": 22, "cell": 360}, "yaw": 20, "scale": 0.8, "order": ["legB", "legF", "body", "head", "jaw"]},
    "enemy_boss_shade_knight": {"model": hidden.shade_knight, "film": {"attack": "slash", "hands": {"F": (1.12, -0.44, 1.12), "B": (-1.12, -0.44, 1.12)}, "flies": True, "follow": {"tail": "body"}, "cell": 360}, "yaw": 16, "scale": 0.78, "order": ["cloak", "tail", "armB", "body", "head", "armF"]},
    "enemy_boss_snow_owl": {"model": hidden.snow_owl, "film": {"lie": 0.25, "attack": "claws", "hands": {}, "stride": 24, "cell": 360}, "yaw": 14, "scale": 0.68, "order": ["tail", "armB", "legB", "legF", "body", "armF", "head"]},
    "enemy_cloud_ram": {"model": sky.cloud_ram, "scale": 0.94, "order": ["legB", "legF", "body", "head"]},
    "enemy_wind_hawk": {"model": sky.wind_hawk, "scale": 0.9, "order": ["tail", "wingB", "legB", "legF", "wingF", "body", "head", "orb"]},
    "enemy_boss_storm_lord": {"model": sky.storm_lord, "film": {"attack": "smash", "hands": {"F": (1.16, -0.44, 1.5), "B": (-1.16, -0.44, 1.2)}, "flies": True, "follow": {"tail": "body"}, "cell": 360}, "yaw": 16, "scale": 0.72, "order": ["armB", "tail", "body", "jaw", "head", "armF"]},
    "enemy_boss_sun_lion": {"model": sky.sun_lion, "film": {"attack": "claws", "hands": {"F": (1.02, -0.42, 1.2), "B": (-1.02, -0.42, 1.0)}, "follow": {"cloak": "head"}, "cell": 360}, "yaw": 18, "scale": 0.74, "order": ["tail", "armB", "legB", "legF", "body", "cloak", "head", "armF"]},
    "enemy_shell_hermit": {"model": sea.shell_hermit, "scale": 0.82, "order": ["legB", "legF", "armB", "body", "head", "armF"]},
    "enemy_reef_shark": {"model": sea.reef_shark, "scale": 0.94, "order": ["tail", "armB", "legB", "legF", "body", "jaw", "head", "armF"]},
    "enemy_boss_kraken": {"model": sea.kraken, "film": {"attack": "smash", "hands": {}, "stride": 14, "follow": {"tail": "body"}, "cell": 360}, "yaw": 14, "scale": 0.72, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_boss_moon_jelly": {"model": sea.moon_jelly, "film": {"attack": "staff", "hands": {}, "flies": True, "cell": 360}, "yaw": 14, "scale": 0.76, "order": ["tail", "armB", "body", "head", "armF"]},
    "enemy_mirror_guard": {"model": mirror.mirror_guard, "scale": 0.9, "order": ["armF", "legB", "legF", "body", "head", "armB"]},
    "enemy_glass_sprite": {"model": mirror.glass_sprite, "scale": 0.96, "order": ["wingB", "wingF", "armB", "body", "head", "armF"]},
    "enemy_boss_mirror_queen": {"model": mirror.mirror_queen, "film": {"attack": "staff", "hands": {"F": (1.04, -0.56, 1.36), "B": (-1.06, -0.54, 1.54)}, "flies": True, "follow": {"cloak": "body"}, "cell": 360}, "yaw": 14, "scale": 0.72, "order": ["cloak", "armB", "body", "head", "armF"]},
    "enemy_boss_clock_rabbit": {"model": mirror.clock_rabbit, "film": {"attack": "smash", "hands": {"F": (0.92, -0.42, 0.96), "B": (-0.9, -0.36, 1.38)}, "cell": 360}, "yaw": 18, "scale": 0.8, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_basalt_beetle": {"model": volcano.basalt_beetle, "scale": 0.96, "order": ["legB", "legF", "body", "head"]},
    "enemy_cinder_bat": {"model": volcano.cinder_bat, "scale": 0.9, "order": ["wingB", "wingF", "tail", "body", "head"]},
    "enemy_chain_jailer": {"model": answers.chain_jailer, "scale": 0.92, "order": ["armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_night_leaper": {"model": answers.night_leaper, "scale": 1.0, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_plague_doctor": {"model": answers.plague_doctor, "scale": 1.0, "order": ["armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_boss_ancient_dragon": {
        "model": volcano.ancient_dragon,
        "film": {"attack": "claws", "hands": {"F": (1.08, -0.54, 0.92), "B": (-1.08, -0.54, 0.92)}, "stride": 24, "cell": 360},
        "yaw": 20,
        "scale": 0.7,
        "order": ["tail", "wingB", "wingF", "armB", "legB", "legF", "body", "jaw", "head", "armF"],
    },
    "enemy_boss_spring_turtle": {"model": volcano.spring_turtle, "film": {"attack": "staff", "hands": {"F": (1.14, -0.58, 0.9)}, "stride": 18, "upright": ("F",), "carry": ("F",), "cell": 360}, "yaw": 20, "scale": 0.78, "order": ["tail", "armB", "legB", "legF", "body", "head", "armF"]},
    "enemy_boss_mist_treant": {
        "model": monsters.mist_treant,
        "film": {"lie": 0.25, "attack": "claws", "hands": {"F": (1.3, -0.4, 0.9), "B": (-1.3, -0.4, 0.9)}, "stride": 22, "cell": 360},
        "yaw": 18,
        "scale": 0.83,
        "order": ["armF", "legB", "legF", "body", "jaw", "head", "armB"],
    },
    "enemy_boss_ruin_warden": {
        "model": warden.ruin_warden,
        "film": {"attack": "hammer", "hands": {"F": (1.1, -0.56, 1.27)}, "carry": ("F",), "stride": 26, "cell": 360},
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
