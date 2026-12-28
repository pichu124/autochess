"""Skill icons, the solid things that skills throw around, and their animated bursts.

Pictures that the game tints (puffs, leaves, shards, light) are drawn nearly white.
"""

import math
import random
import tempfile
from pathlib import Path

import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

from heroes import sword
from kit import PITCH, Stage, aim

FRAMES = 16
SHEET_COLUMNS = 4


def _shoot(stage, size, width, pitch=PITCH, **light):
    stage.light(**light)
    stage.camera(width=width, middle=0, pitch=pitch)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "a.png"
        stage.render(path, size)
        return Image.open(path).convert("RGBA").copy()


def thing(build, size=128, width=3.0, pitch=PITCH, yaw=0, **light):
    """One object around the origin, which is the middle of the picture."""

    def run(key, save):
        stage = Stage(yaw=yaw, samples=48)
        with stage.part("all"):
            build(stage)
        stage.turn()
        save(_shoot(stage, size, width, pitch, **light), key)

    return run


def flipbook(build, cell, width, **light):
    """Sixteen moments of `build(stage, t)` with t from 0 to 1, left to right and top to bottom."""

    def run(key, save):
        sheet = Image.new("RGBA", (cell * SHEET_COLUMNS, cell * FRAMES // SHEET_COLUMNS))
        for i in range(FRAMES):
            stage = Stage(yaw=0, samples=12)
            with stage.part("all"):
                build(stage, i / (FRAMES - 1))
            frame = _shoot(stage, cell, width, math.radians(35), **light)
            sheet.paste(frame, ((i % SHEET_COLUMNS) * cell, i // SHEET_COLUMNS * cell))
        save(sheet, key)

    return run


def painted(paint, size=256):
    """Light drawn straight onto the picture: `paint(x, y, r, a)` gives brightness 0..1 over -1..1."""

    def run(key, save):
        big = size * 2
        axis = (np.arange(big) + 0.5) / big * 2 - 1
        x, y = np.meshgrid(axis, axis)
        alpha = np.clip(paint(x, y, np.hypot(x, y), np.arctan2(y, x)), 0, 1)
        out = np.full((big, big, 4), 255, np.uint8)
        out[..., 3] = (alpha * 255).astype(np.uint8)
        save(Image.fromarray(out, "RGBA").resize((size, size), Image.LANCZOS), key)

    return run


def _mix(a, b, t):
    t = max(0, min(1, t))
    pair = [[int(c[i : i + 2], 16) for i in (1, 3, 5)] for c in (a, b)]
    return "#" + "".join(f"{round(p + (q - p) * t):02x}" for p, q in zip(*pair))


def _ramp(stops, t):
    for (t0, a), (t1, b) in zip(stops, stops[1:]):
        if t <= t1:
            return _mix(a, b, (t - t0) / (t1 - t0))
    return stops[-1][1]


# ---- icons -------------------------------------------------------------------
def _heart(v):
    lift = 0.62 * abs(v.x) ** 0.85 - 0.3
    return v.x * (1 - 0.1 * max(0, -v.z)), v.y * 0.62, v.z * 0.86 + lift


def icon_heal(s):
    green, white = s.mat("#22c55e", 0.18, 0, 0.12), s.mat("#ffffff", 0.35, 0, 0.35)
    leaf, light = s.mat("#86efac", 0.4, 0, 0.1), s.mat("#d9ffe6", 0.2, 0, 0.7)
    s.ball((0, 0, -0.05), (1.12, 1, 1.05), green, shape=_heart, line=0.09)
    s.box((0, -0.62, -0.05), (0.32, 0.24, 0.98), white, bevel=0.07, line=0.07)
    s.box((0, -0.62, -0.05), (0.98, 0.24, 0.32), white, bevel=0.07, line=0.07)
    s.box((0, -0.67, -0.05), (0.5, 0.2, 0.28), white, bevel=0.05, line=0)
    s.ball((-0.62, -0.5, 0.52), (0.2, 0.06, 0.11), light, (0, 38, 0), line=0)
    for x in (-1, 1):
        s.leaf((x * 0.1, 0, 0.62), 0.72, 0.21, leaf, (0, x * 38, 0), line=0.07)


def icon_attack(s):
    gold, gem = s.mat("#f5b820", 0.25, 0.6), s.mat("#ff5a3c", 0.12, 0, 0.7)
    grip, burst = s.mat("#7a3b1e", 0.6), s.mat("#ff8a1f", 0.45, 0, 0.45)
    points = []
    for i in range(16):
        r = 1.12 if i % 2 == 0 else 0.64
        points.append((r * math.sin(math.tau * i / 16), r * math.cos(math.tau * i / 16)))
    s.plate(points[::-1], 0.14, burst, (0, 0.55, 0.02), bevel=0.03, dome=0.08, line=0.08)
    for x in (-1, 1):
        d = Vector((x, 0, 1.05)).normalized()
        before = len(s.parts["all"]["objects"])
        sword(s, (0, 0, 0), (0, 0, 1), gold, gem, grip)
        turn = Matrix.Rotation(math.atan2(d.x, d.z), 4, "Y")
        place = Matrix.Translation(Vector((-x * 0.56, -0.16 * x, -0.62))) @ turn @ Matrix.Scale(1.36, 4)
        for ob in s.parts["all"]["objects"][before:]:
            ob.matrix_world = place @ ob.matrix_world


def _coin(s, at, r, turn=(90, 0, -20)):
    gold, pale = s.mat("#f7b52c", 0.22, 0.55, 0.1), s.mat("#ffe58a", 0.25, 0.3, 0.25)
    at = Vector(at)
    s.lathe([(r * 0.92, 0), (r, r * 0.08), (r, r * 0.26), (r * 0.92, r * 0.34)], gold, at, turn, line=0.075)
    s.lathe([(r * 0.7, 0), (r * 0.66, r * 0.08)], pale, at + Vector((-0.02, -r * 0.33, 0)), turn, line=0)
    s.box(at + Vector((-0.04, -r * 0.44, 0)), (r * 0.26, r * 0.1, r * 0.8), gold, (0, 0, -20), bevel=0.02, line=0)


def icon_loot(s):
    blue, tip = s.mat("#1e9bf0", 0.2, 0.1, 0.08), s.mat("#f1f5f9", 0.25, 0.4)
    spark = s.mat("#b8ecff", 0.2, 0, 1.4)
    arc = [math.radians(90 + 180 * i / 10) for i in range(11)]
    bend = [(0.62 * math.cos(a) - 0.28, 0, 0.62 * math.sin(a)) for a in arc]
    s.tube([(0.2, 0, 0.62), *bend, (0.2, 0, -0.62)], [0.27] * 13, blue, seg=20, steps=3, line=0.085)
    for z in (-0.62, 0.62):
        s.limb((0.2, 0, z), (0.42, 0, z), 0.275, 0.275, tip, line=0.085)
        s.tube([(0.78, 0, z * 1.25), (0.98, 0, z * 0.98), (0.9, 0, z * 0.82), (1.14, 0, z * 0.55)], [0.02, 0.06, 0.06, 0.01], spark, steps=1, line=0.045)
    _coin(s, (0.78, -0.2, 0.0), 0.4)
    _coin(s, (-0.28, -0.42, 0.05), 0.24)


def _meteor(s, at=(-0.47, 0, -0.47), size=0.62):
    rock, lava = s.mat("#5b3a33", 0.95), s.mat("#ffb02e", 0.3, 0, 2.2)
    at = Vector(at)
    away = Vector((0.75, 0, 0.75)).normalized()
    side = Vector((0.7, 0, -0.7)).normalized()
    fires = [("#e8371c", 1.0, 1.55), ("#ff7a1f", 0.74, 1.3), ("#ffd23f", 0.46, 0.98)]
    for k, (color, wide, long) in enumerate(fires):
        fire = s.mat(color, 0.5, 0, 0.9)
        y = Vector((0, 0.3 - 0.16 * k, 0))
        for j, (shift, reach) in enumerate([(0, 1.0), (-0.46, 0.74), (0.46, 0.8), (-0.8, 0.48), (0.78, 0.5)]):
            start = at + side * shift * size * wide + y
            end = start + away * long * reach * 1.24 + side * (0.1 if j % 2 else -0.08)
            mid = start + away * long * reach * 0.55 + side * shift * 0.22
            s.tube([start, mid, end], [size * wide * 0.62, size * wide * 0.36, 0.01], fire, line=0.075 if k == 0 else 0)
    s.rock(at + Vector((0, -0.25, 0)), size, rock, seed=8, rough=0.35, line=0.08)
    for pts in ([(-0.4, 0.3), (-0.12, 0.12), (-0.2, -0.12), (0.06, -0.34)], [(-0.12, 0.12), (0.22, 0.22), (0.4, 0.08)], [(-0.2, -0.12), (-0.46, -0.22)]):
        line = []
        for x, z in pts:
            p = Vector((x, 0, z)) * (size / 0.62)
            line.append(at + p + Vector((0, -0.25 - math.sqrt(max(0.02, (size * 1.03) ** 2 - p.length_squared)), 0)))
        s.tube(line, [0.02, *[0.055] * (len(line) - 2), 0.02], lava, steps=3, line=0)


def icon_meteor(s):
    _meteor(s, (-0.42, 0, -0.42), 0.7)


# ---- things ------------------------------------------------------------------
def shield(s):
    gold, blue = s.mat("#f5b820", 0.25, 0.6), s.mat("#2f7bff", 0.3, 0.15, 0.15)
    glow, steel = s.mat("#8cf1ff", 0.1, 0, 1.4), s.mat("#dfe9fb", 0.25, 0.5)
    shape = [(-0.95, 0.72), (-0.92, -0.05), (-0.6, -0.78), (0, -1.28), (0.6, -0.78), (0.92, -0.05), (0.95, 0.72), (0.5, 0.86), (0, 1.12), (-0.5, 0.86)]
    s.plate(shape, 0.24, gold, bevel=0.05, dome=0.1, line=0.09)
    s.plate([(x * 0.82, z * 0.82) for x, z in shape], 0.18, blue, (0, -0.16, 0), bevel=0.03, dome=0.16, line=0.04)
    for a in range(4):
        s.box((0, -0.36, 0), (0.12, 0.1, 1.6 if a % 2 == 0 else 1.2), steel, (0, 90 * a, 0), bevel=0.03, line=0)
    s.plate([(0, 0.46), (-0.3, 0), (0, -0.46), (0.3, 0)], 0.14, glow, (0, -0.44, 0), bevel=0.02, dome=0.14, line=0.06)
    for x, z in [(-0.78, 0.6), (0.78, 0.6), (0, -1.06), (0, 0.94)]:
        s.ball((x, -0.16, z), (0.11, 0.08, 0.11), steel, line=0.04)


def thorn(s):
    vine, dark = s.mat("#1f9d57", 0.6), s.mat("#12623b", 0.7)
    spike, petal = s.mat("#d8f58a", 0.4, 0, 0.2), s.mat("#c78bff", 0.4, 0, 0.5)
    bases = [((0, 0, -1.4), (0.16, 0, -0.5), (-0.26, 0, 0.35), (0.12, 0, 1.36), 0.3, vine)]
    bases += [((x * 0.35, 0.1, -1.4), (x * 0.85, 0.1, -0.7), (x * 0.62, 0.05, 0.0), (x * 1.05, 0, 0.55), 0.2, dark) for x in (-1, 1)]
    for a, b, c, d, r, mat in bases:
        s.tube([a, b, c, d], [r, r * 0.92, r * 0.7, 0.01], mat, line=0.08)
        pts = [Vector(p) for p in (a, b, c, d)]
        for i, t in enumerate((0.35, 0.75, 1.15, 1.6, 2.05, 2.45)):
            k = int(t)
            at = pts[k].lerp(pts[min(3, k + 1)], t - k)
            x = 1 if i % 2 else -1
            s.lathe([(r * 0.34, 0), (0.005, r * 1.35)], spike, at + Vector((x * r * 0.55, -0.06, 0)), aim((x, -0.25, 0.45)), seg=10, line=0.055)
    for x in (-0.55, 0.5):
        at = Vector((x, -0.35, -1.05))
        for i in range(5):
            a = math.tau * i / 5
            s.ball(at + Vector((0.13 * math.cos(a), 0, 0.13 * math.sin(a))), (0.11, 0.06, 0.11), petal, line=0.04)
        s.ball(at + Vector((0, -0.06, 0)), 0.07, s.mat("#fff3a6", 0.3, 0, 0.8), line=0)


def arrow(s):
    wood, glow = s.mat("#a8672f", 0.5), s.mat("#ffe76a", 0.15, 0, 1.3)
    fletch, gold = s.mat("#3fbf6a", 0.6, 0, 0.2), s.mat("#f5b820", 0.25, 0.6)
    s.limb((-1.15, 0, 0), (0.75, 0, 0), 0.075, 0.075, wood, line=0.09)
    s.plate([(0.62, 0.36), (0.86, 0), (0.62, -0.36), (1.45, 0)], 0.16, glow, bevel=0.02, dome=0.08, line=0.09)
    s.lathe([(0.1, 0), (0.13, 0.05), (0.1, 0.16)], gold, (0.56, 0, 0), (0, 90, 0), line=0.05)
    for z in (-1, 1):
        wing = [(-1.42, z * 0.38), (-1.1, z * 0.04), (-0.55, z * 0.04), (-0.82, z * 0.38)]
        s.plate(wing if z > 0 else wing[::-1], 0.08, fletch, bevel=0.01, line=0.08)


def leaf(s):
    s.leaf((0, 0, -0.95), 1.95, 0.62, s.mat("#f2fff2", 0.6, 0, 0.25), line=0.12)
    s.limb((0, -0.32, -0.7), (0, -0.2, 0.55), 0.05, 0.02, s.mat("#b9d6b9", 0.7), line=0)


def rock(s):
    s.rock((0, 0, 0), (0.85, 0.75, 0.78), s.mat("#e4dcd4", 0.9), seed=4, rough=0.45, line=0.12)


def shard(s):
    s.lathe([(0.2, -1.1), (0.52, -0.2), (0.4, 0.35), (0.005, 1.25)], s.mat("#f1fbff", 0.08, 0, 0.35), rot=(0, 0, 12), seg=6, smooth=False, bevel=0.03, line=0.12)


def plus(s):
    white = s.mat("#f4fff6", 0.35, 0, 0.5)
    s.box((0, 0, 0), (0.52, 0.4, 1.7), white, bevel=0.12, line=0.14)
    s.box((0, 0, 0), (1.7, 0.4, 0.52), white, bevel=0.12, line=0.14)
    s.box((0, -0.03, 0), (0.8, 0.4, 0.5), white, bevel=0.05, line=0)


def flower(s):
    petal, core = s.mat("#ff9ad5", 0.45, 0, 0.3), s.mat("#ffe27a", 0.3, 0, 0.9)
    stem, green = s.mat("#1f9d57", 0.6), s.mat("#3fcf74", 0.6)
    s.tube([(0, 0, -1.35), (0.1, 0, -0.7), (0, 0, 0.1)], [0.1, 0.09, 0.08], stem, line=0.08)
    for x in (-1, 1):
        s.leaf((0.04, 0, -1.25), 1.0, 0.27, green, (0, x * 56, 0), line=0.08)
    c = Vector((0, -0.12, 0.35))
    for i in range(6):
        a = math.tau * i / 6 + 0.26
        s.ball(c + Vector((0.46 * math.cos(a), 0, 0.46 * math.sin(a))), (0.36, 0.14, 0.27), petal, (0, -math.degrees(a), 0), line=0.08)
    s.ball(c + Vector((0, -0.12, 0)), (0.27, 0.18, 0.27), core, line=0.06)


def golden_sword(s):
    sword(s, (0, 0, -0.5), (0, 0, 1), s.mat("#f5b820", 0.25, 0.6), s.mat("#ff5a3c", 0.12, 0, 0.7), s.mat("#7a3b1e", 0.6))


def black_hole(s):
    dark, hot = s.mat("#04030c", 0.35), s.mat("#7fe3ff", 0.2, 0, 1.6)
    violet, pale = s.mat("#6f5bff", 0.3, 0, 1.1), s.mat("#f1fdff", 0.2, 0, 2.2)
    s.ball((0, 0, 0), 0.72, dark, line=0)
    tilt = Matrix.Rotation(math.radians(20), 4, "Y") @ Matrix.Rotation(math.radians(8), 4, "X")

    def ring(r, w, mat, wob=0.0, line=0.0):
        pts = []
        for i in range(49):
            a = math.tau * i / 48
            rr = r + wob * math.sin(a * 5)
            pts.append(tilt @ Vector((rr * math.cos(a), rr * math.sin(a), 0)))
        s.tube(pts, [w] * 49, mat, steps=1, seg=10, line=line)

    ring(1.32, 0.05, violet, 0.03)
    ring(1.16, 0.08, hot, 0.02)
    ring(1.0, 0.055, pale)
    rim = [(0.77 * math.cos(a), -0.1, 0.77 * math.sin(a)) for a in [math.tau * i / 40 for i in range(41)]]
    s.tube(rim, [0.045] * 41, hot, steps=1, line=0)


def crater(s):
    burnt, dark = s.mat("#2a1711", 0.97), s.mat("#120907", 0.98)
    lava, stone = s.mat("#ff7a1f", 0.3, 0, 1.7), s.mat("#4b3a33", 0.95)
    rng = random.Random(5)
    s.lathe([(1.12, 0), (1.0, 0.05), (0.74, 0.02)], burnt, wave=lambda a, i: (1 + 0.09 * math.sin(a * 7) + 0.05 * math.sin(a * 13), 0), seg=90, line=0)
    s.lathe([(0.72, 0.03), (0.6, 0.06)], dark, wave=lambda a, i: (1 + 0.07 * math.sin(a * 6 + 1), 0), seg=70, line=0)
    for i in range(9):
        a = math.tau * i / 9 + rng.uniform(-0.15, 0.15)
        pts = [(r * math.cos(a + w), r * math.sin(a + w), 0.09) for r, w in [(0.08, 0), (0.42, 0.14), (0.68, -0.08), (rng.uniform(0.9, 1.1), 0.06)]]
        s.tube(pts, [0.06, 0.05, 0.035, 0.004], lava, steps=2, seg=8, line=0)
    for i in range(16):
        a, r = math.tau * i / 16 + rng.uniform(-0.1, 0.1), rng.uniform(0.95, 1.16)
        k = rng.uniform(0.07, 0.15)
        s.rock((r * math.cos(a), r * math.sin(a), 0.05), k, stone, seed=i, bevel=0, line=0.04)


# ---- bursts ------------------------------------------------------------------
def _cloud(seed, count):
    rng = random.Random(seed)
    for i in range(count):
        z = rng.uniform(-0.25, 0.95)
        a = i * 2.39996
        flat = math.sqrt(max(0, 1 - z * z))
        yield Vector((flat * math.cos(a), flat * math.sin(a), z)), rng.uniform(0.45, 1), rng.uniform(0.7, 1.25), rng.random(), i


def _puffs(s, t, seed, count, spread, body, color):
    out = 0.32 + 0.68 * (1 - (1 - t) ** 3)
    for d, far, big, late, i in _cloud(seed, count):
        # Each puff swells, then is eaten away: later for some than for others.
        life = t / (0.72 + 0.28 * late)
        if life >= 1:
            continue
        size = body * big * math.sin(math.pi * min(1, 0.2 + life * 0.8)) ** 0.7
        at = d * far * spread * out + Vector((0, 0, 0.35 * t * t))
        blob = s.rock(at, size, color(life, late), seed=seed + i, rough=0.45, detail=3, bevel=0, line=0.05)
        blob.data.shade_smooth()


FIRE = [(0, "#fff3b0"), (0.16, "#ffd23f"), (0.36, "#ff8a1f"), (0.56, "#e8401c"), (0.74, "#6b2a20"), (1, "#2c2224")]


def blast(s, t):
    def color(life, late):
        k = max(0, min(1, life * 1.05 + (late - 0.5) * 0.34))
        return s.mat(_ramp(FIRE, k), 0.8, 0, round(max(0, 0.75 * (1 - k * 1.45)), 2))

    _puffs(s, t, 3, 44, 1.2, 0.3, color)


def puff(s, t):
    _puffs(s, t, 9, 28, 1.2, 0.28, lambda life, late: s.mat("#c9c9d2", 0.95))


# ---- light -------------------------------------------------------------------
def _grain(x, y, scale, seed):
    """Smooth random values 0..1."""
    rng = np.random.default_rng(seed)
    grid = rng.random((64, 64))
    u, v = (x * scale) % 64, (y * scale) % 64
    i, j = u.astype(int), v.astype(int)
    fu, fv = u - i, v - j
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    g = lambda a, b: grid[a % 64, b % 64]
    return (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv


def vortex(x, y, r, a):
    turn = a + 5.2 * np.log(r + 0.12)
    arms = (0.5 + 0.5 * np.cos(3 * turn)) ** 1.3
    # Whole numbers of cells around the circle keep the streaks free of a seam.
    streak = _grain((turn / math.tau % 1) * 64, r * 5 + 20, 1, 2)
    fade = np.clip(1 - r, 0, 1) ** 0.6 * np.clip(r * 5, 0, 1)
    return (arms * (0.5 + 0.7 * streak) + 0.12) * fade * 1.5


def slash(x, y, r, a):
    """A crescent bulging to the right, bright at its cutting edge."""
    ang = np.arctan2(y, x + 0.55)
    rad = np.hypot(x + 0.55, y)
    half = 0.8
    along = np.clip(1 - (np.abs(ang) / half) ** 2.4, 0, 1)
    edge = 1.3
    depth = (edge - rad) / (0.78 * along + 1e-3)
    inside = (depth > 0) & (depth < 1)
    streak = 0.55 + 0.6 * _grain(rad * 26, ang * 1.6 + 9, 1, 4)
    body = np.where(inside, (1 - np.clip(depth, 0, 1)) ** 1.1 * streak, 0)
    rim = np.exp(-(((rad - edge + 0.035) / 0.028) ** 2)) * along**0.6
    return (body + rim) * np.clip(along * 3, 0, 1)


def wave(x, y, r, a):
    """A shock wave: hard front at 88 % of the picture, torn light behind it."""
    streak = _grain((a / math.tau % 1) * 64, np.zeros_like(r) + 3, 1, 6)
    fine = _grain((a / math.tau % 1) * 192 % 64, r * 3 + 9, 1, 7)
    front = np.exp(-(((r - 0.86) / 0.022) ** 2))
    tail = np.clip((r - 0.5) / 0.36, 0, 1) ** 2.4 * (r < 0.87) * (0.12 + 0.75 * streak * fine)
    return front * (0.75 + 0.25 * streak) + tail


PICTURES = {
    "skill_rally_heal": thing(icon_heal, 160, 2.75, yaw=18),
    "skill_attack_order": thing(icon_attack, 160, 2.75, yaw=10),
    "skill_loot_vortex": thing(icon_loot, 160, 2.75, yaw=16),
    "skill_meteor_strike": thing(icon_meteor, 160, 2.85),
    "fx_meteor": thing(_meteor, 256, 3.0, pitch=0),
    "fx_shield": thing(shield, 256, 2.9, yaw=14),
    "fx_thorn": thing(thorn, 256, 3.0, pitch=0),
    "fx_arrow": thing(arrow, (128, 48), 3.2, pitch=0),
    "fx_leaf": thing(leaf, 64, 2.3, pitch=0),
    "fx_rock": thing(rock, 64, 2.2),
    "fx_shard": thing(shard, 64, 2.8, pitch=0),
    "fx_plus": thing(plus, 64, 2.2, pitch=0, yaw=18),
    "fx_flower": thing(flower, 128, 3.0, pitch=0, yaw=14),
    "fx_sword": thing(golden_sword, 128, 1.95, pitch=0, yaw=16),
    "fx_hole": thing(black_hole, 256, 3.0),
    "fx_crater": thing(crater, 256, 2.6, pitch=math.radians(62)),
    "fx_blast": flipbook(blast, 256, 3.05),
    "fx_puff": flipbook(puff, 128, 3.0),
    "fx_vortex": painted(vortex),
    "fx_slash": painted(slash),
    "fx_wave": painted(wave),
}
