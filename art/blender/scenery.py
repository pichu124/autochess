"""Plants, stones and ground of the Mist Forest."""

import math
import random
import tempfile
from pathlib import Path

from mathutils import Vector
from PIL import Image

from kit import BOX, UNITS, Stage

# The forest is dim: props are lit softer than characters, so that those stand out.
DIM = {"key": 2.5, "rim": 1.5, "sky": 0.5}


def picture(build, size=256, **light):
    def run(key, save):
        stage = Stage(yaw=0, samples=48)
        with stage.part("all"):
            build(stage, random.Random(7))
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


pine = picture(_pine)
oak = picture(_oak)
bush = picture(_bush, 128)
boulder = picture(_boulder, 128)
stump = picture(_stump, 128)
mushrooms = picture(_mushrooms, 128)
grass = picture(_grass, 64)
fern = picture(_fern, 128)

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


forest_floor = tile(_forest_floor)
forest_path = tile(_forest_path)
