"""The Snow Bastion: its boss, the beast that batters the gate, the gate itself and the winter around it."""

import math

from mathutils import Vector

from kit import aim
from scenery import TILE, _slab, _soil, _wrap, picture, tile


def frost_giant(s, star=1):
    skin, deep = s.mat("#6aa5d8", 0.6), s.mat("#3f74ad", 0.65)
    fur, shade = s.mat("#f1f6ff", 0.95), s.mat("#b9cbe4", 0.95)
    hide, iron = s.mat("#5b3f35", 0.85), s.mat("#3b4558", 0.4, 0.6)
    ice, gold = s.mat("#a6f0ff", 0.1, 0, 0.9), s.mat("#e9b44c", 0.3, 0.7)
    eye, ink = s.mat("#eaffff", 0.2, 0, 2.6), s.mat("#0c1a30", 0.5)
    for name, x in (("legB", -0.4), ("legF", 0.4)):
        with s.part(name, (x, 0, 0.7)):
            s.limb((x, 0, 0.72), (x * 1.1, 0, 0.3), 0.27, 0.25, skin)
            s.lathe([(0.3, 0), (0.36, 0.1), (0.3, 0.26)], fur, (x * 1.1, 0, 0.24), wave=lambda a, i: (1 + 0.07 * math.sin(a * 9), 0), line=0.07)
            s.ball((x * 1.15, -0.14, 0.15), (0.3, 0.42, 0.18), hide)
    with s.part("body", (0, 0, 0.75)):
        s.ball((0, 0.02, 1.24), (0.86, 0.62, 0.74), skin, line=0.1)
        for x in (-1, 1):
            s.ball((x * 0.33, -0.44, 1.5), (0.33, 0.2, 0.24), skin, line=0.05)
        s.ball((0, -0.5, 1.06), (0.42, 0.16, 0.34), s.mat("#86bbe6", 0.6), line=0)
        s.lathe([(0.84, 0), (0.8, 0.14), (0.74, 0.24)], hide, (0, 0, 0.72), squash=0.76, line=0.08)
        s.ball((0, -0.64, 0.86), (0.2, 0.09, 0.2), gold, line=0.06)
        s.ball((0, -0.71, 0.86), (0.1, 0.05, 0.1), ice, line=0)
        for i in range(5):
            x = (i - 2) * 0.3
            s.plate([(x - 0.17, 0.74), (x - 0.12, 0.4 - 0.08 * (i % 2)), (x, 0.3 - 0.08 * (i % 2)), (x + 0.12, 0.4 - 0.08 * (i % 2)), (x + 0.17, 0.74)], 0.09, hide, (0, -0.58 + 0.12 * abs(i - 2), 0), line=0.05)
        # A white pelt over the shoulders.
        for i in range(9):
            a = math.radians(-105 + 210 * i / 8)
            s.ball((0.76 * math.sin(a), -0.34 * math.cos(a) + 0.06, 1.8 - 0.07 * math.cos(a)), (0.3, 0.26, 0.24), fur if i % 2 else shade, line=0.065)
        s.tube([(-0.6, -0.42, 1.66), (0, -0.66, 1.42), (0.6, -0.42, 1.66)], [0.045, 0.05, 0.045], gold, line=0.04)
        s.lathe([(0.005, 0), (0.13, 0.13), (0.1, 0.3), (0.005, 0.4)], ice, (0, -0.72, 1.16), seg=6, smooth=False, line=0.05)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.82, 0, 1.66)):
            s.ball((k * 0.88, 0, 1.64), (0.32, 0.3, 0.32), skin)
            hand = Vector((k * 1.16, -0.42, 0.98))
            s.limb((k * 0.98, -0.04, 1.5), hand, 0.23, 0.22, skin)
            s.lathe([(0.27, 0), (0.29, 0.16), (0.26, 0.3)], iron, hand + Vector((k * -0.05, 0.08, 0.08)), aim((k * -0.3, 0.7, 1)), line=0.06)
            if k > 0:
                # A club: a tree trunk with a block of ice frozen to its end.
                s.tube([hand + Vector((-0.06, 0.12, -0.42)), hand, hand + Vector((0.1, -0.2, 1.1))], [0.1, 0.12, 0.17], hide, line=0.07)
                top = hand + Vector((0.12, -0.26, 1.42))
                s.rock(top, (0.44, 0.4, 0.5), ice, seed=4, rough=0.3, detail=1, bevel=0.02, line=0.08)
                for d in ((1, -0.2, 0.2), (-1, -0.2, 0.3), (0.3, -0.5, 1), (0.7, 0, 0.9), (-0.5, -0.3, 0.9)):
                    d = Vector(d).normalized()
                    s.lathe([(0.13, 0), (0.1, 0.14), (0.004, 0.36)], ice, top + d * 0.33, aim(d), seg=6, smooth=False, line=0.05)
            s.ball(hand, (0.25, 0.25, 0.22), skin)
            for i in (-1, 0, 1):
                s.ball(hand + Vector((i * 0.13, -0.2, -0.02)), (0.08, 0.1, 0.12), deep, line=0.035)
    with s.part("jaw", (0, -0.2, 2.0)):
        for i in range(7):
            a = (i - 3) / 3
            s.tube([(a * 0.34, -0.38, 2.02), (a * 0.36, -0.52, 1.74), (a * 0.2, -0.5, 1.42 + 0.2 * abs(a))], [0.14, 0.13, 0.01], fur if i % 2 else shade, line=0.05)
    with s.part("head", (0, -0.05, 1.98)):
        c, r = (0, -0.12, 2.24), (0.46, 0.42, 0.44)
        s.ball(c, r, skin, line=0.085)
        for x in (-1, 1):
            s.on(c, r, x * 24, 8, (0.12, 0.07, 0.05), eye, roll=x * -14, line=0.04)
            s.on(c, r, x * 25, 24, (0.22, 0.09, 0.12), fur, out=0.02, roll=x * -24, line=0.045)
            s.lathe([(0.12, 0), (0.08, 0.14), (0.004, 0.3)], skin, (x * 0.42, -0.06, 2.24), aim((x, 0.2, 0.25)), seg=10, squash=0.5, line=0.05)
            s.tube([(x * 0.02, -0.56, 2.06), (x * 0.26, -0.56, 2.02), (x * 0.46, -0.44, 1.86)], [0.09, 0.09, 0.01], fur, line=0.05)
        s.ball((0, -0.56, 2.18), (0.12, 0.13, 0.1), deep, line=0.05)
        # Crown of ice on an iron band.
        s.lathe([(0.45, 0), (0.46, 0.13)], iron, (0, -0.1, 2.44), squash=0.92, line=0.06)
        for i in range(7):
            a = math.radians(-90 + 30 * i)
            h = 0.5 - 0.22 * abs(math.sin(a))
            d = Vector((0.45 * math.sin(a), -0.4 * math.cos(a), 0))
            s.lathe([(0.1, 0), (0.09, h * 0.4), (0.004, h)], ice, Vector((0, -0.1, 2.54)) + d, aim((d.x * 0.5, d.y * 0.3, 1)), seg=6, smooth=False, line=0.05)


def siege_ram(s, star=1):
    """A woolly ram in iron, walking to the right of the picture; the model faces -y."""
    wool, shade = s.mat("#e4ddd0", 0.95), s.mat("#b8ab9c", 0.95)
    face, hoof = s.mat("#4b3d42", 0.7), s.mat("#262029", 0.6)
    horn, dark = s.mat("#d9b678", 0.5), s.mat("#a47b45", 0.5)
    iron, gold = s.mat("#55617a", 0.35, 0.6), s.mat("#e2a93c", 0.3, 0.7)
    eye = s.mat("#ff5a3c", 0.2, 0, 2.0)
    for name, x, y in (("legB", -0.3, 0.62), ("legF", -0.3, -0.42), ("legF.near", 0.3, -0.42), ("legB.near", 0.3, 0.62)):
        with s.part(name, (x, y, 0.72)):
            s.limb((x, y, 0.72), (x, y, 0.24), 0.19, 0.14, face)
            s.ball((x, y - 0.04, 0.11), (0.18, 0.2, 0.12), hoof)
            s.ball((x, y, 0.66), (0.26, 0.27, 0.22), shade)
    with s.part("tail", (0, 0.9, 1.1)):
        s.ball((0, 1.0, 1.08), (0.16, 0.2, 0.16), wool)
    with s.part("body", (0, 0, 0.8)):
        s.ball((0, 0.12, 1.06), (0.62, 0.88, 0.58), wool, line=0.09)
        for i in range(26):
            a, y = i * 2.4, -0.55 + 1.35 * ((i * 0.618) % 1)
            k = math.sqrt(max(0.05, 1 - ((y - 0.12) / 0.95) ** 2))
            s.ball((0.58 * k * math.sin(a), y, 1.08 + 0.52 * k * math.cos(a)), 0.2, wool if i % 3 else shade, line=0.045)
        # Iron barding with a gold rim and spikes along the back.
        s.lathe([(0.78, -0.3), (0.76, 0), (0.7, 0.3)], iron, (0, 0.16, 1.08), (90, 0, 0), squash=0.94, line=0.07)
        for y in (-0.16, 0.48):
            s.lathe([(0.8, -0.05), (0.8, 0.05)], gold, (0, y, 1.08), (90, 0, 0), squash=0.94, line=0.04)
        for y in (-0.05, 0.18, 0.4):
            s.lathe([(0.1, 0), (0.004, 0.32)], gold, (0, y, 1.78), (0, 0, 0), seg=8, line=0.05)
            for x in (-1, 1):
                s.lathe([(0.08, 0), (0.004, 0.24)], gold, (x * 0.56, y, 1.56), aim((x, 0, 0.9)), seg=8, line=0.045)
    with s.part("head", (0, -0.6, 1.2)):
        s.ball((0, -0.72, 1.24), (0.36, 0.34, 0.36), wool)
        s.ball((0, -1.02, 1.14), (0.27, 0.42, 0.31), face, (18, 0, 0), line=0.08)
        s.box((0, -1.1, 1.38), (0.4, 0.56, 0.1), iron, (28, 0, 0), bevel=0.04, line=0.06)
        s.lathe([(0.13, 0), (0.1, 0.14), (0.004, 0.4)], gold, (0, -1.24, 1.38), aim((0, -1, 0.45)), seg=8, line=0.055)
        for x in (-1, 1):
            s.ball((x * 0.24, -1.08, 1.26), (0.06, 0.09, 0.07), eye, line=0.04)
            s.ball((x * 0.12, -1.4, 1.04), (0.04, 0.03, 0.04), hoof, line=0)
            pts = [(0.2, -0.82, 1.52), (0.46, -0.6, 1.64), (0.66, -0.46, 1.34), (0.66, -0.7, 0.98), (0.62, -1.04, 0.98), (0.66, -1.16, 1.2)]
            s.tube([(x * a, b, c) for a, b, c in pts], [0.2, 0.21, 0.19, 0.16, 0.11, 0.02], horn, line=0.075)
            for a, b, c in ((0.4, -0.65, 1.62), (0.64, -0.5, 1.46), (0.68, -0.56, 1.14)):
                s.ball((x * a, b, c), (0.21, 0.07, 0.21), dark, (30, 0, 0), line=0)


# ---- things that stand around ------------------------------------------------
def _cap(s, at, size, seed=0):
    """Snow lying on top of something."""
    s.ball(at, size, s.mat("#f4f9ff", 0.9), shape=lambda v: (v.x * (1 + 0.1 * math.sin(math.atan2(v.y, v.x) * 5 + seed)), v.y, v.z if v.z > -0.3 else -0.3), line=0.06)


def _snow_pine(s, rng):
    greens = ["#1d5450", "#24655c", "#2b7566", "#348571"]
    snow = s.mat("#f4f9ff", 0.9)
    s.lathe([(0.28, 0), (0.2, 0.12), (0.17, 0.7)], s.mat("#5a3d2c", 0.9))
    for i, (z, r, h) in enumerate([(0.55, 1.12, 0.95), (1.08, 0.93, 0.88), (1.58, 0.72, 0.8), (2.04, 0.48, 0.74)]):
        n = 9 - i

        def tier(a, k, n=n, i=i):
            bump = math.cos(a * n + i)
            return (1 + 0.09 * bump, -0.1 * bump) if k < 2 else (1 + 0.04 * bump, 0)

        s.lathe([(r * 0.82, 0.05), (r, 0), (r * 0.86, 0.14), (r * 0.5, h * 0.55), (0.05, h)], s.mat(greens[i], 0.9), (0, 0, z), wave=tier, seg=72)
        s.lathe([(r * 0.8, 0.2), (r * 0.78, 0.27), (r * 0.52, h * 0.6), (0.04, h + 0.05)], snow, (0, 0, z), wave=lambda a, k, n=n, i=i: (1 + 0.13 * math.cos(a * n + i) * (k < 2), -0.13 * math.cos(a * n + i + 0.6) * (k < 2)), seg=72, line=0.03)


def _snow_rock(s, rng):
    s.rock((-0.12, 0.1, 0.58), (0.98, 0.76, 0.68), s.mat("#6f7f9c", 0.9), seed=2, rough=0.4, bevel=0.04)
    s.rock((0.88, -0.25, 0.3), (0.46, 0.4, 0.36), s.mat("#61708c", 0.9), seed=5, rough=0.4, bevel=0.03)
    _cap(s, (-0.16, 0.05, 1.1), (0.74, 0.58, 0.2))
    _cap(s, (0.88, -0.24, 0.6), (0.36, 0.32, 0.12), 2)
    _cap(s, (-0.8, -0.5, 0.05), (0.5, 0.3, 0.16), 4)


def _stakes(s, rng):
    """Sharpened logs lashed together."""
    wood, cut = s.mat("#7a5236", 0.9), s.mat("#c99b66", 0.85)
    rope = s.mat("#d8c39a", 0.9)
    s.limb((-1.15, 0.12, 0.5), (1.15, 0.12, 0.56), 0.11, 0.11, wood)
    for i, x in enumerate((-0.9, -0.3, 0.3, 0.9)):
        d = Vector((0.12 * (-1) ** i, -0.62, 1))
        s.lathe([(0.16, 0), (0.15, 1.35)], wood, (x, 0.42, 0), aim(d), seg=12, line=0.07)
        tip = Vector((x, 0.42, 0)) + d.normalized() * 1.35
        s.lathe([(0.15, 0), (0.004, 0.42)], cut, tip, aim(d), seg=12, line=0.06)
        s.lathe([(0.21, -0.07), (0.21, 0.07)], rope, Vector((x, 0.42, 0)) + d.normalized() * 0.62, aim(d), line=0.045)
        _cap(s, (x, 0.35, 0.04), (0.38, 0.3, 0.14), i)


def _torch(s, rng):
    iron, fire, hot = s.mat("#3b4558", 0.5, 0.4), s.mat("#ff8a2a", 0.3, 0, 1.6), s.mat("#ffe58a", 0.2, 0, 2.4)
    s.lathe([(0.5, 0), (0.42, 0.12), (0.12, 0.2), (0.1, 1.2), (0.42, 1.46), (0.5, 1.66)], iron, line=0.08)
    for x, h, w, m in ((0, 0.95, 0.3, fire), (-0.24, 0.6, 0.18, fire), (0.25, 0.66, 0.18, fire), (0, 0.52, 0.17, hot)):
        s.lathe([(w * 0.7, 0), (w, 0.14), (w * 0.6, h * 0.55), (0.004, h)], m, (x, -0.12 if m is hot else 0, 1.58), line=0.06 if m is fire else 0)
    _cap(s, (0, -0.1, 0.03), (0.78, 0.5, 0.18))


def _drift(s, rng):
    for i, (x, y, r) in enumerate([(-0.45, 0.1, 0.72), (0.5, 0, 0.62), (0.05, -0.3, 0.56)]):
        _cap(s, (x, y, 0.12), (r, r * 0.6, r * 0.5), i)


def _banner(s, rng):
    pole, cloth, gold = s.mat("#6b4a33", 0.9), s.mat("#b3263c", 0.8), s.mat("#e9b44c", 0.3, 0.6)
    s.limb((0, 0.1, 0), (0, 0.1, 2.65), 0.08, 0.07, pole)
    s.limb((-0.62, 0, 2.4), (0.62, 0, 2.4), 0.06, 0.06, pole)
    s.ball((0, 0.1, 2.78), 0.13, gold, line=0.05)
    s.plate([(-0.52, 2.36), (-0.52, 0.95), (0, 1.25), (0.52, 0.95), (0.52, 2.36)], 0.07, cloth, (0, -0.06, 0), line=0.07)
    s.plate([(-0.24, 2.0), (-0.24, 1.75), (0, 1.5), (0.24, 1.75), (0.24, 2.0)], 0.05, gold, (0, -0.12, 0), line=0.03)
    _cap(s, (0, 0, 0.04), (0.55, 0.4, 0.2))


def _gate(broken):
    def build(s, rng):
        stone, pale, dark = s.mat("#75829c", 0.92), s.mat("#8f9bb4", 0.92), s.mat("#4a5570", 0.94)
        wood, plank = s.mat("#7d5233", 0.88), s.mat("#93643f", 0.88)
        iron, gold = s.mat("#2f384a", 0.45, 0.5), s.mat("#e9b44c", 0.3, 0.6)
        lit = s.mat("#ffb347", 0.3, 0, 1.6)
        # The wall over the arch.
        s.box((0, 0.2, 1.52), (1.5, 0.5, 0.62), stone, bevel=0.03, line=0.07)
        for i in range(4):
            if broken and i in (1, 2):
                continue
            s.box((-0.56 + i * 0.375, 0.1, 1.94), (0.24, 0.5, 0.24), pale, bevel=0.03, line=0.055)
            _cap(s, (-0.56 + i * 0.375, 0.08, 2.06), (0.14, 0.22, 0.07), i)
        for x in (-1, 1):
            s.lathe([(0.47, 0), (0.42, 0.12), (0.4, 1.9), (0.48, 2.0), (0.48, 2.16)], stone, (x * 0.98, 0, 0), seg=28, line=0.085)
            for i in range(9):
                z, a = 0.32 + (i * 0.41) % 1.5, math.radians(-60 + (i * 47) % 120)
                s.box((x * 0.98 + 0.4 * math.sin(a), -0.4 * math.cos(a), z), (0.24, 0.05, 0.13), pale if i % 2 else dark, (0, 0, math.degrees(a)), bevel=0.02, line=0)
            top = 4 if broken and x > 0 else 7
            for i in range(top):
                a = math.radians(-100 + 200 * i / 6)
                s.box((x * 0.98 + 0.42 * math.sin(a), -0.42 * math.cos(a), 2.26), (0.2, 0.14, 0.22), pale, (0, 0, math.degrees(a)), bevel=0.025, line=0.05)
            _cap(s, (x * 0.98, 0, 2.18), (0.42, 0.4, 0.14), x)
            s.plate([(-0.09, 0.2), (-0.09, -0.06), (0.09, -0.06), (0.09, 0.2), (0, 0.32)], 0.05, lit, (x * 0.98, -0.41, 1.4), line=0.05)
            if not (broken and x > 0):
                s.limb((x * 0.98, 0.1, 2.1), (x * 0.98, 0.1, 2.95), 0.035, 0.03, wood, line=0.04)
                s.plate([(0, 2.92), (0, 2.58), (0.46, 2.75)], 0.04, s.mat("#b3263c", 0.8), (x * 0.98, 0.06, 0), line=0.05)
            _cap(s, (x * 1.0, -0.4, 0.02), (0.62, 0.3, 0.16), x + 3)
        s.box((0, 0.28, 0.62), (1.3, 0.1, 1.3), s.mat("#10182a", 0.9), bevel=0.01, line=0)
        for x in (-1, 1):
            if broken:
                # The leaves hang torn from their hinges.
                s.plate([(x * 0.02 - 0.26, 0.0), (x * 0.02 + 0.26, 0.04), (0.24, 0.5), (0.06, 0.38), (-0.04, 0.72), (-0.24, 0.56)], 0.1, plank, (x * 0.42, -0.1, 0.02), (0, x * 12, 0), line=0.07)
                continue
            for i in range(3):
                h = 1.2 - 0.12 * (2 - i) if x < 0 else 1.2 - 0.12 * i
                px = x * 0.32 + (i - 1) * 0.205
                s.box((px, -0.05, h / 2), (0.2, 0.12, h), plank if i % 2 else wood, bevel=0.02, line=0.05)
            for z in (0.3, 0.84):
                s.box((x * 0.32, -0.13, z), (0.6, 0.06, 0.11), iron, bevel=0.015, line=0.04)
                for i in (-1, 0, 1):
                    s.ball((x * 0.32 + i * 0.2, -0.17, z), 0.035, gold, line=0)
            s.lathe([(0.075, -0.02), (0.1, 0), (0.075, 0.02)], gold, (x * 0.12, -0.17, 0.57), (90, 0, 0), line=0.03)
        if broken:
            for x, y, z, r in ((-0.35, -0.5, 0.12, 0.2), (0.2, -0.62, 0.1, 0.17), (0.55, -0.45, 0.14, 0.22), (-0.05, -0.42, 0.1, 0.14)):
                s.rock((x, y, z), (r, r * 0.85, r * 0.8), stone, seed=int(r * 100), rough=0.4, bevel=0.02, line=0.06)

    return build


COLD = {"key": 2.6, "rim": 1.7, "sky": 0.72}
PROPS = {
    "prop_snow_pine": picture(_snow_pine, **COLD),
    "prop_snow_rock": picture(_snow_rock, 128, **COLD),
    "prop_snow_stakes": picture(_stakes, 128, scale=0.95, **COLD),
    "prop_snow_torch": picture(_torch, 128, **COLD),
    "prop_snow_drift": picture(_drift, 128, **COLD),
    "prop_snow_banner": picture(_banner, 128, scale=0.9, **COLD),
    "world_gate": picture(_gate(False), 512, scale=0.92, **COLD),
    "world_gate_broken": picture(_gate(True), 512, scale=0.92, **COLD),
}


# ---- ground ------------------------------------------------------------------
def _spot(rng):
    return rng.uniform(-TILE / 2, TILE / 2), rng.uniform(-TILE / 2, TILE / 2)


def _snow_floor(s, rng):
    z = _soil(s, s.mat("#8fa6c6", 0.95), 0.07)
    for i in range(60):
        x, y = _spot(rng)
        r = rng.uniform(0.12, 0.6)
        tone = s.mat(rng.choice(["#9ab0ce", "#96adcb", "#a3b8d4"]), 0.95)
        for px, py in _wrap(x, y, 0.8):
            s.ball((px, py, z(px, py) - 0.04), (r, r * 0.6, 0.1), tone, (0, 0, i * 37), line=0)
    for i in range(34):
        x, y = _spot(rng)
        r = rng.choice([0.04, 0.05, 0.08])
        for px, py in _wrap(x, y, 0.3):
            s.rock((px, py, z(px, py)), (r, r * 0.8, r * 0.5), s.mat(rng.choice(["#6c7f9e", "#7488a8"]), 0.95), seed=i, detail=1, bevel=0, line=0)


def _snow_path(s, rng):
    _soil(s, s.mat("#66758f", 0.95), 0.03)
    for i in range(70):
        x, y = _spot(rng)
        _slab(s, x, y, rng.uniform(0.5, 0.9), rng.uniform(0.4, 0.75), rng.uniform(0, 90), rng.choice(["#6f7e98", "#7a89a3", "#69778f", "#8190aa"]), rng, rng.uniform(-0.05, 0.04))
    for i in range(26):
        x, y = _spot(rng)
        r = rng.uniform(0.15, 0.4)
        for px, py in _wrap(x, y, 0.6):
            s.ball((px, py, 0.13), (r, r * 0.6, 0.05), s.mat("#a9bdd8", 0.95), (0, 0, i * 31), line=0)


GROUND = {"ground_snow": tile(_snow_floor), "ground_snow_path": tile(_snow_path)}
