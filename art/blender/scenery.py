"""Plants, stones and ground of both stages."""

import math
import random
import tempfile
from pathlib import Path

from mathutils import Vector
from PIL import Image

from kit import BOX, UNITS, Stage

# The forest is dim: props are lit softer than characters, so that those stand out.
DIM = {"key": 2.5, "rim": 1.5, "sky": 0.5}


def picture(build, size=256, scale=1.0, **light):
    def run(key, save):
        stage = Stage(yaw=0, samples=48)
        with stage.part("all"):
            build(stage, random.Random(7))
        stage.turn(scale)
        stage.light(**{**DIM, **light})
        stage.camera(width=BOX / UNITS)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "a.png"
            stage.render(path, size)
            save(Image.open(path).convert("RGBA"), key)

    return run


def _pine(s, rng):
    greens = ["#1d6b45", "#237a4c", "#2c8c55", "#38a062"]
    s.lathe([(0.3, 0), (0.22, 0.12), (0.18, 0.7)], s.mat("#6a4226", 0.9), wave=lambda a, i: (1 + 0.12 * math.sin(a * 5) * (i == 0), 0))
    for i, (z, r, h) in enumerate([(0.55, 1.12, 0.95), (1.08, 0.93, 0.88), (1.58, 0.72, 0.8), (2.04, 0.48, 0.74)]):
        n = 9 - i

        def tier(a, k, n=n, i=i):
            bump = math.cos(a * n + i)
            return (1 + 0.09 * bump, -0.1 * bump) if k < 2 else (1 + 0.04 * bump, 0)

        s.lathe([(r * 0.82, 0.05), (r, 0), (r * 0.86, 0.14), (r * 0.5, h * 0.55), (0.05, h)], s.mat(greens[i], 0.9), (0, 0, z), wave=tier, seg=72)


def _oak(s, rng):
    trunk = s.mat("#6d472b", 0.9)
    s.tube([(0, 0, 0), (0.05, 0, 0.5), (-0.03, 0, 1.2)], [0.3, 0.2, 0.19], trunk)
    for x in (-1, 1):
        s.tube([(0, 0, 0.8), (x * 0.3, 0, 1.15), (x * 0.5, 0, 1.5)], [0.12, 0.1, 0.06], trunk)
        s.tube([(x * 0.1, -0.1, 0.12), (x * 0.36, -0.2, 0.03)], [0.12, 0.03], trunk)
    blobs = [(-0.62, 0.1, 1.5, 0.52), (0.62, 0.1, 1.5, 0.54), (0, 0.2, 1.62, 0.72), (-0.36, 0, 2.04, 0.54), (0.38, 0, 2.06, 0.55), (0, -0.05, 2.42, 0.46), (0.02, -0.35, 1.6, 0.52)]
    greens = ["#1f6b3f", "#22753f", "#1f6b3f", "#2b8a49", "#2f9150", "#3da35a", "#2b8a49"]
    for i, (x, y, z, r) in enumerate(blobs):
        s.rock((x, y, z), (r, r * 0.9, r * 0.84), s.mat(greens[i], 0.95), seed=i, rough=0.32, detail=3, bevel=0)


def _bush(s, rng):
    for i, (x, y, z, r) in enumerate([(-0.62, 0.1, 0.52, 0.56), (0.62, 0.1, 0.5, 0.54), (0, 0.1, 0.8, 0.76), (0.1, -0.35, 0.46, 0.5)]):
        s.rock((x, y, z), (r, r * 0.9, r * 0.86), s.mat(["#23743f", "#267b43", "#2f9150", "#37a05a"][i], 0.95), seed=i + 3, rough=0.32, detail=3, bevel=0)
    for x, y, z in [(-0.55, -0.45, 0.75), (0.02, -0.55, 1.18), (0.45, -0.66, 0.7), (-0.12, -0.8, 0.5), (0.78, -0.35, 0.82)]:
        s.ball((x, y, z), 0.095, s.mat("#ff5d73", 0.3), line=0.04)


def _boulder(s, rng):
    s.rock((-0.12, 0.1, 0.62), (0.98, 0.76, 0.72), s.mat("#7a889e", 0.9), seed=2, rough=0.4, bevel=0.04)
    s.rock((0.88, -0.25, 0.32), (0.46, 0.4, 0.38), s.mat("#69778d", 0.9), seed=5, rough=0.4, bevel=0.03)
    s.rock((-0.95, -0.3, 0.2), (0.28, 0.26, 0.24), s.mat("#69778d", 0.9), seed=9, rough=0.4, bevel=0.02)
    moss = s.mat("#4d9a4c", 0.95)
    s.ball((-0.2, 0.02, 1.2), (0.6, 0.5, 0.16), moss, shape=lambda v: (v.x * (1 + 0.12 * math.sin(math.atan2(v.y, v.x) * 5)), v.y, v.z))


def _stump(s, rng):
    bark, wood = s.mat("#6b4228", 0.9), s.mat("#c79a62", 0.8)
    s.lathe([(0.84, 0), (0.72, 0.16), (0.66, 0.5), (0.68, 0.86)], bark, wave=lambda a, i: (1 + (0.16 if i == 0 else 0.05) * math.sin(a * 6), 0), seg=60)
    s.lathe([(0.62, 0), (0.6, 0.06)], wood, (0, 0, 0.86), line=0.03)
    for i, r in enumerate((0.46, 0.4, 0.28, 0.22, 0.1)):
        s.lathe([(r, 0), (r, 0.05)], wood if i % 2 else s.mat("#9a6d3c", 0.8), (0, 0, 0.9 + 0.012 * i), line=0)
    for i, x in enumerate((-0.5, -0.2, 0.55)):
        s.lathe([(0.05, 0), (0.05, 0.2)], s.mat("#f3e3c4", 0.7), (x, -0.62, 0.3 + 0.1 * i), line=0.04)
        s.ball((x, -0.62, 0.52 + 0.1 * i), (0.17, 0.17, 0.11), s.mat("#d9793f", 0.5), line=0.045)
    s.ball((0.4, 0.2, 0.9), (0.4, 0.3, 0.1), s.mat("#4d9a4c", 0.95), line=0.04)


def _mushrooms(s, rng):
    cap, stem = s.mat("#1fb6d9", 0.3, 0, 0.55), s.mat("#d8f4f7", 0.6, 0, 0.15)
    spot = s.mat("#d6fbff", 0.3, 0, 1.2)
    for x, y, h, r in [(-0.5, 0.15, 1.5, 0.66), (0.55, 0, 1.0, 0.5), (0.02, -0.4, 0.62, 0.34)]:
        s.tube([(x * 0.8, y, 0), (x * 0.9, y, h * 0.5), (x, y, h)], [r * 0.3, r * 0.22, r * 0.24], stem)
        s.lathe([(r * 0.3, 0), (r, -0.04), (r * 0.98, 0.08), (r * 0.7, r * 0.56), (r * 0.3, r * 0.78), (0.02, r * 0.83)], cap, (x, y, h))
        for a, e in [(-0.5, 0.5), (0.4, 0.72), (0.1, 0.25), (-0.1, 0.95)]:
            d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
            s.ball((x + d.x * r * 0.86, y + d.y * r * 0.86, h + d.z * r * 0.76), r * 0.13, spot, line=0)


def _grass(s, rng):
    for i in range(11):
        a = (i / 10 - 0.5) * 2
        h = 1.7 - 0.75 * abs(a) + rng.uniform(-0.2, 0.2)
        s.tube([(a * 0.4, rng.uniform(-0.2, 0.2), 0), (a * 0.6, 0, h * 0.55), (a * 1.15, 0, h)], [0.13, 0.115, 0.01], s.mat(["#2f8f4a", "#3aa556", "#51bd63"][i % 3], 0.9), seg=8, line=0.05)


def _fern(s, rng):
    for i in range(9):
        a = math.radians(-80 + 20 * i)
        tip = Vector((math.sin(a) * 1.35, -0.35 * math.cos(i), 0.35 + math.cos(a) * 1.25))
        mid = tip * 0.55 + Vector((0, 0, 0.3))
        color = s.mat("#2b8a49" if i % 2 else "#3aa556", 0.9)
        s.tube([(0, 0, 0), mid, tip], [0.05, 0.04, 0.01], color, seg=8, line=0.04)
        for k in range(1, 7):
            t = k / 7
            p = mid * (2 * t * (1 - t)) + tip * t * t
            for side in (-1, 1):
                s.leaf(p, 0.38 * (1 - t * 0.7), 0.075, color, (0, math.degrees(a) + side * 62, 0), line=0.035)


def _pillar(s, rng):
    stone, pale, dark = s.mat("#7a6c5e", 0.92), s.mat("#93836f", 0.92), s.mat("#5a4e44", 0.94)
    rune = s.mat("#ff9a3d", 0.3, 0, 1.1)
    s.box((0, 0, 0.13), (1.5, 1.2, 0.26), dark, bevel=0.06)
    s.box((0, 0, 0.36), (1.22, 0.98, 0.22), stone, bevel=0.05)
    s.box((0, 0, 1.4), (0.92, 0.78, 1.9), pale, bevel=0.07, taper=0.94)
    top = [(-0.45, -0.4), (0.45, -0.4), (0.43, 0.06), (0.2, 0.4), (0.06, 0.16), (-0.16, 0.34), (-0.42, 0.02)]
    s.plate(top, 0.72, stone, (0, 0, 2.52), bevel=0.05)
    for x in (-0.22, 0.22):
        s.box((x * 1.35, -0.4, 1.35), (0.05, 0.06, 1.4), dark, bevel=0.01, line=0)
    for a, b in [((0, 1.0), (0, 1.8)), ((0, 1.8), (-0.13, 1.62)), ((0, 1.8), (0.13, 1.62)), ((0, 1.0), (-0.13, 1.18)), ((0, 1.0), (0.13, 1.18))]:
        s.limb((a[0], -0.4, a[1]), (b[0], -0.4, b[1]), 0.03, 0.03, rune, line=0)
    s.tube([(0.3, -0.4, 2.3), (0.4, -0.42, 2.05), (0.28, -0.43, 1.9), (0.36, -0.43, 1.7)], [0.03, 0.03, 0.025, 0.006], dark, line=0)
    s.rock((0.85, -0.55, 0.16), (0.26, 0.22, 0.2), stone, seed=3, bevel=0.02)


def _column(s, rng):
    stone, pale, dark = s.mat("#867660", 0.92), s.mat("#9c8b74", 0.92), s.mat("#5a4e44", 0.94)
    s.box((0, 0, 0.14), (1.36, 1.2, 0.28), dark, bevel=0.06)
    s.lathe([(0.56, 0), (0.6, 0.08), (0.5, 0.18)], stone, (0, 0, 0.28))

    def flutes(a, i):
        return 1 - 0.05 * abs(math.sin(a * 7)), (0.24 * math.sin(a + 0.6) + 0.1 * math.sin(a * 3) if i > 2 else 0)

    s.lathe([(0.46, 0), (0.44, 0.1), (0.42, 1.0), (0.41, 1.45), (0.2, 1.42)], pale, (0, 0, 0.44), wave=flutes, seg=84)
    s.lathe([(0.44, 0), (0.47, 0.02), (0.47, 0.06), (0.44, 0.08)], dark, (0, 0, 1.12), line=0.03)
    d = Vector((0.92, -0.3, 0.0))
    s.lathe([(0.4, 0), (0.4, 0.6), (0.2, 0.62)], stone, (0.62, -0.62, 0.4), d.to_track_quat("Z", "Y").to_matrix().to_4x4(), wave=lambda a, i: (1 - 0.05 * abs(math.sin(a * 7)), 0.1 * math.sin(a * 2) * (i > 0)), seg=84)
    for i, x in enumerate((-0.25, 0.05, 0.28)):
        s.tube([(x, -0.36, 1.95 - 0.05 * i), (x - 0.08, -0.47, 1.6), (x + 0.02, -0.48, 1.25 - 0.12 * i)], [0.05, 0.045, 0.012], s.mat("#7d7a3e", 0.9), line=0.035)


def _rubble(s, rng):
    tones = ["#8a7a67", "#75675a", "#64574b"]
    for i, (x, y, z, r) in enumerate([(-0.5, 0.15, 0.48, 0.62), (0.52, 0.1, 0.52, 0.6), (0.02, 0.25, 0.92, 0.5), (0.1, -0.45, 0.34, 0.48), (-0.95, -0.35, 0.18, 0.25), (1.08, -0.35, 0.18, 0.24)]):
        s.box((x, y, z), (r * 1.4, r * 1.2, r * 1.15), s.mat(tones[i % 3], 0.94), (rng.uniform(-24, 24), rng.uniform(-28, 28), rng.uniform(0, 90)), bevel=0.07, taper=0.84)


def _brazier(s, rng):
    bronze, dark = s.mat("#a8702f", 0.4, 0.45), s.mat("#5b3a1c", 0.6, 0.3)
    coal = s.mat("#2a1a12", 0.95)
    for a in (-150, -90, -30, 90):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        s.tube([(x * 0.4, y * 0.36, 0.72), (x * 0.66, y * 0.6, 0.36), (x * 0.6, y * 0.54, 0.05)], [0.11, 0.1, 0.09], dark)
    s.lathe([(0.3, 0), (0.68, 0.18), (0.94, 0.56), (0.98, 0.6), (0.98, 0.7), (0.84, 0.7), (0.74, 0.58)], bronze, (0, 0, 0.52), squash=0.9)
    s.lathe([(0.78, 0), (0.7, 0.08)], coal, (0, 0, 1.1), squash=0.9, line=0)
    for i in range(9):
        a = math.tau * i / 9
        s.rock((0.5 * math.cos(a), 0.42 * math.sin(a), 1.2), 0.17, s.mat("#ff7a1f", 0.6, 0, 0.9) if i % 2 else coal, seed=i, bevel=0, line=0)
    for x, h, w, c in [(0, 1.25, 0.34, "#ff8a1f"), (-0.3, 0.82, 0.22, "#ff8a1f"), (0.32, 0.9, 0.23, "#ff8a1f")]:
        s.tube([(x, 0, 1.12), (x * 1.25, -0.02, 1.12 + h * 0.35), (x * 0.8 + 0.06, 0, 1.12 + h * 0.72), (x * 0.9 - 0.04, 0, 1.12 + h)], [w * 0.7, w, w * 0.5, 0.01], s.mat(c, 0.4, 0, 1.0), line=0.05)
    s.tube([(0.02, -0.34, 1.18), (0, -0.36, 1.45), (0.05, -0.34, 1.68), (0.0, -0.3, 1.92)], [0.14, 0.18, 0.1, 0.01], s.mat("#ffe27a", 0.3, 0, 1.6), line=0)


def _urn(s, rng):
    clay, dark, band = s.mat("#b4623a", 0.7), s.mat("#4a2413", 0.9), s.mat("#e0a263", 0.7)
    s.lathe([(0.42, 0), (0.5, 0.05), (0.92, 0.66), (0.96, 0.98), (0.74, 1.42), (0.46, 1.6), (0.44, 1.72), (0.6, 1.84), (0.6, 1.94), (0.46, 1.94), (0.38, 1.8)], clay, (0, 0, 0.02))
    s.lathe([(0.45, 0), (0.44, 0.02)], dark, (0, 0, 1.9), line=0)
    s.lathe([(0.95, 0), (0.985, 0.04), (0.98, 0.12), (0.93, 0.16)], band, (0, 0, 0.86), line=0.035)
    for i in range(16):
        a = math.tau * i / 16
        s.ball((0.82 * math.cos(a), 0.82 * math.sin(a), 1.32), 0.055, band, line=0)
    s.tube([(0.2, -0.56, 1.6), (0.06, -0.78, 1.36), (0.24, -0.9, 1.12), (0.08, -0.99, 0.82), (0.18, -0.93, 0.62)], [0.02, 0.04, 0.045, 0.04, 0.006], dark, steps=1, line=0)
    for x in (-1, 1):
        s.tube([(x * 0.5, 0, 1.66), (x * 0.95, 0, 1.62), (x * 0.9, 0, 1.16)], [0.075, 0.085, 0.075], clay)


def _dry_grass(s, rng):
    for i in range(11):
        a = (i / 10 - 0.5) * 2
        h = 1.65 - 0.7 * abs(a) + rng.uniform(-0.25, 0.2)
        s.tube([(a * 0.35, rng.uniform(-0.2, 0.2), 0), (a * 0.6, 0, h * 0.6), (a * 1.25, 0, h)], [0.12, 0.1, 0.01], s.mat(["#8a7145", "#a58a55", "#6f5b38"][i % 3], 0.9), seg=8, line=0.05)


def _bramble(s, rng):
    for i in range(10):
        a = math.radians(-80 + 160 * i / 9)
        color = s.mat("#6d4a33" if i % 2 else "#855c3e", 0.9)
        tip = Vector((math.sin(a) * 1.25, 0.3 * math.cos(i * 2), 0.3 + math.cos(a) * 1.35))
        mid = tip * 0.55 + Vector((0.12 * (-1) ** i, 0, 0.18))
        s.tube([(0, 0, 0), mid, tip], [0.075, 0.055, 0.01], color, seg=8, line=0.045)
        for t in (0.4, 0.62, 0.82):
            p = mid * (2 * t * (1 - t)) + tip * t * t
            for side in (-1, 1):
                s.lathe([(0.035, 0), (0.004, 0.2)], color, p, (0, math.degrees(a) + side * 55, 0), seg=6, line=0.035)


pine = picture(_pine)
oak = picture(_oak)
bush = picture(_bush, 128)
boulder = picture(_boulder, 128)
stump = picture(_stump, 128)
mushrooms = picture(_mushrooms, 128)
grass = picture(_grass, 64)
fern = picture(_fern, 128)
pillar = picture(_pillar, scale=0.86)
column = picture(_column, scale=0.88)
rubble = picture(_rubble, 128, scale=0.92)
brazier = picture(_brazier, 128)
urn = picture(_urn, 128)
dry_grass = picture(_dry_grass, 64)
bramble = picture(_bramble, 128)

# ---- ground ----------------------------------------------------------------
TILE = 8.0  # metres along one side of a tile
TILE_PX = 512


def tile(build):
    """A square seen from straight above that repeats without seams: everything is laid out nine times."""

    def run(key, save):
        stage = Stage(yaw=0, samples=48)
        with stage.part("all"):
            build(stage, random.Random(11))
        stage.light(key=2.2, rim=0.6, sky=0.55)
        stage.camera(width=TILE, middle=0, pitch=math.pi / 2)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "a.png"
            stage.render(path, TILE_PX)
            save(Image.open(path).convert("RGB"), key)

    return run


def _wrap(x, y, reach):
    for dx in (-TILE, 0, TILE):
        for dy in (-TILE, 0, TILE):
            if abs(x + dx) < TILE / 2 + reach and abs(y + dy) < TILE / 2 + reach:
                yield x + dx, y + dy


def _soil(s, color, height, n=128):
    """Gently rolling, repeating ground."""
    k = 2 * math.pi / TILE
    size = TILE * 1.25

    def z(x, y):
        waves = [(1, 2, 0.4), (3, -1, 1.7), (-2, 3, 0.9), (5, 4, 2.2), (-6, 5, 0.1), (9, -7, 1.1)]
        return height * sum(math.sin(k * (a * x + b * y) + c) / (1 + 0.3 * (abs(a) + abs(b))) for a, b, c in waves)

    s.cloth(lambda u, v: ((u - 0.5) * size, (v - 0.5) * size, z((u - 0.5) * size, (v - 0.5) * size)), color, nu=n, nv=n, thick=0, line=0)
    return z


def _forest_floor(s, rng):
    z = _soil(s, s.mat("#1d4a31", 0.95), 0.16)
    blades = [s.mat(c, 0.95) for c in ("#205238", "#235a3a", "#1b4a30", "#286541")]
    verts = {i: [] for i in range(4)}
    for _ in range(2600):
        x, y = rng.uniform(-TILE / 2, TILE / 2), rng.uniform(-TILE / 2, TILE / 2)
        a, length, m = rng.uniform(0, math.tau), rng.uniform(0.16, 0.34), rng.randrange(4)
        dx, dy = math.cos(a), math.sin(a)
        w = 0.022
        for px, py in _wrap(x, y, 0.4):
            h = z(px, py)
            verts[m].append([(px - dy * w, py + dx * w, h), (px + dy * w, py - dx * w, h), (px + dx * length, py + dy * length, h + length * 0.6)])
    for m, tris in verts.items():
        s.add([p for t in tris for p in t], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tris))], blades[m], line=0, smooth=False)
    for i in range(30):
        x, y = rng.uniform(-TILE / 2, TILE / 2), rng.uniform(-TILE / 2, TILE / 2)
        color, size = rng.choice([("#2f7a48", 0.12), ("#2f7a48", 0.1), ("#5b6a52", 0.07), ("#7f6a3c", 0.08)])
        for px, py in _wrap(x, y, 0.4):
            s.ball((px, py, z(px, py)), (size, size * 0.8, 0.05), s.mat(color, 0.95), line=0)


def _forest_path(s, rng):
    z = _soil(s, s.mat("#5e4630", 0.95), 0.05)
    for i in range(170):
        x, y = rng.uniform(-TILE / 2, TILE / 2), rng.uniform(-TILE / 2, TILE / 2)
        r = rng.choice([0.05, 0.06, 0.08, 0.1, 0.17])
        color = s.mat(rng.choice(["#75604a", "#6a543c", "#7f7362", "#54402c"]), 0.95)
        for px, py in _wrap(x, y, 0.4):
            s.rock((px, py, z(px, py)), (r, r * 0.8, r * 0.5), color, seed=i, detail=1, bevel=0, line=0)


def _slab(s, x, y, w, h, turn, tone, rng, lift=0.0):
    tilt = (rng.uniform(-1.5, 1.5), rng.uniform(-1.5, 1.5), turn)
    for px, py in _wrap(x, y, max(w, h)):
        s.box((px, py, 0.02 + lift), (w, h, 0.2), s.mat(tone, 0.95), tilt, bevel=0.045, line=0)


def _ruin_floor(s, rng):
    z = _soil(s, s.mat("#3b3026", 0.96), 0.07)
    tones = ["#54483c", "#5c4f42", "#4b4036", "#584b3f"]
    for i in range(8):
        for j in range(8):
            if rng.random() > 0.34:
                continue
            x = -TILE / 2 + 0.5 + i + rng.uniform(-0.09, 0.09)
            y = -TILE / 2 + 0.5 + j + rng.uniform(-0.09, 0.09)
            w = rng.uniform(0.6, 0.86)
            _slab(s, x, y, w, rng.uniform(0.6, 0.86), rng.uniform(-14, 14), rng.choice(tones), rng, rng.uniform(-0.05, 0.02))
    for i in range(90):
        x, y, r = rng.uniform(-4, 4), rng.uniform(-4, 4), rng.choice([0.04, 0.06, 0.08, 0.12])
        color = s.mat(rng.choice(["#5d5044", "#6a5b4c", "#4a3e33"]), 0.95)
        for px, py in _wrap(x, y, 0.4):
            s.rock((px, py, z(px, py) + 0.05), (r, r * 0.8, r * 0.6), color, seed=i, detail=1, bevel=0, line=0)
    tris = []
    for _ in range(420):
        x, y, a, n = rng.uniform(-4, 4), rng.uniform(-4, 4), rng.uniform(0, math.tau), rng.uniform(0.12, 0.26)
        dx, dy = math.cos(a), math.sin(a)
        for px, py in _wrap(x, y, 0.4):
            tris += [(px - dy * 0.02, py + dx * 0.02, 0.1), (px + dy * 0.02, py - dx * 0.02, 0.1), (px + dx * n, py + dy * n, 0.25)]
    s.add(tris, [(k, k + 1, k + 2) for k in range(0, len(tris), 3)], s.mat("#6b5736", 0.95), line=0, smooth=False)


def _ruin_path(s, rng):
    _soil(s, s.mat("#2f261f", 0.96), 0.03)
    tones = ["#76675a", "#807062", "#6b5d50", "#8a7968"]
    rows, high = 18, TILE / 18
    for j in range(rows):
        cuts = [0.0]
        while cuts[-1] < TILE - 0.9:
            cuts.append(cuts[-1] + rng.uniform(0.42, 0.72))
        cuts.append(TILE)
        shift = rng.uniform(0, 1)
        for a, b in zip(cuts, cuts[1:]):
            x = (((a + b) / 2 + shift) % TILE) - TILE / 2
            _slab(s, x, -TILE / 2 + (j + 0.5) * high, b - a - 0.05, high - 0.05, rng.uniform(-2, 2), rng.choice(tones), rng, rng.uniform(-0.02, 0.02))


forest_floor = tile(_forest_floor)
forest_path = tile(_forest_path)
ruin_floor = tile(_ruin_floor)
ruin_path = tile(_ruin_path)
