"""The units of the fire origin, with the little flame one of them hammers out."""

import math

from mathutils import Vector

from kit import aim
from legends import GOLD, _arc, _legs
from recruits import _cheeks
from squad import _crystal, _eyes


def _flame(s, at, height, width, outer, inner=None, lean=0.0, line=0.045):
    """A tongue of fire, with a brighter one inside."""
    x, y, z = at
    s.lathe([(width * 0.55, 0), (width, height * 0.2), (width * 0.72, height * 0.5), (width * 0.28, height * 0.8), (0.004, height)], outer, at, (0, lean, 0), squash=0.7, line=line)
    if inner:
        s.lathe([(width * 0.3, 0), (width * 0.55, height * 0.16), (width * 0.3, height * 0.4), (0.004, height * 0.62)], inner, (x, y - width * 0.45, z), (0, lean, 0), squash=0.7, line=0)


def magma_turtle(s, star=1):
    skin, belly = s.mat("#c98a5a", 0.75), s.mat("#f3d3a0", 0.7)
    rock, dark = s.mat("#5b4650", 0.85), s.mat("#3a2b35", 0.9)
    lava, spark = s.mat("#ff6a1f", 0.25, 0, 1.7), s.mat("#ffd34d", 0.2, 0, 1.9)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#8d6a5a", 0.6, 0.2)

    with s.part("cloak", (0, 0.3, 1.0)):
        # A small volcano instead of a shell.
        s.lathe([(1.0, 0), (1.1, 0.12), (1.0, 0.44), (0.74, 1.0), (0.48, 1.5), (0.42, 1.6), (0.32, 1.52)], rock, (0, 0.36, 0.62), (6, 0, 0), squash=0.78, wave=lambda a, i: (1 + 0.07 * math.sin(a * 6 + i) + 0.04 * math.sin(a * 11), 0), seg=64)
        s.ball((0, 0.2, 2.2), (0.36, 0.28, 0.08), lava, line=0)
        for a in (-58, -30, 30, 58):
            t = math.radians(a)
            top = Vector((0.42 * math.sin(t), -0.1, 2.18))
            s.tube([top, (0.74 * math.sin(t), -0.2, 1.74), (1.0 * math.sin(t), -0.24, 1.24)], [0.1, 0.09, 0.02], lava, line=0)
        for i in range(star):
            _flame(s, (0.24 * (i - (star - 1) / 2), 0.2, 2.16), 0.5 + 0.08 * star - 0.12 * abs(i - (star - 1) / 2), 0.15, lava, spark, (i - (star - 1) / 2) * 14)
    for name, x in (("legB", -0.34), ("legF", 0.34)):
        with s.part(name, (x, 0, 0.46)):
            s.limb((x, 0, 0.52), (x * 1.05, 0, 0.2), 0.24, 0.2, skin)
            s.ball((x * 1.05, -0.08, 0.14), (0.24, 0.3, 0.15), skin)
            for k in (-1, 0, 1):
                s.ball((x * 1.05 + k * 0.12, -0.34, 0.1), 0.055, belly, line=0.025)
    with s.part("body", (0, 0, 0.5)):
        s.ball((0, 0, 0.92), (0.6, 0.48, 0.56), skin)
        s.ball((0, -0.16, 0.9), (0.46, 0.4, 0.48), belly, line=0.04)
        for z in (0.7, 0.92, 1.12):
            s.tube([(-0.3, -0.48 - (0.92 - abs(z - 0.92)) * 0.04, z), (0, -0.57, z - 0.03), (0.3, -0.48, z)], [0.012, 0.014, 0.012], trim, line=0)
        s.lathe([(0.42, 0), (0.47, 0.05), (0.42, 0.12)], trim, (0, -0.02, 1.26), squash=0.86, line=0.045)
        s.ball((0, -0.44, 1.3), 0.1, lava, line=0.035)
    with s.part("head", (0, -0.1, 1.4)):
        c, r = (0, -0.16, 1.72), (0.46, 0.44, 0.4)
        s.ball(c, r, skin)
        s.ball((0, -0.5, 1.6), (0.26, 0.16, 0.16), belly, line=0.04)
        _eyes(s, c, r, 25, 4, s.mat("#e2571e", 0.2), 0.95)
        s.on(c, r, 0, -20, (0.14, 0.025, 0.05), s.mat("#7a3b22", 0.6), out=0.16, line=0)
        for x in (-1, 1):
            s.lathe([(0.1, 0), (0.07, 0.14), (0.006, 0.3)], rock, (x * 0.26, -0.06, 2.0), (0, x * 28, 0), line=0.045)
        for k in (-1, 0, 1):
            s.ball((k * 0.14, -0.4 + abs(k) * 0.05, 2.06), (0.09, 0.07, 0.06), rock, line=0.03)
        if star > 2:
            s.lathe([(0.3, 0), (0.34, 0.03), (0.33, 0.1), (0.29, 0.12)], gold, (0, -0.1, 2.02), squash=0.92, line=0.04)
            _crystal(s, (0, -0.42, 2.1), (0, -0.2, 1), 0.34, 0.08, spark, line=0.04)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.5, 0, 1.18)):
            hand = Vector((x * 0.84, -0.52, 0.96 if x < 0 else 1.14))
            s.tube([(x * 0.48, 0, 1.18), (x * 0.86, -0.14, 0.98), hand], [0.18, 0.18, 0.17], skin)
            # Fists of cooled lava.
            s.box(hand, (0.42, 0.4, 0.4), rock, (0, x * 10, 0), bevel=0.12)
            s.box(hand + Vector((0, -0.17, 0)), (0.3, 0.12, 0.07), lava, (0, x * 10, 0), bevel=0.02, line=0)
            s.lathe([(0.2, 0), (0.23, 0.04), (0.2, 0.11)], trim, hand + Vector((-x * 0.02, 0.17, 0.02)), (70, 0, 0), line=0.035)


def flame_dancer(s, star=1):
    silk, deep = s.mat("#e8412c", 0.6), s.mat("#8c1c2b", 0.7)
    skin, sash = s.mat("#d99a6c", 0.65), s.mat("#ffb23e", 0.55)
    fire, spark = s.mat("#ff7a1f", 0.3, 0, 1.4), s.mat("#ffe066", 0.2, 0, 1.8)
    steel, gold = s.mat("#ffe3b3", 0.2, 0.4, 0.3), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#f1c9a0", 0.4, 0.3)

    with s.part("cloak", (0, 0.2, 1.3)):
        for x in (-1, 1):
            s.tube([(x * 0.2, 0.26, 1.24), (x * 0.66, 0.34, 1.02), (x * 0.92, 0.3, 0.58), (x * 1.14, 0.26, 0.64)], [0.1, 0.12, 0.09, 0.008], sash, line=0.045)
    _legs(s, 0.19, 0.6, sash, deep, trim, 0.16, 0.3)
    with s.part("body", (0, 0, 0.6)):

        def hem(a, i):
            return 1 + 0.12 * math.sin(a * 6) * (i < 3), 0.12 * math.sin(a * 6) * (i < 2)

        s.lathe([(0.52, 0.46), (0.54, 0.52), (0.4, 0.76), (0.26, 0.96)], silk, squash=0.86, wave=hem, seg=72)
        s.lathe([(0.25, 0.92), (0.26, 1.02)], skin, squash=0.88, line=0.04)
        s.lathe([(0.27, 1.0), (0.34, 1.14), (0.27, 1.32), (0.14, 1.4)], silk, squash=0.88)
        s.lathe([(0.28, 0), (0.33, 0.03), (0.33, 0.1), (0.28, 0.13)], trim, (0, 0, 0.86), squash=0.88, line=0.04)
        for i in range(5):
            a = math.radians(-150 + 30 * i)
            s.ball((0.33 * math.cos(a), 0.29 * math.sin(a), 0.84), 0.045, gold if i % 2 else spark, line=0.025)
        s.on((0, 0, 1.18), (0.34, 0.3, 1), 0, 0, (0.08, 0.09, 0.05), spark, line=0.035)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.04, 1.84), (0.48, 0.45, 0.44)
        s.ball(c, r, skin)
        s.ball((0, 0.09, 1.92), (0.55, 0.51, 0.5), silk, shape=lambda v: (v.x, max(v.y, -0.42 + 0.6 * max(0, 0.42 - v.z)), v.z))
        # Hair that burns at the tips.
        for k in range(-2, 3):
            h = 0.72 - 0.12 * abs(k)
            _flame(s, (0.2 * k, 0.12, 2.2 - 0.07 * abs(k)), h, 0.17, silk if k % 2 else fire, spark, k * 17)
        for x0, x1, z1 in [(-0.02, -0.44, 1.86), (0.04, 0.42, 1.9)]:
            s.tube([(x0, -0.36, 2.28), ((x0 + x1) / 2, -0.52, 2.2), (x1, -0.42, z1)], [0.1, 0.12, 0.012], fire, line=0.04)
        _eyes(s, c, r, 24, -5, s.mat("#c8501a", 0.2), 1.02, brow=silk)
        s.on(c, r, 2, -29, (0.07, 0.028, 0.03), s.mat("#8a2b22", 0.5), line=0)
        _cheeks(s, c, r, "#ff9b7a")
        s.lathe([(0.47, 0), (0.51, 0.025), (0.5, 0.08), (0.46, 0.1)], trim, (0, 0.02, 2.12), squash=0.95, line=0.04)
        s.ball((0, -0.47, 2.18), 0.07, spark, line=0.035)
        if star > 2:
            for x in (-1, 1):
                _crystal(s, (x * 0.24, -0.38, 2.2), (x * 0.5, 0, 1), 0.34, 0.07, spark, line=0.04)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.28, 0, 1.26)):
            hand = Vector((x * 0.78, -0.5, 1.02 if x < 0 else 1.28))
            s.tube([(x * 0.28, 0, 1.26), (x * 0.62, -0.18, 1.12), hand], [0.12, 0.1, 0.1], skin)
            s.lathe([(0.11, 0), (0.14, 0.03), (0.11, 0.1)], trim, hand + Vector((-x * 0.1, 0.12, 0.0)), (60, x * 20, 0), line=0.035)
            # A curved blade with fire running along its back.
            out = [hand + Vector((x * 0.03 * k + x * 0.017 * k * k, -0.04, 0.04 + 0.19 * k)) for k in range(6)]
            s.tube(out, [0.05, 0.085, 0.09, 0.08, 0.055, 0.006], steel, seg=8, line=0.045)
            for k in range(1, 3 + star):
                p = out[min(k, 5)]
                _flame(s, (p.x + x * 0.07, p.y + 0.05, p.z - 0.02), 0.3 - 0.02 * k, 0.09, fire, spark, x * 58, line=0.035)
            s.ball(hand, 0.11, deep)
            s.ball(hand + Vector((0, -0.02, -0.16)), 0.065, trim, line=0.035)


def forge_smith(s, star=1):
    apron, shirt = s.mat("#6b3f2c", 0.8), s.mat("#b33a24", 0.7)
    skin, beard = s.mat("#e2a277", 0.65), s.mat("#ff8a2b", 0.4, 0, 0.75)
    iron, dark = s.mat("#77839c", 0.35, 0.6), s.mat("#38404f", 0.55, 0.4)
    lava, spark = s.mat("#ff6a1f", 0.2, 0, 1.8), s.mat("#ffd34d", 0.2, 0, 1.9)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else iron

    with s.part("cloak", (0, 0.3, 1.2)):
        # The forge on his back.
        s.lathe([(0.46, 0), (0.54, 0.1), (0.52, 0.62), (0.36, 0.86), (0.24, 0.94), (0.24, 1.2), (0.29, 1.24), (0.2, 1.26)], dark, (0.06, 0.42, 0.72), (6, 6, 0))
        s.lathe([(0.53, 0), (0.57, 0.04), (0.53, 0.12)], trim, (0.08, 0.42, 1.02), (6, 6, 0), line=0.04)
        _flame(s, (0.2, 0.34, 1.96), 0.5 + 0.1 * star, 0.2, lava, spark, 6)
        for k in range(star):
            s.ball((-0.12 + 0.26 * k, 0.3, 2.5 + 0.1 * (k % 2)), 0.045, spark, line=0.02)
    _legs(s, 0.25, 0.46, dark, apron, trim, 0.2, 0.32)
    with s.part("body", (0, 0, 0.45)):
        s.ball((0, 0, 0.92), (0.58, 0.5, 0.52), shirt)
        s.plate([(-0.34, 0.36), (0.34, 0.36), (0.44, -0.1), (0.36, -0.52), (-0.36, -0.52), (-0.44, -0.1)], 0.07, apron, (0, -0.46, 0.94), (4, 0, 0), bevel=0.03)
        s.lathe([(0.56, 0), (0.61, 0.03), (0.61, 0.11), (0.56, 0.14)], dark, (0, 0, 0.76), squash=0.88, line=0.04)
        s.box((0, -0.56, 0.83), (0.24, 0.08, 0.2), trim, bevel=0.03, line=0.04)
        s.ball((0, -0.61, 0.83), 0.05, lava, line=0)
    with s.part("head", (0, 0, 1.3)):
        c, r = (0, -0.06, 1.66), (0.47, 0.45, 0.42)
        s.ball(c, r, skin)
        # The beard glows like coals.
        for k in range(-3, 4):
            s.tube([(0.11 * k, -0.34 + 0.02 * abs(k), 1.56 + 0.02 * abs(k)), (0.15 * k, -0.62 + 0.05 * abs(k), 1.3), (0.12 * k, -0.6 + 0.04 * abs(k), 0.94 + 0.09 * abs(k))], [0.13, 0.14, 0.012], beard, line=0.04)
        for x in (-1, 1):
            s.tube([(x * 0.03, -0.52, 1.6), (x * 0.2, -0.56, 1.56), (x * 0.38, -0.44, 1.64)], [0.09, 0.08, 0.01], beard, line=0.04)
        s.ball((0, -0.54, 1.68), (0.11, 0.1, 0.09), skin, line=0.035)
        _eyes(s, c, r, 23, 7, s.mat("#7a3a16", 0.2), 0.86, brow=beard)
        s.ball((0, 0.05, 1.8), (0.52, 0.49, 0.36), iron, shape=lambda v: (v.x, v.y, max(v.z, -0.02)))
        s.lathe([(0.51, 0), (0.56, 0.03), (0.55, 0.11), (0.5, 0.13)], trim, (0, 0.03, 1.76), squash=0.95, line=0.04)
        for x in (-1, 1):
            s.lathe([(0.17, 0), (0.17, 0.08), (0.12, 0.1)], dark, (x * 0.2, -0.4, 1.98), (72, 0, 0), line=0.04)
            s.ball((x * 0.2, -0.49, 2.01), (0.12, 0.05, 0.12), lava, line=0)
        if star > 2:
            for x in (-1, 1):
                s.tube([(x * 0.44, 0.02, 1.92), (x * 0.74, 0, 2.02), (x * 0.78, -0.02, 2.34)], [0.1, 0.09, 0.008], gold, line=0.045)
    with s.part("armB", (-0.46, 0, 1.14)):
        hand = Vector((-0.82, -0.44, 0.9))
        s.tube([(-0.44, 0, 1.14), (-0.8, -0.1, 0.98), hand], [0.19, 0.17, 0.15], shirt)
        s.ball(hand, 0.17, dark)
        # Tongs with a glowing bar.
        for k in (-1, 1):
            s.limb(hand + Vector((k * 0.05, 0, 0)), hand + Vector((k * -0.04, -0.3, 0.24)), 0.03, 0.025, iron, line=0.035)
        s.box(hand + Vector((-0.02, -0.38, 0.3)), (0.13, 0.13, 0.42), lava, (18, 12, 0), bevel=0.03, line=0.04)
    with s.part("armF", (0.46, 0, 1.14)):
        x, y = 0.86, -0.46
        s.tube([(0.44, 0, 1.14), (0.84, -0.1, 0.98), (x, y, 1.06)], [0.19, 0.17, 0.15], shirt)
        s.limb((x, y, 0.62), (x, y, 1.78), 0.06, 0.06, apron)
        s.box((x, y, 1.96), (0.72, 0.42, 0.44), iron, (0, 0, 0), bevel=0.08)
        for k in (-1, 1):
            s.box((x + k * 0.33, y, 1.96), (0.1, 0.46, 0.48), trim, bevel=0.03, line=0.04)
        s.box((x, y - 0.2, 1.96), (0.34, 0.06, 0.1), lava, bevel=0.02, line=0)
        s.ball((x, y, 1.06), 0.17, dark)


def phoenix(s, star=1):
    plume, deep = s.mat("#f0512b", 0.6), s.mat("#9c1f2e", 0.7)
    chest, fire = s.mat("#ffd9a0", 0.7), s.mat("#ff8a24", 0.35, 0, 1.0)
    spark, beak = s.mat("#ffe066", 0.2, 0, 1.7), s.mat("#f2b233", 0.35, 0.2)
    robe, gold = s.mat("#c22f3a", 0.65), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#f4cf9a", 0.4, 0.3)

    with s.part("tail", (0, 0.4, 0.9)):
        n = 3 + star
        for i in range(n):
            a = (i - (n - 1) / 2) / ((n - 1) / 2)
            tip = Vector((a * 1.0, 0.6, 0.28 + 0.24 * abs(a)))
            s.tube([(a * 0.12, 0.3, 0.86), (a * 0.5, 0.56, 0.56), tip], [0.1, 0.13, 0.04], plume if i % 2 else deep, line=0.045)
            s.ball(tip, (0.12, 0.06, 0.13), spark, line=0.04)
    with s.part("cloak", (0, 0.3, 1.3)):
        # Wings, raised higher with every star.
        lift = 0.12 * (star - 1)
        for x in (-1, 1):
            for i in range(6):
                t = i / 5
                a = math.radians(74 - 96 * t) + lift
                length = 0.98 - 0.36 * t + 0.08 * star
                base = Vector((x * (0.3 + 0.1 * t), 0.36, 1.5 - 0.3 * t))
                tip = base + Vector((x * math.cos(a) * length, 0.06, math.sin(a) * length))
                mid = (base + tip) / 2 + Vector((x * 0.06, 0, 0.1))
                s.tube([base, mid, tip], [0.12, 0.15, 0.012], (deep, plume, fire)[i % 3], line=0.045)
                if i % 2 == 0:
                    s.ball(tip - (tip - base) * 0.22, (0.06, 0.05, 0.06), spark, line=0.025)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.5)):
            s.limb((x, 0, 0.52), (x, 0, 0.14), 0.08, 0.065, beak)
            for k in (-1, 0, 1):
                s.tube([(x, 0, 0.12), (x + k * 0.1, -0.16, 0.08), (x + k * 0.15, -0.26, 0.03)], [0.06, 0.05, 0.01], beak, line=0.035)
    with s.part("body", (0, 0, 0.5)):
        s.lathe([(0.44, 0.42), (0.5, 0.52), (0.44, 0.84), (0.46, 1.08), (0.34, 1.32), (0.2, 1.42)], robe, squash=0.88)
        s.ball((0, -0.16, 1.06), (0.32, 0.28, 0.32), chest, line=0.04)
        s.lathe([(0.44, 0), (0.49, 0.03), (0.49, 0.11), (0.44, 0.14)], trim, (0, 0, 0.7), squash=0.88, line=0.04)
        s.plate([(-0.12, 0.0), (0.12, 0.0), (0.17, -0.38), (0, -0.52), (-0.17, -0.38)], 0.05, trim, (0, -0.44, 0.74), (-8, 0, 0), line=0.045)
        _flame(s, (0, -0.5, 0.36), 0.26, 0.09, fire, spark, line=0.03)
        for i in range(7):
            a = math.radians(-160 + 23.3 * i)
            s.leaf((0.26 * math.cos(a), 0.22 * math.sin(a), 1.4), 0.4, 0.16, fire if i % 2 else plume, (146, 0, math.degrees(a) + 90), line=0.045)
    with s.part("head", (0, 0, 1.44)):
        c, r = (0, -0.04, 1.82), (0.46, 0.44, 0.43)
        s.ball(c, r, plume)
        s.ball((0, -0.2, 1.74), (0.36, 0.3, 0.32), chest, line=0.04)
        s.lathe([(0.13, 0), (0.1, 0.12), (0.006, 0.3)], beak, (0, -0.44, 1.76), (104, 0, 0), squash=0.85, line=0.045)
        _eyes(s, c, r, 27, 5, s.mat("#d9480f", 0.2), 0.95)
        for k in range(-2, 3):
            h = 0.6 + 0.08 * star - 0.12 * abs(k)
            _flame(s, (0.13 * k, 0.02, 2.16 - 0.05 * abs(k)), h, 0.13, (fire, plume)[abs(k) % 2], spark, k * 15)
        s.lathe([(0.4, 0), (0.44, 0.025), (0.43, 0.08), (0.39, 0.1)], trim, (0, 0, 2.06), squash=0.95, line=0.04)
        s.ball((0, -0.42, 2.11), 0.075, spark, line=0.035)
    with s.part("armB", (-0.32, 0, 1.24)):
        s.lathe([(0.12, 0), (0.16, 0.22), (0.23, 0.44)], robe, (-0.3, 0, 1.24), aim((-0.6, -0.46, 0.04)))
        hand = Vector((-0.74, -0.42, 1.26))
        s.ball(hand, 0.12, plume)
        s.ball(hand + Vector((-0.03, -0.06, 0.26)), 0.15, spark, line=0.04)
        _flame(s, (hand.x - 0.03, hand.y - 0.04, hand.z + 0.24), 0.46, 0.19, fire, spark)
    with s.part("armF", (0.32, 0, 1.24)):
        s.lathe([(0.12, 0), (0.16, 0.22), (0.23, 0.44)], robe, (0.3, 0, 1.18), aim((0.64, -0.44, 0.02)))
        x, y = 0.8, -0.46
        s.limb((x, y, 0.16), (x, y, 1.72), 0.05, 0.05, deep)
        s.tube(_arc((x, y, 2.0), 0.27, -240, 60, 14), [0.02 + 0.05 * math.sin(math.pi * i / 14) for i in range(15)], trim, steps=2, line=0.045)
        _flame(s, (x, y, 1.78), 0.6, 0.17, fire, spark)
        s.ball((x, y, 1.14), 0.125, plume)


def fire_sprite(s, star=1):
    """What the smith hammers out of a glowing bar."""
    body, inner = s.mat("#ff6a1f", 0.4, 0, 0.9), s.mat("#ffc23d", 0.3, 0, 1.3)
    ink, coal = s.mat("#3a1410", 0.4), s.mat("#4b3a42", 0.85)
    with s.part("body", (0, 0, 0.4)):
        s.lathe([(0.24, 0.24), (0.5, 0.42), (0.58, 0.72), (0.46, 1.12), (0.24, 1.5), (0.1, 1.82), (0.004, 2.08)], body, squash=0.88, wave=lambda a, i: (1 + 0.05 * math.sin(a * 5 + i), 0), seg=48)
        s.ball((0, -0.24, 0.74), (0.36, 0.3, 0.36), inner, line=0)
        c, r = (0, -0.02, 0.86), (0.54, 0.48, 0.5)
        for x in (-1, 1):
            s.on(c, r, x * 22, 8, (0.09, 0.14, 0.05), ink, line=0)
            s.on(c, r, x * 22 - 3, 13, (0.035, 0.045, 0.04), s.mat("#ffffff", 0.2, 0, 1), out=0.04, line=0)
        s.on(c, r, 0, -12, (0.12, 0.05, 0.05), ink, line=0)
        for x in (-1, 1):
            _flame(s, (x * 0.3, 0.08, 1.26), 0.5, 0.14, body, inner, x * 34)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.32)):
            s.ball((x, -0.06, 0.14), (0.17, 0.24, 0.14), coal)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.48, 0, 0.9)):
            hand = Vector((x * 0.88, -0.36, 0.9 if x < 0 else 1.1))
            s.tube([(x * 0.46, 0, 0.88), (x * 0.72, -0.14, 0.78), hand], [0.12, 0.1, 0.12], body)
            s.ball(hand, 0.17, coal)
