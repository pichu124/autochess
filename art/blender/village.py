"""The village of the freed bosses: the land it stands on and four houses that grow."""

import math
import random

from mathutils import Vector

import scenery
import story
from effects import _shoot, thing
from kit import Stage

LAND = (720, 880)


def _roofed(s, w, d, h, rise, wall, roof, beam, x=0.0, y=0.0, z=0.0, over=0.16):
    """A house with a gable to the front."""
    s.plate([(-w, 0), (w, 0), (w, h), (0, h + rise), (-w, h)], d * 2, wall, (x, y, z), bevel=0.03)
    angle = math.degrees(math.atan2(rise, w))
    length = math.hypot(w, rise) + over
    for side in (-1, 1):
        cx = x + side * (w / 2 + over * 0.4)
        s.box((cx, y, z + h + rise / 2 - over * 0.1 + 0.08), (length, d * 2 + 0.3, 0.13), roof, (0, side * angle, 0), bevel=0.03)
        s.box((x + side * (w - 0.05), y - d - 0.01, z + h / 2), (0.12, 0.08, h), beam, bevel=0.01, line=0.02)


def _door(s, x, y, z, w, h, mat):
    s.plate([(-w, 0), (w, 0), (w, h * 0.65), (w * 0.6, h * 0.94), (0, h), (-w * 0.6, h * 0.94), (-w, h * 0.65)], 0.08, mat, (x, y, z), bevel=0.02, line=0.03)


def _flag(s, x, y, z, h, color):
    pole = s.mat("#8a6238", 0.8)
    s.limb((x, y, z), (x, y, z + h), 0.045, 0.035, pole, line=0.03)
    s.plate([(0, 0), (0.55, -0.16), (0, -0.34)], 0.04, s.mat(color, 0.7), (x + 0.03, y, z + h - 0.03), bevel=0.01, line=0.035)


def _forge(level):
    def build(s, rng):
        stone, dark, wood = s.mat("#8f97a8", 0.9), s.mat("#565e70", 0.9), s.mat("#7a5232", 0.85)
        roof, fire = s.mat("#c4513a", 0.75), s.mat("#ff9a3d", 0.4, 0, 0.6)
        iron = s.mat("#4a5164", 0.35, 0.6)
        k = [0.82, 1.0, 1.1][level - 1]
        _roofed(s, 0.95 * k, 0.7, 0.95 * k, 0.7 * k, stone, roof, wood)
        _door(s, -0.02, -0.74, 0, 0.36 * k, 0.86 * k, s.mat("#2a1a14", 0.9))
        s.ball((-0.02, -0.76, 0.24), (0.24 * k, 0.05, 0.2 * k), fire, line=0)
        tall = [1.6, 2.2, 2.6][level - 1]
        s.box((0.62 * k, 0.25, tall / 2), (0.42, 0.42, tall), dark, bevel=0.04, taper=0.86)
        s.box((0.62 * k, 0.25, tall + 0.02), (0.5, 0.5, 0.14), stone, bevel=0.03)
        for i in range(level):
            s.ball((0.66 * k + 0.13 * i, 0.25, tall + 0.32 + 0.3 * i), 0.17 + 0.05 * i, s.mat("#dfe3ea", 1), line=0.03)
        s.box((-1.12, -0.86, 0.14), (0.24, 0.24, 0.28), wood, bevel=0.03)
        s.plate([(-0.32, 0), (0.18, 0), (0.18, -0.06), (0.1, -0.16), (-0.1, -0.16), (-0.12, -0.08)][::-1], 0.17, iron, (-1.1, -0.86, 0.46), bevel=0.02)
        if level >= 2:
            _roofed(s, 0.5, 0.5, 0.62, 0.42, wood, roof, dark, x=1.32, y=-0.2)
            _door(s, 1.32, -0.73, 0, 0.2, 0.5, dark)
        if level >= 3:
            gold = s.mat("#f0bf3a", 0.3, 0.5)
            s.lathe([(0.001, 0), (0.17, 0.18), (0.001, 0.4)], gold, (0, -0.72, 1.86 * k), seg=6)
            _flag(s, -0.98 * k, -0.62, 0.9 * k, 1.35, "#f0bf3a")

    return build


def _garden(level):
    def build(s, rng):
        soil, plank = s.mat("#6b4630", 0.95), s.mat("#b98a55", 0.85)
        greens = [s.mat(c, 0.9) for c in ("#2f9150", "#43ab61", "#69c46b")]
        beds = [(-0.85, -0.55), (0.5, -0.7)] + ([(-0.95, 0.35)] if level > 1 else [])
        for bx, by in beds:
            s.box((bx, by, 0.12), (1.05, 0.62, 0.24), plank, bevel=0.03)
            s.box((bx, by, 0.25), (0.92, 0.5, 0.06), soil, bevel=0.02, line=0)
            for i in range(6):
                x, y = bx - 0.33 + 0.33 * (i % 3), by - 0.12 + 0.26 * (i // 3)
                s.ball((x, y, 0.4), (0.13, 0.12, 0.17), greens[i % 3], line=0.03)
                if i % 2:
                    s.ball((x, y - 0.08, 0.55), 0.065, s.mat(["#ff6b8a", "#ffd257", "#b58cff"][i % 3], 0.4), line=0.02)
        if level == 1:
            s.lathe([(0.2, 0), (0.26, 0.42), (0.21, 0.42)], s.mat("#8d99ad", 0.4, 0.5), (0.3, 0.35, 0))
            s.tube([(0.5, 0.35, 0.12), (0.7, 0.3, 0.3), (0.82, 0.28, 0.46)], [0.05, 0.045, 0.06], s.mat("#8d99ad", 0.4, 0.5), line=0.03)
        if level >= 2:
            glass, frame = s.mat("#a8ecd8", 0.2), s.mat("#f3f1e4", 0.7)
            s.lathe([(0.78, 0), (0.78, 0.55), (0.68, 0.95), (0.4, 1.24), (0.02, 1.34)], glass, (0.62, 0.5, 0), seg=32)
            for i in range(8):
                a = math.tau * i / 8
                c, n = math.cos(a), math.sin(a)
                s.tube([(0.62 + 0.8 * c, 0.5 + 0.8 * n, 0), (0.62 + 0.8 * c, 0.5 + 0.8 * n, 0.55), (0.62 + 0.7 * c, 0.5 + 0.7 * n, 0.97), (0.62 + 0.42 * c, 0.5 + 0.42 * n, 1.26), (0.62, 0.5, 1.36)], [0.035] * 5, frame, line=0.015)
        if level >= 3:
            trunk = s.mat("#7a5232", 0.85)
            s.tube([(-0.5, 0.75, 0), (-0.42, 0.75, 0.8), (-0.55, 0.75, 1.5)], [0.22, 0.14, 0.12], trunk)
            for i, (x, z, r) in enumerate([(-1.0, 1.6, 0.42), (-0.1, 1.65, 0.45), (-0.56, 2.05, 0.55)]):
                s.rock((x, 0.72, z), (r, r * 0.85, r * 0.8), s.mat(["#f58ab5", "#f7a3c6", "#fbbfd8"][i], 0.9), seed=i, rough=0.3, detail=3, bevel=0)

    return build


def _yard(level):
    def build(s, rng):
        wood, straw, rope = s.mat("#8a5e38", 0.85), s.mat("#e2b85c", 0.95), s.mat("#c4513a", 0.8)
        s.lathe([(1.5, 0), (1.46, 0.07), (0.01, 0.075)], s.mat("#d9b98a", 0.95), seg=48, squash=0.7)

        def dummy(x, y, k=1.0):
            s.limb((x, y, 0), (x, y, 1.0 * k), 0.07, 0.06, wood)
            s.limb((x - 0.42 * k, y, 0.78 * k), (x + 0.42 * k, y, 0.78 * k), 0.055, 0.055, wood)
            s.lathe([(0.12, 0), (0.24 * k, 0.12), (0.26 * k, 0.4 * k), (0.14, 0.56 * k)], straw, (x, y - 0.02, 0.36 * k))
            s.ball((x, y - 0.02, 1.12 * k), 0.2 * k, straw)
            s.lathe([(0.262 * k, 0), (0.262 * k, 0.07)], rope, (x, y - 0.02, 0.58 * k), line=0.02)

        def target(x, y, k=1.0):
            for lean in (-0.3, 0.3):
                s.limb((x + lean, y + 0.1, 0), (x, y, 1.0 * k), 0.045, 0.045, wood)
            for r, c in ((0.44, "#f4efe2"), (0.3, "#d8473a"), (0.15, "#f4efe2")):
                s.lathe([(r * k, 0), (r * k, 0.07 + (0.46 - r) * 0.12)], s.mat(c, 0.8), (x, y - 0.02, 0.72 * k), (90, 0, 0), line=0.03)

        dummy(-0.62, -0.2)
        target(0.72, 0.05)
        if level >= 2:
            dummy(-1.25, 0.25, 0.85)
            for x in (-0.36, 0.5):
                s.limb((x, 0.85, 0), (x, 0.85, 0.86), 0.05, 0.05, wood)
            s.limb((-0.44, 0.85, 0.72), (0.58, 0.85, 0.72), 0.045, 0.045, wood)
            steel = s.mat("#cfd8e6", 0.3, 0.5)
            for i in range(3):
                x = -0.18 + 0.26 * i
                s.plate([(-0.06, 0), (0.06, 0), (0.06, 0.62), (0, 0.76), (-0.06, 0.62)], 0.04, steel, (x, 0.74, 0.3), bevel=0.01, line=0.025)
                s.box((x, 0.73, 0.28), (0.22, 0.07, 0.06), wood, bevel=0.01, line=0.02)
        if level >= 3:
            for x in (-1.42, 1.42):
                _flag(s, x, 0.1, 0, 1.9, "#3a86e0")
            tent = s.mat("#3a86e0", 0.8)
            s.lathe([(0.78, 0), (0.7, 0.62), (0.86, 0.66), (0.03, 1.42)], tent, (0.15, 1.35, 0), wave=lambda a, i: (1 + 0.05 * math.cos(a * 8), 0), seg=64)
            s.ball((0.15, 1.35, 1.48), 0.09, s.mat("#f0bf3a", 0.3, 0.5), line=0.03)

    return build


def _store(level):
    def build(s, rng):
        wood, pale, beam = s.mat("#a8743f", 0.85), s.mat("#e9dcc0", 0.9), s.mat("#6b4630", 0.9)
        roof, gold = s.mat("#3d7f8f", 0.75), s.mat("#f0bf3a", 0.3, 0.5)
        k = [0.78, 0.98, 1.1][level - 1]
        _roofed(s, 1.0 * k, 0.75, 1.0 * k, 0.75 * k, pale if level > 1 else wood, roof, beam)
        _door(s, 0, -0.79, 0, 0.42 * k, 0.92 * k, beam)
        s.lathe([(0.2 * k, 0), (0.2 * k, 0.05)], s.mat("#ffe9a8", 0.4, 0, 0.25), (0, -0.77, 1.3 * k), (90, 0, 0), line=0.03)

        def crate(x, y, z, r):
            s.box((x, y, z + r / 2), (r, r, r), wood, (0, 0, 12), bevel=0.02)
            s.box((x, y, z + r / 2), (r * 1.04, r * 1.04, r * 0.16), beam, (0, 0, 12), bevel=0.01, line=0.01)

        crate(1.18 * k, -0.62, 0, 0.42)
        if level >= 2:
            crate(1.5 * k, -0.2, 0, 0.46)
            crate(1.22 * k, -0.5, 0.42, 0.34)
            s.lathe([(0.2, 0), (0.27, 0.25), (0.2, 0.52)], s.mat("#b8693a", 0.8), (-1.25 * k, -0.6, 0))
            s.lathe([(0.265, 0), (0.265, 0.06)], beam, (-1.25 * k, -0.6, 0.22), line=0.015)
        if level >= 3:
            _roofed(s, 0.52, 0.5, 1.55, 0.6, pale, roof, beam, x=-1.2, y=0.25)
            for i in range(11):
                a, r = i * 2.4, 0.05 * i
                s.lathe([(0.1, 0), (0.1, 0.05)], gold, (0.62 + r * math.cos(a), -1.05 + 0.6 * r * math.sin(a), 0.02 + 0.045 * (10 - i)), line=0.015)
            s.lathe([(0.001, 0), (0.15, 0.16), (0.001, 0.36)], gold, (0, -0.76, 2.0 * k), seg=6)

    return build


def _plot(s, rng):
    """Where a house can be built."""
    s.lathe([(1.35, 0), (1.3, 0.06), (0.01, 0.07)], s.mat("#c9a878", 0.95), seg=48, squash=0.7)
    wood, rope = s.mat("#a8743f", 0.85), s.mat("#efe3c4", 0.9)
    pegs = [(-1.0, -0.5), (1.0, -0.5), (1.0, 0.5), (-1.0, 0.5)]
    for i, (x, y) in enumerate(pegs):
        s.limb((x, y, 0), (x, y, 0.5), 0.07, 0.05, wood)
        nx, ny = pegs[(i + 1) % 4]
        s.tube([(x, y, 0.4), ((x + nx) / 2, (y + ny) / 2, 0.3), (nx, ny, 0.4)], [0.02, 0.02, 0.02], rope, line=0.015)
    s.limb((0, 0, 0), (0, 0, 0.62), 0.06, 0.06, wood)
    s.box((0, -0.05, 0.78), (0.72, 0.08, 0.42), wood, bevel=0.03)
    s.plate([(-0.05, -0.13), (0.05, -0.13), (0.05, -0.05), (0.13, -0.05), (0.13, 0.05), (0.05, 0.05), (0.05, 0.13), (-0.05, 0.13), (-0.05, 0.05), (-0.13, 0.05), (-0.13, -0.05), (-0.05, -0.05)], 0.05, rope, (0, -0.1, 0.78), bevel=0.005, line=0)


def land(key, save):
    """Seen from above at a slant. The houses are put on it by the game."""
    import tempfile
    from pathlib import Path

    from PIL import Image

    s, rng = Stage(yaw=0, samples=56), random.Random(4)
    with s.part("land"):
        s.box((0, 0, -0.5), (34, 40, 1.0), s.mat("#5fae5a", 0.95), bevel=0, line=0)
        for i in range(60):
            x, y, r = rng.uniform(-6.5, 6.5), rng.uniform(-9, 10), rng.uniform(0.3, 1.0)
            s.ball((x, y, -0.02), (r * 1.3, r, 0.04), s.mat(rng.choice(["#6bbb62", "#55a352", "#74c469"]), 0.95), line=0)
        path = s.mat("#cfae78", 0.95)
        edge = s.mat("#b99a68", 0.95)
        ways = [[(0, -9.5), (0.3, -5), (-0.2, -1), (0, 3.4)], [(0, -1.4), (-1.6, -1.2), (-2.9, -0.6)], [(0, -1.4), (1.6, -1.2), (2.9, -0.6)], [(0.2, -5.6), (-1.6, -5.6), (-2.9, -5.2)], [(0.2, -5.6), (1.8, -5.6), (2.9, -5.2)]]
        for way in ways:
            for grow, mat, z in ((0.16, edge, 0.02), (0, path, 0.09)):
                for (ax, ay), (bx, by) in zip(way, way[1:]):
                    n = max(2, int(math.hypot(bx - ax, by - ay) / 0.07))
                    for i in range(n + 1):
                        k = i / n
                        w = 0.56 + 0.05 * math.sin(i * 0.31) + grow
                        s.ball((ax + (bx - ax) * k, ay + (by - ay) * k, z), (w, w * 0.9, 0.03), mat, line=0)
        s.ball((0, 4.4, 0.0), (1.9, 1.5, 0.07), edge, line=0)
        s.ball((0, 4.4, 0.03), (1.74, 1.36, 0.07), path, line=0)
        water, shore = s.mat("#58b8e8", 0.25), s.mat("#e8d6a4", 0.95)
        for grow, mat, z in ((0.22, shore, 0.02), (0, water, 0.06)):
            for x, y, r in [(4.3, 7.0, 1.5), (3.4, 6.5, 1.0), (4.9, 5.7, 1.1)]:
                s.ball((x, y, z), (r + grow, (r + grow) * 0.8, 0.05), mat, line=0)
    story._pedestal(s, 0, 4.5, 0.05, 0.72)
    story._heart(s, (0, 4.4, 2.05), 0.85)
    for i in range(13):
        x = -5.4 + i * 0.9
        story._put(s, scenery._pine if i % 3 else scenery._oak, x + 0.2 * math.sin(i * 3), 9.4 + 0.5 * math.cos(i * 2), 0.85, i * 40, seed=i)
    for i, (x, y, k) in enumerate([(-4.9, 6.9, 0.8), (-3.9, 7.9, 0.75), (-5.2, 2.2, 0.72), (5.2, 2.6, 0.75), (-5.2, -2.8, 0.7), (5.3, -3.1, 0.72), (-5.0, -8.1, 0.7), (5.0, -8.3, 0.75)]):
        story._put(s, scenery._oak if i % 2 else scenery._pine, x, y, k, i * 50, seed=i)
    for i, (x, y) in enumerate([(-1.6, 6.4), (1.7, 6.6), (-3.2, 3.2), (3.3, 2.9), (-1.7, -3.4), (1.8, -3.5), (-1.9, -8.2), (2.0, -8.4)]):
        story._put(s, scenery._bush if i % 2 else scenery._mushrooms, x, y, 0.4, i * 30, seed=i)
    s.turn()
    front = _shoot(s, LAND, 13.0, math.radians(48), key=1.95, rim=0.6, sky=0.62)
    ground = Image.new("RGBA", LAND, "#5fae5a")
    ground.alpha_composite(front)
    save(ground.convert("RGB"), key)


def _standing(build, size, width, pitch):
    """A house whose floor is a little above the lower edge of the picture."""

    def lowered(s):
        with story._at(s, 0, 0, -width * 0.29):
            build(s, random.Random(5))

    return thing(lowered, size, width, pitch, 20)


HOUSES = {"forge": _forge, "garden": _garden, "yard": _yard, "store": _store}
PICTURES = {
    "village_land": land,
    "village_plot": _standing(_plot, 256, 4.7, math.radians(26)),
    **{f"village_{name}_{level}": _standing(build(level), 256, 4.7, math.radians(26)) for name, build in HOUSES.items() for level in (1, 2, 3)},
}
