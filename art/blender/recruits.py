"""Later units: assassins, summoners and controllers, and the helpers they call in."""

import math

from mathutils import Vector

from kit import aim
from squad import _crystal, _eyes


def _dagger(s, hand, d, mat, grip, length=0.62, width=0.1):
    d = Vector(d).normalized()
    s.limb(hand - d * 0.13, hand + d * 0.12, 0.04, 0.04, grip, line=0.035)
    s.lathe([(0.05, 0), (0.12, 0.03), (0.12, 0.07), (0.05, 0.1)], grip, hand + d * 0.1, aim(d), squash=0.6, line=0.035)
    s.lathe([(width * 0.8, 0), (width, length * 0.3), (width * 0.75, length * 0.7), (0.004, length)], mat, hand + d * 0.17, aim(d), seg=4, squash=0.45, smooth=False, line=0.045)


def _cheeks(s, c, r, color="#ff9ecb"):
    for x in (-1, 1):
        s.on(c, r, x * 42, -20, (0.075, 0.045, 0.03), s.mat(color, 0.6), line=0)


def frost_fox(s, star=1):
    fur, tip = s.mat("#eef6ff", 0.75), s.mat("#5fb6f5", 0.7)
    suit, belt = s.mat("#1f4a86", 0.75), s.mat("#14305c", 0.7)
    scarf, ice = s.mat("#ff5470", 0.65), s.mat("#8fe6ff", 0.08, 0.05, 0.5)
    ink, gold = s.mat("#0f1a30", 0.3), s.mat("#f5b820", 0.28, 0.6)
    trim = gold if star > 1 else s.mat("#9fc4ee", 0.4, 0.3)

    with s.part("tail", (0, 0.3, 0.7)):
        s.tube([(0, 0.26, 0.72), (-0.42, 0.52, 0.72), (-0.78, 0.5, 1.12), (-0.8, 0.4, 1.62), (-0.62, 0.32, 1.95)], [0.12, 0.25, 0.32, 0.27, 0.02], fur, seg=20)
        s.tube([(-0.8, 0.4, 1.5), (-0.76, 0.37, 1.78), (-0.58, 0.31, 2.06)], [0.27, 0.2, 0.012], tip, line=0.05)
        if star > 2:
            s.tube([(0.02, 0.3, 0.72), (-0.2, 0.6, 1.0), (-0.44, 0.6, 1.5), (-0.36, 0.5, 2.0)], [0.1, 0.2, 0.22, 0.012], fur)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.52)):
            s.limb((x, 0, 0.54), (x, 0, 0.24), 0.15, 0.13, suit)
            s.ball((x, -0.1, 0.12), (0.17, 0.26, 0.14), fur)
            s.lathe([(0.15, 0), (0.18, 0.03), (0.15, 0.09)], trim, (x, 0, 0.26), line=0.035)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.32, 0.5), (0.38, 0.62), (0.33, 0.86), (0.37, 1.12), (0.3, 1.3), (0.16, 1.4)], suit, squash=0.84)
        s.lathe([(0.37, 0), (0.4, 0.03), (0.4, 0.11), (0.37, 0.14)], belt, (0, 0, 0.6), squash=0.86, line=0.04)
        s.on((0, 0, 0.67), (0.4, 0.34, 1), 0, 0, (0.09, 0.08, 0.05), trim, line=0.035)
        s.limb((-0.26, -0.24, 1.2), (0.2, -0.32, 0.76), 0.045, 0.045, belt, line=0.03)
    with s.part("cloak", (-0.1, 0.1, 1.42)):
        for z, dx in ((1.36, 0.0), (1.2, -0.08)):
            s.tube([(-0.1, 0.28, 1.42), (-0.52, 0.46, z), (-0.98 + dx, 0.5, z + 0.1), (-1.3 + dx, 0.5, z - 0.12)], [0.09, 0.13, 0.12, 0.015], scarf)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.02, 1.86), (0.56, 0.5, 0.47)
        s.lathe([(0.28, 0), (0.38, 0.05), (0.39, 0.15), (0.28, 0.22)], scarf, (0, 0, 1.3), squash=0.94)
        s.ball(c, r, fur, shape=lambda v: (v.x * (1 + 0.12 * max(0, -v.z)), v.y, v.z))
        for x in (-1, 1):
            s.lathe([(0.21, 0), (0.17, 0.22), (0.012, 0.62)], fur, (x * 0.34, 0.05, 2.14), (0, x * 16, 0), squash=0.55)
            s.lathe([(0.13, 0), (0.1, 0.15), (0.01, 0.4)], tip, (x * 0.34, -0.05, 2.17), (0, x * 16, 0), squash=0.4, line=0)
            for i in range(2):
                s.leaf((x * 0.47, -0.05, 1.74 - 0.12 * i), 0.34, 0.12, fur, (-10, x * (112 + 16 * i), 0), line=0.045)
        s.ball((0, -0.46, 1.75), (0.2, 0.16, 0.13), fur, line=0.035)
        s.ball((0, -0.61, 1.8), (0.06, 0.045, 0.045), ink, line=0)
        _eyes(s, c, r, 25, 2, s.mat("#2f8cf0", 0.2), 1.0, brow=tip)
        s.lathe([(0.545, 0), (0.575, 0.03), (0.57, 0.12), (0.535, 0.15)], belt, (0, 0.0, 2.05), squash=0.92, line=0.04)
        s.plate([(0, 0.12), (-0.12, 0), (0, -0.12), (0.12, 0)], 0.07, trim, (0, -0.55, 2.13), (-12, 0, 0), bevel=0.01, line=0.035)
        if star > 2:
            for i in range(3):
                _crystal(s, (0.16 * (i - 1), -0.46, 2.18), (0.45 * (i - 1), 0, 1), 0.38 if i == 1 else 0.27, 0.07, ice, line=0.04)
    with s.part("armB", (-0.32, 0, 1.22)):
        s.tube([(-0.32, 0, 1.22), (-0.6, -0.16, 1.02), (-0.66, -0.4, 0.94)], [0.13, 0.12, 0.11], suit)
        hand = Vector((-0.68, -0.48, 0.94))
        _dagger(s, hand, (-0.75, -0.3, 0.42), ice, trim)
        s.ball(hand, 0.13, fur)
    with s.part("armF", (0.32, 0, 1.22)):
        s.tube([(0.32, 0, 1.22), (0.62, -0.18, 1.06), (0.76, -0.42, 1.2)], [0.13, 0.12, 0.11], suit)
        hand = Vector((0.8, -0.48, 1.24))
        _dagger(s, hand, (0.62, -0.35, 0.72), ice, trim, 0.72, 0.115)
        s.ball(hand, 0.13, fur)


def shadow_stalker(s, star=1):
    hood, deep = s.mat("#3b2a73", 0.75), s.mat("#241645", 0.8)
    dark, eye = s.mat("#0b0818", 0.95), s.mat("#ff5cf0", 0.2, 0, 2.1)
    blade, gold = s.mat("#c78bff", 0.1, 0.1, 0.55), s.mat("#f5b820", 0.28, 0.6)
    skin, wrap = s.mat("#8f7bd1", 0.65), s.mat("#6f5bb0", 0.75)
    trim = gold if star > 1 else s.mat("#a78bfa", 0.4, 0.3)

    with s.part("cloak", (0, 0.2, 1.4)):

        def cape(u, v):
            a = (u - 0.5) * 2
            tip = 0.26 * abs(math.sin(u * math.pi * 3.5)) * v * v
            return a * (0.34 + 0.52 * v) - 0.34 * v * v, 0.24 + 0.34 * v - 0.14 * a * a, 1.46 - 1.24 * v + tip

        s.cloth(cape, deep, nu=30)
    for name, x in (("legB", -0.22), ("legF", 0.22)):
        with s.part(name, (x, 0, 0.55)):
            s.limb((x, 0, 0.58), (x, -0.02, 0.24), 0.16, 0.12, deep)
            s.ball((x, -0.1, 0.11), (0.15, 0.27, 0.13), dark)
            for z in (0.24, 0.36):
                s.lathe([(0.13, 0), (0.16, 0.03), (0.13, 0.07)], wrap, (x, -0.01, z), line=0.03)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.32, 0.5), (0.38, 0.62), (0.32, 0.86), (0.41, 1.14), (0.32, 1.32), (0.16, 1.4)], hood, squash=0.82)
        s.lathe([(0.37, 0), (0.41, 0.03), (0.41, 0.1), (0.37, 0.13)], trim, (0, 0, 0.6), squash=0.86, line=0.04)
        for x in (-1, 1):
            s.limb((x * 0.3, -0.24, 1.24), (-x * 0.24, -0.3, 0.76), 0.045, 0.045, deep, line=0.03)
        s.on((0, 0, 1.0), (0.37, 0.32, 1), 0, 0, (0.09, 0.1, 0.05), eye, line=0.035)
        for i in range(3):
            s.leaf((-0.18 + 0.18 * i, -0.3, 0.6), 0.36, 0.1, deep, (164, 0, 0), line=0.04)
    with s.part("head", (0, 0, 1.4)):
        s.ball((0, 0.07, 1.9), (0.62, 0.58, 0.55), hood, shape=lambda v: (v.x, max(v.y, -0.55), v.z + 0.3 * max(0, v.z) ** 3))
        for x in (-1, 1):
            s.lathe([(0.22, 0), (0.16, 0.24), (0.012, 0.56)], hood, (x * 0.36, 0.06, 2.24), (0, x * 24, 0), squash=0.55)
            s.lathe([(0.13, 0), (0.09, 0.15), (0.01, 0.34)], wrap, (x * 0.36, -0.04, 2.27), (0, x * 24, 0), squash=0.4, line=0)
            if star > 1:
                s.lathe([(0.085, 0), (0.1, 0.02), (0.085, 0.07)], gold, (x * 0.48, 0.04, 2.46), (0, x * 24, 0), squash=0.7, line=0.035)
        s.ball((0, -0.16, 1.84), (0.48, 0.38, 0.41), dark, line=0)
        ring = [(0.53 * math.cos(a), -0.3 - 0.06 * math.sin(a), 1.86 + 0.46 * math.sin(a)) for a in [math.tau * i / 16 for i in range(17)]]
        s.tube(ring, [0.07] * 17, deep, steps=2, line=0.04)
        for x in (-1, 1):
            s.on((0, -0.16, 1.84), (0.48, 0.4, 0.41), x * 24, 6, (0.15, 0.085, 0.05), eye, roll=x * -20, line=0)
        s.lathe([(0.36, 0), (0.46, 0.06), (0.42, 0.2), (0.3, 0.26)], wrap, (0, -0.02, 1.32), squash=0.92)
        if star > 2:
            s.plate([(0.16, 0.2), (0.0, 0.28), (-0.14, 0.18), (-0.18, 0.0), (-0.08, -0.16), (0.08, -0.18), (-0.04, -0.06), (-0.07, 0.05), (-0.02, 0.15)][::1], 0.08, gold, (0.02, -0.5, 2.38), (-20, 0, 0), bevel=0.012, line=0.04)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.36, 0, 1.24)):
            up = 0.34 if x > 0 else 0.0
            hand = Vector((x * 0.82, -0.5, 1.0 + up))
            s.tube([(x * 0.36, 0, 1.24), (x * 0.68, -0.18, 1.06), hand], [0.14, 0.12, 0.11], skin)
            s.ball((x * 0.42, 0.04, 1.2), (0.17, 0.18, 0.14), hood, line=0.045)
            s.lathe([(0.11, 0), (0.14, 0.03), (0.13, 0.18), (0.11, 0.2)], deep, (x * 0.74, -0.3, 1.03 + up * 0.5), aim((x * 0.2, -0.6, up)), line=0.035)
            # A curved blade in each hand.
            pts = [hand + Vector((x * a, -b, c)) for a, b, c in ((0.0, 0.06, 0.1), (0.2, 0.1, 0.36), (0.18, 0.1, 0.68), (-0.02, 0.06, 0.94))]
            s.tube(pts, [0.06, 0.115, 0.09, 0.008], blade, seg=4, smooth=False, line=0.045)
            s.limb(hand + Vector((0, 0, -0.16)), hand + Vector((0, 0, 0.13)), 0.05, 0.05, trim, line=0.035)
            s.ball(hand, 0.125, dark)


def mush_shaman(s, star=1):
    cap, spot = s.mat("#e8553d", 0.45), s.mat("#fff3d6", 0.6)
    stem, robe = s.mat("#f6e2bd", 0.75), s.mat("#4f8f3f", 0.8)
    robe2, wood = s.mat("#356b2c", 0.85), s.mat("#7a4a26", 0.8)
    gill, glow = s.mat("#e9c792", 0.8), s.mat("#c8ff6a", 0.15, 0, 1.2)
    gold = s.mat("#f5b820", 0.28, 0.6)
    trim = gold if star > 1 else s.mat("#c9e29a", 0.6)

    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.32)):
            s.limb((x, 0, 0.36), (x, 0, 0.16), 0.14, 0.13, stem)
            s.ball((x, -0.08, 0.11), (0.19, 0.27, 0.13), wood)
    with s.part("body", (0, 0, 0.34)):
        s.lathe([(0.52, 0.26), (0.55, 0.32), (0.48, 0.66), (0.38, 0.98), (0.32, 1.22), (0.18, 1.32)], robe, squash=0.88)
        for i in range(12):
            a = math.tau * i / 12
            s.leaf((0.47 * math.cos(a), 0.41 * math.sin(a), 0.52), 0.32, 0.14, robe2 if i % 2 else robe, (162, 0, math.degrees(a) + 90), line=0.045)
        s.lathe([(0.41, 0), (0.45, 0.03), (0.44, 0.1), (0.4, 0.12)], trim, (0, 0, 0.8), squash=0.9, line=0.04)
        for i in range(7):
            a = math.radians(-150 + 20 * i)
            s.ball((0.39 * math.cos(a), 0.36 * math.sin(a) - 0.02, 1.1 - 0.1 * math.sin(math.pi * i / 6)), 0.07, spot if i % 2 else glow, line=0.03)
    with s.part("head", (0, 0, 1.28)):
        c, r = (0, -0.03, 1.62), (0.47, 0.44, 0.42)
        s.ball(c, r, stem)
        s.lathe([(0.3, 0.0), (0.78, 0.05), (0.8, 0.09)], gill, (0, 0.02, 1.82), line=0)
        dome = [(0.72, -0.02), (0.88, 0.02), (0.9, 0.12), (0.78, 0.38), (0.5, 0.6), (0.2, 0.7), (0.02, 0.72)]
        s.lathe(dome, cap, (0, 0.02, 1.84), wave=lambda a, i: (1, -0.05 * math.sin(a) if i < 3 else 0))
        for az, el, w in [(-28, 26, 0.17), (18, 44, 0.14), (48, 18, 0.13), (-68, 30, 0.13), (-2, 14, 0.1), (100, 34, 0.14)]:
            s.on((0, 0.02, 1.86), (0.86, 0.86, 0.68), az, el, (w, w * 0.9, 0.05), spot, line=0.03)
        _eyes(s, c, r, 23, -4, s.mat("#4c8f2c", 0.2), 0.98)
        s.on(c, r, 2, -30, (0.08, 0.03, 0.03), s.mat("#a63d2f", 0.5), line=0)
        _cheeks(s, c, r, "#ff9a7a")
        for i, x in enumerate((-0.16, 0, 0.16)):
            s.leaf((x, -0.36, 1.36), 0.3 if i == 1 else 0.22, 0.09, spot, (160, x * 60, 0), line=0.035)
        if star > 2:
            for i in range(5):
                a = math.radians(-90 + (i - 2) * 40)
                s.limb((0.42 * math.cos(a), 0.42 * math.sin(a), 2.36), (0.46 * math.cos(a), 0.46 * math.sin(a), 2.6), 0.045, 0.04, spot, line=0.035)
                s.ball((0.46 * math.cos(a), 0.46 * math.sin(a), 2.64), (0.12, 0.12, 0.085), glow if i % 2 else gold, line=0.04)
    with s.part("armB", (-0.32, 0, 1.14)):
        s.lathe([(0.12, 0), (0.16, 0.24), (0.22, 0.42)], robe, (-0.3, 0, 1.04), aim((-0.6, -0.5, -0.02)))
        s.ball((-0.66, -0.34, 1.1), 0.12, stem)
        for i in range(3):
            a = math.tau * i / 3
            s.ball((-0.72 + 0.11 * math.cos(a), -0.42, 1.34 + 0.11 * math.sin(a)), 0.07, glow, line=0.03)
    with s.part("armF", (0.32, 0, 1.14)):
        s.lathe([(0.12, 0), (0.16, 0.22), (0.22, 0.4)], robe, (0.3, 0, 1.02), aim((0.62, -0.46, 0.02)))
        x, y = 0.76, -0.44
        s.tube([(x, y, 0.06), (x + 0.03, y, 0.8), (x - 0.03, y, 1.4), (x + 0.04, y, 1.9)], [0.06, 0.055, 0.055, 0.06], wood)
        s.tube([(x + 0.04, y, 1.84), (x + 0.3, y, 1.98), (x + 0.32, y, 2.28), (x + 0.06, y, 2.4), (x - 0.08, y, 2.22)], [0.065, 0.065, 0.06, 0.05, 0.02], wood)
        s.ball((x + 0.1, y, 2.17), 0.12, glow, line=0.04)
        for z, turn in ((1.0, 60), (1.5, -60)):
            s.leaf((x, y - 0.03, z), 0.26, 0.09, robe, (10, turn, 0), line=0.04)
        if star > 1:
            for z in (0.5, 1.75):
                s.lathe([(0.07, 0), (0.1, 0.03), (0.07, 0.1)], gold, (x, y, z), line=0.04)
        s.ball((x, y, 1.12), 0.13, stem)


def rune_tinker(s, star=1):
    steel, dark = s.mat("#9db0c9", 0.32, 0.5), s.mat("#4a5b78", 0.45, 0.4)
    apron, skin = s.mat("#7a4f34", 0.75), s.mat("#f0c09a", 0.6)
    beard, shirt = s.mat("#dff1ff", 0.8), s.mat("#2f6fae", 0.7)
    ice, gold = s.mat("#7ee0ff", 0.1, 0.05, 0.7), s.mat("#f5b820", 0.28, 0.6)
    trim = gold if star > 1 else steel

    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.44)):
            s.limb((x, 0, 0.46), (x, 0, 0.26), 0.18, 0.17, dark)
            s.ball((x, -0.12, 0.14), (0.23, 0.33, 0.17), steel)
            s.lathe([(0.19, 0), (0.22, 0.04), (0.19, 0.1)], trim, (x, 0, 0.28), line=0.035)
    with s.part("body", (0, 0, 0.46)):
        s.lathe([(0.46, 0.38), (0.54, 0.5), (0.53, 0.8), (0.47, 1.08), (0.24, 1.2)], shirt, squash=0.86)
        s.plate([(-0.3, 0.34), (0.3, 0.34), (0.36, -0.36), (0.2, -0.44), (-0.2, -0.44), (-0.36, -0.36)][::-1], 0.08, apron, (0, -0.46, 0.76), (-4, 0, 0), line=0.05)
        s.lathe([(0.52, 0), (0.56, 0.03), (0.56, 0.12), (0.52, 0.15)], dark, (0, 0, 0.62), squash=0.88, line=0.04)
        s.on((0, 0, 0.7), (0.57, 0.52, 1), 0, 0, (0.12, 0.1, 0.05), trim, line=0.035)
        s.box((0, 0.46, 0.98), (0.56, 0.34, 0.6), steel, bevel=0.07)
        s.lathe([(0.15, 0), (0.17, 0.04), (0.13, 0.5), (0.16, 0.56)], dark, (-0.2, 0.52, 1.2), line=0.05)
        s.ball((-0.2, 0.52, 1.82), 0.12, ice, line=0.04)
    with s.part("head", (0, 0, 1.16)):
        c, r = (0, -0.04, 1.62), (0.48, 0.46, 0.43)
        s.ball(c, r, skin)
        for i in range(7):
            x = (i - 3) * 0.13
            s.lathe([(0.02, -0.5 + abs(x) * 0.7), (0.13, -0.22), (0.13, 0), (0.05, 0.08)], beard, (x, -0.38 + abs(x) * 0.34, 1.5), seg=12, line=0.045)
        for x in (-1, 1):
            s.tube([(0, -0.52, 1.54), (x * 0.17, -0.53, 1.54), (x * 0.33, -0.46, 1.63)], [0.08, 0.08, 0.012], beard, line=0.035)
        s.ball((0, -0.54, 1.63), (0.1, 0.09, 0.085), s.mat("#f2a985", 0.6), line=0.03)
        s.ball((0, 0.02, 1.86), (0.56, 0.54, 0.4), steel, shape=lambda v: (v.x, v.y, max(v.z, -0.1)))
        s.lathe([(0.56, 0), (0.6, 0.03), (0.6, 0.11), (0.56, 0.14)], trim, (0, 0.02, 1.8), squash=0.97, line=0.045)
        white, ink = s.mat("#ffffff", 0.3), s.mat("#101828", 0.25)
        # One eye, one glowing lens.
        s.on(c, r, -23, 1, (0.1, 0.13, 0.05), white, line=0.03)
        s.on(c, r, -21, 0, (0.05, 0.08, 0.05), ink, out=0.035, line=0)
        s.on(c, r, 24, 2, (0.17, 0.17, 0.1), trim, line=0.045)
        s.on(c, r, 24, 2, (0.12, 0.12, 0.07), ice, out=0.075, line=0)
        s.lathe([(0.1, 0), (0.08, 0.2), (0.11, 0.24), (0.02, 0.3)], ice, (0, 0.02, 2.24), seg=6, smooth=False, line=0.045)
        for x in (-1, 1):
            s.lathe([(0.12, 0), (0.1, 0.12)], trim, (x * 0.54, 0.02, 1.9), (0, x * 80, 0), line=0.04)
            if star > 2:
                s.tube([(x * 0.62, 0.02, 1.94), (x * 0.86, 0.02, 2.08), (x * 0.86, 0, 2.46)], [0.1, 0.085, 0.01], gold)
    with s.part("armB", (-0.44, 0, 1.06)):
        s.tube([(-0.44, 0, 1.06), (-0.72, -0.14, 0.86), (-0.74, -0.4, 0.72)], [0.17, 0.15, 0.13], shirt)
        s.ball((-0.75, -0.48, 0.68), 0.16, dark)
        # A rune stone ready to be thrown down.
        s.box((-0.78, -0.62, 0.84), (0.28, 0.12, 0.34), dark, (6, -12, 0), bevel=0.04, line=0.045)
        s.limb((-0.84, -0.7, 0.76), (-0.76, -0.7, 0.96), 0.02, 0.02, ice, line=0)
        s.limb((-0.76, -0.7, 0.96), (-0.72, -0.7, 0.82), 0.02, 0.02, ice, line=0)
    with s.part("armF", (0.44, 0, 1.06)):
        s.tube([(0.44, 0, 1.06), (0.74, -0.16, 0.94), (0.86, -0.4, 1.08)], [0.17, 0.15, 0.13], shirt)
        hand, d = Vector((0.88, -0.46, 1.1)), Vector((0.12, -0.12, 1)).normalized()
        s.limb(hand - d * 0.44, hand + d * 0.72, 0.05, 0.05, apron, line=0.04)
        top = hand + d * 0.82
        s.box(top, (0.62, 0.34, 0.34), steel, (0, 8, 0), bevel=0.06)
        for x in (-1, 1):
            s.box(top + Vector((x * 0.3, 0, -x * 0.04)), (0.1, 0.4, 0.4), trim, (0, 8, 0), bevel=0.03, line=0.045)
        s.on(top, (0.3, 0.17, 0.17), 0, 0, (0.09, 0.09, 0.05), ice, line=0.035)
        s.ball(hand, 0.16, dark)
        if star > 2:
            _crystal(s, top + Vector((0, 0, 0.15)), (0, 0, 1), 0.32, 0.09, ice, line=0.045)


def frost_oracle(s, star=1):
    gown, deep = s.mat("#7cc4f8", 0.6), s.mat("#2f6fc4", 0.7)
    skin, hair = s.mat("#e4f1ff", 0.6), s.mat("#f4fbff", 0.45)
    hair2, ice = s.mat("#a9d8ff", 0.5), s.mat("#b7f1ff", 0.06, 0.05, 0.5)
    gem, gold = s.mat("#4fd3ff", 0.1, 0, 1.0), s.mat("#f5b820", 0.28, 0.6)
    silver = s.mat("#d7e4f5", 0.3, 0.5)
    trim = gold if star > 1 else silver

    with s.part("cloak", (0, 0.2, 1.7)):
        for x in (-1, 1):
            s.tube([(x * 0.3, 0.25, 2.2), (x * 0.66, 0.3, 1.6), (x * 0.62, 0.3, 0.95), (x * 0.86, 0.2, 0.42)], [0.26, 0.28, 0.2, 0.015], hair, seg=18)
            s.tube([(x * 0.12, 0.34, 2.1), (x * 0.3, 0.46, 1.3), (x * 0.34, 0.42, 0.6)], [0.28, 0.28, 0.015], hair2, seg=18)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.3)):
            s.ball((x, -0.18, 0.1), (0.13, 0.22, 0.1), deep)
    with s.part("body", (0, 0, 0.3)):

        def hem(a, i):
            return 1 + 0.06 * math.sin(a * 10) * (i < 3), 0

        s.lathe([(0.72, 0.12), (0.73, 0.18), (0.56, 0.56), (0.3, 0.92), (0.33, 1.16), (0.27, 1.3), (0.14, 1.4)], gown, squash=0.86, wave=hem, seg=80)
        s.lathe([(0.72, 0), (0.755, 0.03), (0.74, 0.12), (0.7, 0.15)], hair, (0, 0, 0.12), squash=0.86, wave=lambda a, i: (1 + 0.06 * math.sin(a * 10), 0), seg=80, line=0.045)
        s.plate([(-0.1, 0.0), (0.1, 0.0), (0.24, -0.66), (0, -0.78), (-0.24, -0.66)], 0.05, deep, (0, -0.33, 0.94), (-22, 0, 0), line=0.045)
        s.lathe([(0.3, 0), (0.34, 0.03), (0.34, 0.09), (0.3, 0.12)], trim, (0, 0, 0.88), squash=0.88, line=0.04)
        s.lathe([(0.2, 0), (0.42, 0.06), (0.36, 0.16), (0.2, 0.22)], hair, (0, 0, 1.2), squash=0.92, wave=lambda a, i: (1 + 0.05 * math.sin(a * 9), 0), seg=60, line=0.05)
        s.ball((0, -0.4, 1.26), (0.09, 0.06, 0.1), gem, line=0.035)
    with s.part("head", (0, 0, 1.38)):
        c, r = (0, -0.03, 1.86), (0.52, 0.49, 0.48)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.14 * max(0, -v.z)), v.y, v.z))
        s.ball((0, 0.09, 1.95), (0.6, 0.56, 0.54), hair, shape=lambda v: (v.x, max(v.y, -0.44 + 0.6 * max(0, 0.42 - v.z)), v.z))
        for x0, x1, z1 in [(-0.06, -0.52, 1.92), (-0.03, -0.27, 2.12), (0.03, 0.27, 2.12), (0.06, 0.52, 1.92)]:
            s.tube([(x0, -0.36, 2.4), ((x0 + x1) / 2, -0.55, 2.3), (x1, -0.52 + abs(x1) * 0.34, z1)], [0.12, 0.13, 0.015], hair, line=0.04)
        _eyes(s, c, r, 24, -5, s.mat("#2f8cf0", 0.2), 1.1, brow=hair2)
        s.on(c, r, 2, -28, (0.07, 0.024, 0.03), s.mat("#5b7fc4", 0.5), line=0)
        _cheeks(s, c, r, "#b9c8ff")
        s.lathe([(0.545, 0), (0.575, 0.025), (0.57, 0.08), (0.54, 0.1)], trim, (0, 0.04, 2.18), squash=0.95, line=0.04)
        count = 5 if star > 2 else 3
        for i in range(count):
            k = i - (count - 1) / 2
            a = math.radians(-90 + k * 27)
            tall = (0.62 if star > 2 else 0.48) - 0.12 * abs(k)
            _crystal(s, (0.54 * math.cos(a), 0.05 + 0.5 * math.sin(a), 2.24), (0.45 * math.cos(a), -0.1, 1), tall, 0.095, ice, line=0.045)
        s.ball((0, -0.53, 2.22), 0.07, gem, line=0.035)
    with s.part("armB", (-0.3, 0, 1.24)):
        s.lathe([(0.1, 0), (0.14, 0.26), (0.26, 0.56)], gown, (-0.28, 0, 1.24), aim((-0.55, -0.5, -0.12)))
        s.lathe([(0.26, 0), (0.28, 0.03), (0.26, 0.08)], trim, Vector((-0.28, 0, 1.24)) + Vector((-0.55, -0.5, -0.12)).normalized() * 0.52, aim((-0.55, -0.5, -0.12)), line=0.035)
        s.ball((-0.72, -0.42, 1.14), 0.11, skin)
        for i in range(3):
            a = math.radians(90 + 120 * i)
            _crystal(s, (-0.78, -0.52, 1.42), (math.cos(a), 0, math.sin(a)), 0.22, 0.055, ice, line=0.035)
        s.ball((-0.78, -0.53, 1.42), 0.07, gem, line=0.03)
    with s.part("armF", (0.3, 0, 1.24)):
        s.lathe([(0.1, 0), (0.14, 0.24), (0.24, 0.48)], gown, (0.28, 0, 1.12), aim((0.66, -0.42, 0.0)))
        x, y = 0.8, -0.46
        s.limb((x, y, 0.06), (x, y, 1.98), 0.045, 0.045, silver)
        s.lathe([(0.06, 0), (0.1, 0.04), (0.06, 0.12)], trim, (x, y, 1.88), line=0.04)
        for a, size in ((90, 0.56), (30, 0.36), (150, 0.36), (-25, 0.24), (205, 0.24)):
            d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
            _crystal(s, Vector((x, y, 2.12)) + d * 0.05, d, size, 0.1, ice, line=0.045)
        s.ball((x, y - 0.08, 2.13), 0.11, gem, line=0.035)
        if star > 1:
            loop = [(x + 0.3 * math.cos(a), y, 2.13 + 0.3 * math.sin(a)) for a in [math.tau * i / 20 for i in range(21)]]
            s.tube(loop, [0.032] * 21, gold, steps=2, line=0.035)
        s.ball((x, y, 1.16), 0.12, skin)


def ice_bear(s, star=1):
    fur, shade = s.mat("#f3f8ff", 0.85), s.mat("#c5d8f0", 0.85)
    armour, deep = s.mat("#3f7fc9", 0.35, 0.4), s.mat("#23508c", 0.5, 0.3)
    ice, ink = s.mat("#8fe6ff", 0.08, 0.05, 0.45), s.mat("#101828", 0.3)
    gold, leather = s.mat("#f5b820", 0.28, 0.6), s.mat("#6b4326", 0.75)
    trim = gold if star > 1 else s.mat("#b9cbe4", 0.3, 0.5)

    for name, x in (("legB", -0.36), ("legF", 0.36)):
        with s.part(name, (x, 0, 0.6)):
            s.limb((x, 0, 0.6), (x, 0, 0.3), 0.29, 0.27, fur)
            s.ball((x, -0.12, 0.17), (0.31, 0.4, 0.19), fur)
            for i in range(3):
                s.ball((x + (i - 1) * 0.15, -0.48, 0.1), (0.055, 0.08, 0.055), ink, line=0.02)
            s.lathe([(0.29, 0), (0.33, 0.04), (0.29, 0.13)], armour, (x, 0, 0.36), line=0.045)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, 0, 1.12), (0.78, 0.62, 0.7), fur)
        s.lathe([(0.72, 0.86), (0.8, 1.0), (0.78, 1.36), (0.6, 1.62), (0.3, 1.72)], armour, squash=0.82)
        s.lathe([(0.73, 0), (0.77, 0.03), (0.77, 0.14), (0.73, 0.17)], leather, (0, 0, 0.76), squash=0.83, line=0.045)
        s.on((0, 0, 0.85), (0.78, 0.65, 1), 0, 0, (0.15, 0.12, 0.06), trim, line=0.045)
        s.plate([(0, 0.24), (-0.19, 0.02), (0, -0.28), (0.19, 0.02)], 0.1, trim, (0, -0.64, 1.3), (-8, 0, 0), bevel=0.02, line=0.045)
        s.plate([(0, 0.16), (-0.12, 0.02), (0, -0.19), (0.12, 0.02)], 0.1, ice, (0, -0.71, 1.3), (-8, 0, 0), bevel=0.01, dome=0.07, line=0.03)
        for i in range(9):
            a = math.radians(-170 + 20 * i)
            s.leaf((0.5 * math.cos(a), 0.42 * math.sin(a), 1.68), 0.3, 0.15, fur if i % 2 else shade, (140, 0, math.degrees(a) + 90), line=0.045)
    with s.part("head", (0, -0.05, 1.7)):
        c, r = (0, -0.12, 2.08), (0.54, 0.5, 0.46)
        s.ball(c, r, fur)
        for x in (-1, 1):
            s.ball((x * 0.42, 0.02, 2.46), (0.17, 0.1, 0.17), fur)
            s.ball((x * 0.42, -0.07, 2.46), (0.1, 0.05, 0.1), shade, line=0)
            s.on(c, r, x * 24, 10, (0.06, 0.08, 0.04), ink, line=0)
            s.on(c, r, x * 24 - 3, 14, (0.022, 0.026, 0.03), s.mat("#ffffff", 0.2, 0, 0.9), out=0.03, line=0)
            s.on(c, r, x * 25, 25, (0.14, 0.035, 0.05), shade, out=0.02, roll=x * -22, line=0.02)
        s.ball((0, -0.56, 1.96), (0.27, 0.24, 0.2), fur, line=0.045)
        s.ball((0, -0.78, 2.04), (0.1, 0.07, 0.07), ink, line=0)
        s.limb((0, -0.8, 1.98), (0, -0.78, 1.89), 0.014, 0.014, ink, line=0)
        s.lathe([(0.5, 0), (0.56, 0.03), (0.55, 0.12), (0.5, 0.15)], armour, (0, -0.06, 2.3), squash=0.94, line=0.045)
        s.on((0, -0.06, 2.37), (0.56, 0.53, 1), 0, 0, (0.1, 0.1, 0.06), trim, line=0.04)
        if star > 2:
            for x in (-1, 1):
                s.tube([(x * 0.5, -0.04, 2.36), (x * 0.78, -0.06, 2.42), (x * 0.86, -0.1, 2.74)], [0.12, 0.1, 0.01], gold)
            _crystal(s, (0, -0.4, 2.44), (0, 0, 1), 0.42, 0.11, ice, line=0.045)
    with s.part("armB", (-0.7, 0, 1.46)):
        s.tube([(-0.7, 0, 1.46), (-0.98, -0.12, 1.12), (-1.0, -0.38, 0.86)], [0.27, 0.25, 0.23], fur)
        s.ball((-1.0, -0.46, 0.76), (0.25, 0.25, 0.22), fur)
        s.ball((-0.78, 0, 1.56), (0.36, 0.36, 0.27), armour)
        s.lathe([(0.34, 0), (0.38, 0.03), (0.35, 0.09)], trim, (-0.78, 0, 1.44), line=0.045)
        for i in range(3):
            _crystal(s, (-0.72 - 0.14 * i, -0.02, 1.76 - 0.07 * i), (-0.35 - 0.4 * i, 0, 1), 0.42 - 0.06 * i, 0.1, ice, line=0.045)
    with s.part("armF.shoulder", (0.7, 0, 1.46)):
        s.ball((0.78, 0, 1.56), (0.36, 0.36, 0.27), armour)
        s.lathe([(0.34, 0), (0.38, 0.03), (0.35, 0.09)], trim, (0.78, 0, 1.44), line=0.045)
        if star > 1:
            _crystal(s, (0.82, -0.02, 1.76), (0.4, 0, 1), 0.38, 0.1, ice, line=0.045)
    with s.part("armF", (0.7, 0, 1.46)):
        s.tube([(0.74, 0, 1.44), (0.98, -0.2, 1.2), (1.06, -0.46, 1.26)], [0.25, 0.23, 0.21], fur)
        x, y = 1.08, -0.56
        s.limb((x, y, 0.5), (x, y, 2.2), 0.06, 0.06, leather)
        s.lathe([(0.08, 0), (0.11, 0.03), (0.08, 0.1)], trim, (x, y, 0.5), line=0.04)
        # A block of blue ice for a hammer.
        s.box((x, y, 2.24), (0.74, 0.46, 0.5), ice, (0, 0, 0), bevel=0.07)
        for k in (-1, 1):
            s.box((x + k * 0.22, y, 2.24), (0.09, 0.52, 0.56), trim, bevel=0.03, line=0.045)
        s.ball((x, y, 1.26), 0.22, fur)


# ---- helpers called into the fight ----------------------------------------


def sprout(s, star=1):
    bark, leaf = s.mat("#8a5a30", 0.85), s.mat("#6fd04c", 0.6)
    leaf2, ink = s.mat("#3f9a3a", 0.7), s.mat("#101828", 0.3)
    cap, spot = s.mat("#e8553d", 0.45), s.mat("#fff3d6", 0.6)
    for name, x in (("legB", -0.22), ("legF", 0.22)):
        with s.part(name, (x, 0, 0.42)):
            s.tube([(x, 0, 0.5), (x, 0, 0.24), (x * 1.2, -0.12, 0.08)], [0.15, 0.13, 0.14], bark)
    with s.part("body", (0, 0, 0.45)):
        s.lathe([(0.34, 0.4), (0.5, 0.6), (0.52, 1.0), (0.4, 1.36), (0.2, 1.5)], bark, squash=0.9, wave=lambda a, i: (1 + 0.04 * math.sin(a * 7), 0), seg=48)
        c, r = (0, 0, 0.98), (0.52, 0.47, 0.5)
        for x in (-1, 1):
            s.on(c, r, x * 24, 10, (0.12, 0.15, 0.05), s.mat("#ffffff", 0.3), line=0.03)
            s.on(c, r, x * 22, 8, (0.065, 0.09, 0.05), ink, out=0.035, line=0)
        s.on(c, r, 0, -16, (0.14, 0.06, 0.05), ink, line=0)
    with s.part("head", (0, 0, 1.45)):
        s.limb((0, 0, 1.42), (0, 0, 1.72), 0.07, 0.06, leaf2, line=0.05)
        s.leaf((0, 0, 1.66), 0.72, 0.24, leaf, (12, 62, 0))
        s.leaf((0, 0, 1.66), 0.72, 0.24, leaf2, (12, -62, 0))
        s.leaf((0, 0, 1.7), 0.5, 0.17, leaf, (20, 0, 0))
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.46, 0, 1.1)):
            s.tube([(x * 0.44, 0, 1.1), (x * 0.78, -0.14, 1.0), (x * 0.96, -0.34, 1.24)], [0.12, 0.1, 0.12], bark)
            for t in (-1, 0, 1):
                s.tube([(x * 0.96, -0.36, 1.26), (x * 0.98 + t * 0.12, -0.44, 1.46)], [0.07, 0.012], bark, line=0.04)
            s.ball((x * 0.62, -0.04, 1.18), (0.12, 0.12, 0.08), cap, line=0.035)
            s.ball((x * 0.62, -0.11, 1.22), 0.03, spot, line=0)


def frost_turret(s, star=1):
    steel, dark = s.mat("#9db0c9", 0.32, 0.5), s.mat("#4a5b78", 0.45, 0.4)
    ice, gold = s.mat("#7ee0ff", 0.1, 0.05, 0.8), s.mat("#e2b04a", 0.3, 0.6)
    with s.part("body", (0, 0, 0.2)):
        for a in (-150, -30, 90):
            d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
            s.limb(Vector((0, 0, 0.72)) + d * 0.2, d * 0.72 + Vector((0, 0, 0.12)), 0.12, 0.1, dark)
            s.ball(d * 0.76 + Vector((0, 0, 0.1)), (0.18, 0.18, 0.1), steel)
        s.lathe([(0.34, 0), (0.46, 0.08), (0.42, 0.3), (0.3, 0.38)], steel, (0, 0, 0.58))
        s.lathe([(0.44, 0), (0.49, 0.03), (0.47, 0.1), (0.43, 0.12)], gold, (0, 0, 0.7), line=0.045)
    with s.part("head", (0, 0, 1.0)):
        s.ball((0, 0, 1.34), (0.56, 0.52, 0.48), steel)
        s.lathe([(0.55, 0), (0.6, 0.03), (0.59, 0.1), (0.55, 0.13)], gold, (0, 0, 1.26), squash=0.94, line=0.045)
        s.on((0, 0, 1.4), (0.57, 0.53, 0.5), -28, 8, (0.17, 0.17, 0.08), dark, line=0.045)
        s.on((0, 0, 1.4), (0.57, 0.53, 0.5), -28, 8, (0.12, 0.12, 0.07), ice, out=0.055, line=0)
        for i, k in enumerate((-1, 0, 1)):
            _crystal(s, (k * 0.2, 0.06, 1.76), (k * 0.4, 0, 1), 0.52 if i == 1 else 0.38, 0.12, ice, line=0.05)
    with s.part("armF", (0.3, -0.2, 1.3)):
        d = Vector((0.75, -0.66, 0.03)).normalized()
        base = Vector((0.22, -0.28, 1.28))
        s.lathe([(0.2, 0), (0.24, 0.05), (0.22, 0.5), (0.27, 0.56), (0.27, 0.7), (0.2, 0.72)], dark, base, aim(d))
        s.lathe([(0.19, 0), (0.16, 0.02)], ice, base + d * 0.72, aim(d), line=0)
        s.lathe([(0.23, 0), (0.26, 0.02), (0.23, 0.08)], ice, base + d * 0.24, aim(d), line=0.035)
