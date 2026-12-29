"""The pictures of the story: one for every land, the breaking of the Heart and the morning after."""

import math
import random
from contextlib import contextmanager

from mathutils import Matrix, Vector
from PIL import Image

import abyss
import bastion
import heroes
import monsters
import recruits
import scenery
import mirror
import sea
import sky
import volcano
import warden
from effects import _shoot
from kit import Stage, aim

SIZE = (720, 560)
PITCH = math.radians(17)


@contextmanager
def _at(s, x, y, z=0.0, scale=1.0, yaw=0.0):
    """Moves everything built inside."""
    before = {id(ob) for part in s.parts.values() for ob in part["objects"]}
    yield
    place = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(yaw), 4, "Z") @ Matrix.Scale(scale, 4)
    for part in s.parts.values():
        for ob in part["objects"]:
            if id(ob) not in before:
                ob.matrix_world = place @ ob.matrix_world


def _put(s, build, x, y, scale=1.0, yaw=0.0, z=0.0, seed=7):
    with _at(s, x, y, z, scale, yaw), s.part("prop"):
        build(s, random.Random(seed))


def _being(s, model, x, y, scale=1.0, yaw=20.0, z=0.0):
    with _at(s, x, y, z, scale, yaw):
        model(s, 1)


def _backdrop(top, bottom, glow=None):
    """The sky; `glow` is (x, y, radius, colour) as shares of the picture."""

    def rgb(color):
        return [int(color[i : i + 2], 16) for i in (1, 3, 5)]

    w, h = SIZE
    a, b = rgb(top), rgb(bottom)
    image = Image.new("RGBA", SIZE)
    pixels = image.load()
    light = rgb(glow[3]) if glow else None
    for y in range(h):
        k = y / h
        base = [a[i] + (b[i] - a[i]) * k for i in range(3)]
        for x in range(w):
            near = max(0.0, 1 - math.hypot(x / w - glow[0], (y / h - glow[1]) * h / w) / glow[2]) ** 1.8 if glow else 0
            pixels[x, y] = tuple(int(base[i] + (light[i] - base[i]) * near) if glow else int(base[i]) for i in range(3)) + (255,)
    return image


def scene(top, bottom, glow=None, width=9.0, pitch=PITCH, **light):
    def wrap(build):
        def run(key, save):
            stage = Stage(yaw=0, samples=56)
            build(stage, random.Random(11))
            stage.turn()
            front = _shoot(stage, SIZE, width, pitch, **{"key": 3.2, "rim": 2.6, "sky": 0.62, **light})
            whole = _backdrop(top, bottom, glow)
            whole.alpha_composite(front)
            save(whole.convert("RGB"), key)

        return run

    return wrap


def _land(s, colors, hills=(), z=-2.55):
    """Ground that fills the lower part of the picture, with hills behind."""
    ground, far = colors
    with s.part("land"):
        s.ball((0, 5, z - 3.0), (13, 11, 3.1), s.mat(ground, 0.95), line=0)
        for x, y, r, h in hills:
            s.ball((x, y, z), (r, r * 0.6, h), s.mat(far, 0.95), line=0.07)


def _heart(s, at=(0, 0, 0), size=1.0, whole=True):
    """The Heart of Light: a crystal of five shards."""
    x, y, z = at
    tones = ["#55eaff", "#8dffc4", "#ffd94a", "#ff9ad0", "#b39bff"]
    with s.part("heart"):
        for i, tone in enumerate(tones):
            a = math.tau * i / 5 + 0.3
            d = Vector((math.cos(a), math.sin(a) * 0.7, 0))
            gap = 0.24 if whole else 1.25 + 0.16 * (i % 2)
            lift = 0 if whole else 0.55 * math.sin(i * 2.4)
            spot = Vector((x, y, z)) + Vector((d.x * gap, d.y * gap, lift)) * size
            lean = (d.x * (0.12 if whole else 0.9), d.y * 0.2, 1)
            s.lathe([(0.01, -0.95 * size), (0.33 * size, -0.2 * size), (0.3 * size, 0.35 * size), (0.01, 1.05 * size)], s.mat(tone, 0.12, 0, 0.22), spot, aim(lean), seg=5, smooth=False, line=0.06)
        if whole:
            s.ball((x, y, z), 0.42 * size, s.mat("#ffffff", 0.1, 0, 2.4), line=0)


def _spark(s, x, y, z, size, color="#7df9ff"):
    with s.part("spark"):
        s.lathe([(0.01, -0.9 * size), (0.42 * size, 0), (0.01, 1.2 * size)], s.mat(color, 0.12, 0, 0.3), (x, y, z), (0, 14, 0), seg=5, smooth=False, line=0.05)


def _pedestal(s, x, y, z, k=1.0):
    stone, gold = s.mat("#dfe6f5", 0.7), s.mat("#e8b440", 0.3, 0.6)
    with s.part("pedestal"):
        s.lathe([(1.5 * k, 0), (1.5 * k, 0.25 * k), (1.15 * k, 0.3 * k), (1.15 * k, 0.55 * k), (0.7 * k, 0.62 * k), (0.62 * k, 1.15 * k), (0.95 * k, 1.3 * k), (0.95 * k, 1.5 * k)], stone, (x, y, z), seg=40)
        s.lathe([(0.99 * k, 0), (0.99 * k, 0.09 * k)], gold, (x, y, z + 1.36 * k), seg=40)


def _mist(s, color, spots):
    with s.part("mist"):
        for x, y, z, r in spots:
            s.ball((x, y, z), (r, r * 0.5, r * 0.34), s.mat(color, 1, 0, 0.12), line=0)


@scene("#1c1f4f", "#7a4a8f", (0.5, 0.42, 0.55, "#ffe6b0"), key=2.6)
def _breaking(s, rng):
    _land(s, ("#33406f", "#2a3362"), [(-4.2, 9, 2.6, 2.1), (4.4, 9, 2.8, 2.4), (0.6, 11, 3.0, 1.6)])
    _pedestal(s, 0, 0, -2.75, 1.15)
    _heart(s, (0, -0.2, 0.55), 1.15, whole=False)
    with s.part("core"):
        s.ball((0, 0.4, 0.55), 0.5, s.mat("#fffbe0", 0.1, 0, 1.6), line=0)
        bolt = s.mat("#fff27a", 0.15, 0, 2.2)
        zig = [(0.0, 3.4), (0.55, 3.4), (0.22, 2.4), (0.62, 2.4), (-0.1, 1.0), (0.1, 2.0), (-0.3, 2.0)]
        s.plate(zig[::-1], 0.14, bolt, (0.1, 0.8, 0.1), line=0.06)
        for i in range(13):
            x = -4.6 + i * 0.77
            r = 0.75 + 0.3 * math.sin(i * 1.9)
            s.ball((x, 2.0 + 0.3 * math.cos(i), 3.45 + 0.22 * math.sin(i * 2.3)), (r, r * 0.7, r * 0.72), s.mat("#3c3f7d" if i % 2 else "#565aa3", 0.95), line=0.08)
    for x, y, k in ((-3.5, 1.4, 1.25), (3.5, 1.6, 1.3)):
        _put(s, sky._column, x, y, k, z=-2.75)


@scene("#123a3c", "#6fae8f", (0.52, 0.4, 0.5, "#d8ffd0"))
def _forest(s, rng):
    _land(s, ("#2f6b45", "#245740"), [(-3.6, 9, 3.0, 1.8), (3.9, 9, 3.2, 2.0)])
    for x, y, k in ((-3.7, 3.4, 1.7), (3.7, 3.2, 1.8), (-2.3, 5.4, 1.5), (2.2, 5.6, 1.5), (-4.7, 1.2, 1.5), (4.8, 1.0, 1.5)):
        _put(s, scenery._pine if (x + y) % 2 > 1 else scenery._oak, x, y, k, z=-2.7, seed=int(k * 100 + x))
    _being(s, monsters.mist_treant, 0.1, 0.8, 1.42, 14, z=-2.75)
    _being(s, monsters.mist_slime, -2.7, -1.0, 0.72, 34, z=-2.75)
    _being(s, monsters.mist_slime, 2.9, -0.8, 0.6, -20, z=-2.75)
    _put(s, scenery._mushrooms, 1.9, -1.9, 0.62, z=-2.75)
    _put(s, scenery._fern, -1.7, -2.0, 0.7, z=-2.75)
    _spark(s, 0.1, -1.6, 2.95, 0.5, "#8dffc4")
    _mist(s, "#cfeee0", [(-3.4, -0.2, -2.3, 1.5), (3.6, 0.0, -2.3, 1.6), (0.2, 4.0, -1.6, 2.2)])


@scene("#3a2440", "#d58a5a", (0.5, 0.36, 0.52, "#ffe3a0"))
def _ruins(s, rng):
    _land(s, ("#6d5a4c", "#57453f"), [(-3.9, 9, 3.0, 1.5), (3.7, 9, 3.4, 1.9)])
    for x, y, k in ((-3.3, 2.0, 1.75), (3.3, 2.0, 1.75), (-2.0, 5.2, 1.55), (2.0, 5.2, 1.55), (-4.6, 0.2, 1.5), (4.6, 0.2, 1.5)):
        _put(s, scenery._pillar if k > 1.6 else scenery._column, x, y, k, z=-2.75, seed=int(x * 7 + 40))
    _being(s, warden.ruin_warden, 0, 0.8, 1.4, 16, z=-2.75)
    for x in (-2.2, 2.3):
        _put(s, scenery._brazier, x, -0.8, 0.85, z=-2.75)
    _put(s, scenery._rubble, 0.9, -2.0, 0.6, z=-2.75)
    _put(s, scenery._urn, -1.1, -2.0, 0.5, z=-2.75)
    _spark(s, 0, -1.6, 2.95, 0.5, "#ffd94a")


@scene("#150b33", "#5a2f8f", (0.5, 0.45, 0.55, "#8ff0ff"))
def _abyss(s, rng):
    _land(s, ("#35295f", "#2a1f52"), [(-3.9, 8, 3.0, 2.6), (4.0, 8, 3.0, 2.4)])
    for x, y, k in ((-3.6, 2.2, 1.7), (3.7, 2.4, 1.8), (-2.2, 5.0, 1.6), (2.4, 5.2, 1.5)):
        _put(s, abyss._spire, x, y, k, z=-2.75)
    _put(s, abyss._cluster, -3.7, -0.9, 1.0, z=-2.75)
    _put(s, abyss._cluster, 3.8, -0.8, 1.05, z=-2.75)
    _being(s, abyss.crystal_dragon, 0, 0.8, 1.42, 18, z=-2.75)
    _put(s, abyss._shards, -1.5, -2.0, 0.7, z=-2.75)
    _put(s, abyss._lantern, 2.2, -1.7, 0.65, z=-2.75)
    _spark(s, 0, -1.6, 3.0, 0.5, "#ff9ad0")


@scene("#26406f", "#bcd9f2", (0.5, 0.34, 0.5, "#ffffff"))
def _snow(s, rng):
    _land(s, ("#dfeaf8", "#a9c3e2"), [(-4.0, 9, 3.0, 2.7), (3.8, 9, 3.2, 3.0), (0.3, 11, 3.0, 2.2)])
    for x, y, k in ((-3.8, 2.6, 1.6), (3.8, 2.4, 1.65), (-2.6, 5.0, 1.4), (2.6, 5.2, 1.4)):
        _put(s, bastion._snow_pine, x, y, k, z=-2.75, seed=int(x * 3 + 20))
    _being(s, bastion.frost_giant, 0, 0.8, 1.42, 16, z=-2.75)
    _put(s, bastion._banner, -2.7, -0.7, 0.95, z=-2.75)
    _put(s, bastion._stakes, 2.7, -1.0, 0.85, z=-2.75)
    _put(s, bastion._torch, -1.6, -1.8, 0.65, z=-2.75)
    _spark(s, 0, -1.6, 2.95, 0.5, "#b39bff")
    with s.part("flakes"):
        for _ in range(34):
            s.ball((rng.uniform(-4.5, 4.5), -3, rng.uniform(-2.6, 3.4)), rng.uniform(0.03, 0.075), s.mat("#ffffff", 0.9, 0, 0.5), line=0)


@scene("#20357f", "#7fb4ea", (0.5, 0.4, 0.5, "#fff3b0"))
def _city(s, rng):
    with s.part("clouds"):
        for i in range(22):
            x = -5.2 + i * 0.5
            r = 0.95 + 0.32 * math.sin(i * 1.7)
            s.ball((x, 1.6 + 1.4 * math.cos(i * 2.1), -2.95 + 0.25 * math.sin(i * 2.9)), (r, r * 0.8, r * 0.7), s.mat(["#ffffff", "#dbe8fb", "#eef4ff"][i % 3], 0.95), line=0.07)
    for x, y, k in ((-3.1, 2.4, 1.7), (3.1, 2.4, 1.7), (-1.9, 4.6, 1.5), (1.9, 4.6, 1.5)):
        _put(s, sky._column, x, y, k, z=-2.4)
    _put(s, sky._islet, -3.7, 5.0, 0.95, z=0.3)
    _put(s, sky._islet, 3.8, 5.5, 0.85, z=0.9)
    _being(s, sky.storm_lord, 0, 0.6, 1.3, 14, z=-2.55)
    _put(s, sky._blossom, -3.9, -0.4, 1.0, z=-2.6)
    _put(s, sky._blossom, 4.0, -0.4, 1.0, z=-2.6)
    _spark(s, 0, -1.6, 2.95, 0.5, "#55eaff")


@scene("#4f9be0", "#ffe2b0", (0.5, 0.36, 0.7, "#fffbe0"), key=3.6, sky=0.75)
def _morning(s, rng):
    _land(s, ("#63b36a", "#4c9a62"), [(-4.0, 9, 3.0, 2.0), (3.9, 9, 3.2, 2.3), (0.2, 11, 3.2, 1.5)])
    _pedestal(s, 0, 2.2, -2.75, 1.2)
    _heart(s, (0, 2.0, 0.75), 1.25)
    _being(s, monsters.mist_treant, -3.0, 2.2, 1.02, 34, z=-2.75)
    _being(s, bastion.frost_giant, 3.0, 2.2, 1.0, -22, z=-2.75)
    _being(s, sky.storm_lord, 1.9, 4.2, 0.95, -14, z=-1.7)
    _being(s, abyss.crystal_dragon, -1.95, 4.4, 0.98, 26, z=-1.9)
    _being(s, heroes.iron_vanguard, -1.75, -1.0, 0.72, 34, z=-2.75)
    _being(s, heroes.forest_ranger, 1.75, -1.0, 0.72, -14, z=-2.75)
    _being(s, recruits.frost_fox, 0.65, -1.8, 0.6, 0, z=-2.75)
    _being(s, recruits.mush_shaman, -0.6, -1.8, 0.6, 26, z=-2.75)
    for x, y in ((-3.4, -1.6), (3.4, -1.6), (-2.5, -2.3), (2.6, -2.3)):
        _put(s, sky._flowers, x, y, 0.55, z=-2.75, seed=int(x * 5 + 30))


@scene("#0f3f5f", "#6fd0c8", (0.5, 0.4, 0.55, "#fff3c0"))
def _sea(s, rng):
    _land(s, ("#d8c48f", "#4f9fa3"), [(-4.2, 9, 3.0, 1.2), (4.0, 9, 3.2, 1.5)])
    with s.part("water"):
        s.ball((0, 6.5, -2.62), (9, 3.6, 0.5), s.mat("#2f9db0", 0.15, 0, 0.1), line=0)
        for i in range(15):
            x = -5.0 + i * 0.72
            r = 0.44 + 0.1 * math.sin(i * 2.1)
            s.ball((x, 2.9 + 0.2 * math.cos(i * 1.7), -2.35), (r, r * 0.6, r * 0.5), s.mat("#d8f6f4" if i % 2 else "#8fdce0", 0.6), line=0.06)
    for x, y, k in ((-3.6, 2.0, 1.5), (3.7, 1.9, 1.6)):
        _put(s, sea._coral, x, y, k, z=-2.75)
    _put(s, sea._wreck, -3.4, 5.0, 1.3, z=-2.6)
    _put(s, sea._kelp, 2.9, 4.6, 1.35, z=-2.6)
    _being(s, sea.kraken, 0, 0.8, 1.42, 12, z=-2.75)
    _put(s, sea._clam, 2.6, -1.3, 0.7, z=-2.75)
    _put(s, sea._starfish, -2.4, -1.7, 0.42, z=-2.75)
    _put(s, sea._grass, -3.6, -1.0, 0.7, z=-2.75)



@scene("#1d1548", "#7a62c9", (0.5, 0.36, 0.55, "#bff3ff"))
def _mirrors(s, rng):
    _land(s, ("#5f5799", "#3f3678"))
    with s.part("carpet"):
        s.box((0, 2.0, -2.72), (2.3, 11, 0.1), s.mat("#9c3a70", 0.9), bevel=0.02, line=0.04)
    for x, y, k in ((-3.7, 4.2, 1.5), (3.7, 4.2, 1.5), (-3.9, 0.6, 1.25), (3.9, 0.6, 1.25)):
        _put(s, mirror._pillar, x, y, k, z=-2.75)
    for x, y, k in ((-2.35, 5.4, 1.35), (2.35, 5.4, 1.35)):
        _put(s, mirror._tall_mirror, x, y, k, z=-2.7)
    _being(s, mirror.mirror_queen, 0, 1.2, 1.36, 10, z=-2.75)
    _put(s, mirror._candles, -2.5, 0.2, 0.9, z=-2.75)
    _put(s, mirror._candles, 2.5, 0.2, 0.9, z=-2.75)
    _put(s, mirror._tiny_shards, -1.6, -1.6, 0.6, z=-2.75)
    _put(s, mirror._rose_bush, 3.1, -1.4, 0.6, z=-2.75)


@scene("#2a0f1c", "#b8432a", (0.5, 0.42, 0.55, "#ffc24a"))
def _volcano(s, rng):
    _land(s, ("#4a3a42", "#3a2830"), [(-4.0, 9, 2.8, 2.6), (4.2, 9, 2.8, 2.2)])
    with s.part("river"):
        s.tube([(-4.8, 3.2, -2.66), (-2.0, 2.2, -2.62), (-3.2, 0.2, -2.6), (-1.6, -2.4, -2.56)], [0.5, 0.42, 0.5, 0.6], s.mat("#ff7a1f", 0.2, 0, 2.4), line=0.05)
    for x, y, k in ((-3.9, 4.6, 1.5), (3.9, 4.4, 1.6), (4.6, 1.2, 1.2)):
        _put(s, volcano._obsidian, x, y, k, z=-2.75, seed=int(k * 10))
    _put(s, volcano._vent, 2.7, 4.6, 1.1, z=-2.75)
    _being(s, volcano.ancient_dragon, 0.2, 1.2, 1.36, 16, z=-2.75)
    _put(s, volcano._nest, 3.2, -0.4, 0.8, z=-2.75)
    _put(s, volcano._cracked_rock, -3.9, -0.6, 0.7, z=-2.75)
    _put(s, volcano._fire_flower, 2.0, -1.7, 0.55, z=-2.75)


PICTURES = {
    "story_breaking": _breaking,
    "story_forest": _forest,
    "story_ruins": _ruins,
    "story_abyss": _abyss,
    "story_snow": _snow,
    "story_city": _city,
    "story_morning": _morning,
    "story_sea": _sea,
    "story_mirror": _mirrors,
    "story_volcano": _volcano,
}
