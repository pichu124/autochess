"""The Commander and the units. Each function builds one character for a star level."""

import math

from mathutils import Vector


def commander(s, star=1):
    white, gold = s.mat("#eef2fb", 0.35, 0.15), s.mat("#f5b820", 0.28, 0.65)
    red, blue = s.mat("#dc2626", 0.7), s.mat("#38a7ff", 0.12, 0, 0.7)
    skin, hair, ink = s.mat("#ffd2ae", 0.6), s.mat("#6b3a1e", 0.55), s.mat("#101828", 0.25)
    leather = s.mat("#8a5a33", 0.6)

    with s.part("cloak", (0, 0.3, 1.38)):

        def cape(u, v):
            wide = 0.42 + 0.42 * v
            a = (u - 0.5) * 2
            fold = 0.06 * math.sin(u * 17) * v
            return a * wide - 0.12 * v, 0.34 + 0.42 * v - 0.16 * a * a + fold, 1.42 - 1.14 * v + 0.05 * math.sin(u * 14) * v

        s.cloth(cape, red, nu=26)
    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.68)):
            s.limb((x, 0, 0.66), (x, 0, 0.36), 0.19, 0.17, white)
            s.lathe([(0.2, 0), (0.22, 0.05), (0.19, 0.3), (0.23, 0.34), (0.23, 0.4)], gold, (x, 0, 0.02))
            s.ball((x, -0.14, 0.11), (0.19, 0.27, 0.13), gold)
    with s.part("armF.shoulder", (0.44, 0, 1.24)):
        s.ball((0.5, 0, 1.25), (0.24, 0.25, 0.2), gold)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.3, 0.55), (0.42, 0.62), (0.36, 0.86), (0.45, 1.12), (0.4, 1.34), (0.2, 1.44)], white, squash=0.78, bevel=0)
        s.lathe([(0.4, 0), (0.42, 0.03), (0.42, 0.11), (0.39, 0.14)], leather, (0, 0, 0.74), squash=0.82, line=0.04)
        s.on((0, 0, 0.81), (0.41, 0.35, 1), 0, 0, (0.1, 0.09, 0.05), gold, line=0.03)
        s.on((0, 0, 1.14), (0.45, 0.36, 0.5), 0, 4, (0.13, 0.15, 0.06), blue, line=0.045)
        for x in (-1, 1):
            s.plate([(-0.17, 0.0), (0.17, 0.0), (0.1, -0.3), (-0.1, -0.3)], 0.06, gold, (x * 0.25, -0.31, 0.74), (0, 0, x * 25))
        s.lathe([(0.27, 0), (0.33, 0.05), (0.27, 0.12)], gold, (0, 0, 1.33), squash=0.9, line=0.04)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, 0, 1.92), (0.56, 0.53, 0.52)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.12 * max(0, -v.z)), v.y, v.z))
        for x in (-1, 1):
            s.on(c, r, x * 88, -4, (0.1, 0.13, 0.08), skin, line=0.045)
            s.on(c, r, x * 26, -3, (0.115, 0.165, 0.05), s.mat("#ffffff", 0.3), line=0.03)
            s.on(c, r, x * 25, -4, (0.083, 0.125, 0.05), s.mat("#1d5fd1", 0.2), out=0.028, line=0)
            s.on(c, r, x * 25, -5, (0.045, 0.075, 0.04), ink, out=0.05, line=0)
            s.on(c, r, x * 25 - 5, 3, (0.028, 0.034, 0.03), s.mat("#ffffff", 0.2, 0, 0.9), out=0.075, line=0)
            s.on(c, r, x * 27, 17, (0.13, 0.03, 0.04), hair, out=0.02, roll=x * -12, line=0)
        s.on(c, r, 0, -27, (0.09, 0.024, 0.03), s.mat("#a63d2f", 0.5), line=0)
        s.ball((0, 0.09, 1.98), (0.61, 0.56, 0.54), hair, shape=lambda v: (v.x, max(v.y, -0.42 + 0.55 * max(0, 0.45 - v.z)), v.z))
        for i, (x, dz) in enumerate([(-0.44, -0.3), (-0.27, -0.12), (-0.08, -0.1), (0.12, -0.12), (0.3, -0.12), (0.46, -0.3)]):
            y = -0.47 * math.sqrt(max(0.05, 1 - (x / 0.62) ** 2))
            s.tube([(x * 0.5, y * 0.55, 2.42), (x * 0.95, y * 1.05, 2.27), (x * 1.12, y * 1.12, 2.14 + dz * 0.6)], [0.13, 0.13, 0.02], hair, line=0.035)
        s.lathe([(0.47, 0), (0.5, 0.03), (0.51, 0.13), (0.47, 0.16)], gold, (0, 0.03, 2.27), squash=0.95)
        for i in range(6):
            a = math.pi * 2 * i / 6 - math.pi / 2
            x, y = 0.48 * math.cos(a), 0.03 + 0.455 * math.sin(a)
            tall = 0.36 if i == 0 else 0.27
            s.lathe([(0.23, 0), (0.012, tall)], gold, (x, y, 2.38), (0, 0, math.degrees(a) + 90), seg=12, squash=0.3, line=0.045)
            s.ball((x, y, 2.39 + tall), 0.05, blue if i == 0 else gold, line=0.035)
        s.on((0, 0.03, 2.35), (0.51, 0.485, 1), 0, 0, (0.075, 0.085, 0.05), blue, line=0.035)
    with s.part("armB", (-0.44, 0, 1.24)):
        s.limb((-0.5, 0, 1.16), (-0.66, -0.12, 0.86), 0.13, 0.12, white)
        s.ball((-0.69, -0.17, 0.77), 0.14, gold)
        s.ball((-0.5, 0, 1.25), (0.24, 0.25, 0.2), gold)
    with s.part("armF", (0.44, 0, 1.24)):
        s.limb((0.5, 0, 1.16), (0.66, -0.34, 0.98), 0.13, 0.12, white)
        sword(s, (0.7, -0.44, 0.98), (0.3, -0.12, 1), gold, blue, leather)
        s.ball((0.7, -0.44, 0.98), 0.15, gold)


def sword(s, hand, direction, gold, gem, grip):
    d = Vector(direction).normalized()
    hand = Vector(hand)
    turn = d.to_track_quat("Z", "X").to_matrix().to_4x4()
    steel = s.mat("#dfeaf7", 0.18, 0.55, 0.12)
    s.limb(hand - d * 0.24, hand + d * 0.18, 0.05, 0.05, grip, line=0.04)
    s.ball(hand - d * 0.28, 0.08, gem, line=0.04)
    blade = [(-0.1, 0), (0.1, 0), (0.11, 0.85), (0, 1.12), (-0.11, 0.85)]
    s.plate(blade, 0.05, steel, hand + d * 0.24, turn, bevel=0.012, dome=0.035)
    s.box(hand + d * 0.22, (0.44, 0.12, 0.09), gold, turn, bevel=0.03)


def iron_vanguard(s, star=1):
    steel = s.mat(["#aab8cd", "#c3d2ea", "#dfe9fb"][star - 1], 0.3, 0.55)
    dark, blue = s.mat("#56657e", 0.4, 0.45), s.mat("#2f6bf0", 0.55)
    gold, glow = s.mat("#f5b820", 0.28, 0.65), s.mat("#5fe3ff", 0.15, 0, 1.6)
    ink, trim = s.mat("#0b1220", 0.6), s.mat("#f5b820", 0.28, 0.65) if star > 1 else s.mat("#7f90aa", 0.35, 0.5)

    for name, x in (("legB", -0.3), ("legF", 0.3)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.6), (x, 0, 0.34), 0.22, 0.2, dark)
            s.lathe([(0.25, 0), (0.27, 0.06), (0.23, 0.3), (0.27, 0.36)], steel, (x, 0, 0.02))
            s.ball((x, -0.16, 0.12), (0.24, 0.32, 0.15), steel)
            s.ball((x, -0.19, 0.45), (0.15, 0.1, 0.13), trim, line=0.045)
    with s.part("armB", (-0.6, 0, 1.32)):
        s.limb((-0.66, 0, 1.2), (-0.86, -0.14, 0.88), 0.17, 0.17, dark)
        grip, tip = Vector((-0.92, -0.25, 0.82)), Vector((-1.2, -0.28, 1.75))
        d = (tip - grip).normalized()
        s.limb(grip - d * 0.25, tip, 0.055, 0.055, s.mat("#7a4a26", 0.7))
        s.ball(tip, 0.23, dark)
        for v in [(1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, -1, 0), (0.7, -0.6, 0.5), (-0.7, -0.6, 0.5), (0.6, -0.6, -0.6), (-0.6, -0.6, -0.6)]:
            v = Vector(v).normalized()
            s.lathe([(0.08, 0), (0.004, 0.2)], steel, tip + v * 0.19, v.to_track_quat("Z", "Y").to_matrix().to_4x4(), seg=12, line=0.035)
        s.ball(grip, 0.18, steel)
        s.ball((-0.66, 0, 1.34), (0.31, 0.33, 0.26), steel)
        s.lathe([(0.3, 0), (0.33, 0.04), (0.3, 0.08)], trim, (-0.66, 0, 1.2), line=0.035)
        if star > 2:
            for i in range(3):
                s.lathe([(0.09, 0), (0.01, 0.3)], gold, (-0.76 - 0.07 * i, -0.12 + i * 0.13, 1.5), (0, -30, 0), seg=10, line=0.045)
    with s.part("body", (0, 0, 0.66)):
        s.lathe([(0.42, 0.5), (0.55, 0.58), (0.5, 0.8), (0.62, 1.12), (0.55, 1.42), (0.28, 1.54)], steel, squash=0.8)
        s.lathe([(0.52, 0), (0.55, 0.03), (0.55, 0.13), (0.52, 0.16)], blue, (0, 0, 0.66), squash=0.84, line=0.045)
        s.on((0, 0, 0.74), (0.55, 0.46, 1), 0, 0, (0.13, 0.11, 0.06), gold, line=0.04)
        s.on((0, 0, 1.16), (0.62, 0.49, 0.5), 0, 4, (0.13, 0.17, 0.06), glow if star > 1 else dark, line=0.045)
        s.plate([(-0.2, 0), (0.2, 0), (0.16, -0.34), (0, -0.44), (-0.16, -0.34)], 0.06, blue, (0, -0.47, 0.68))
    with s.part("head", (0, 0, 1.52)):
        c, r = (0, 0, 1.98), (0.52, 0.52, 0.52)
        s.lathe([(0.4, 0), (0.52, 0.12), (0.53, 0.5), (0.47, 0.76), (0.3, 0.94), (0.05, 1.02)], steel, (0, 0, 1.52))
        s.lathe([(0.535, 0), (0.55, 0.04), (0.55, 0.13), (0.535, 0.17)], ink, (0, 0, 1.87), line=0)
        for x in (-1, 1):
            s.on(c, (0.55, 0.55, 0.5), x * 21, -4, (0.1, 0.055, 0.1), glow, out=0.03, line=0)
        s.lathe([(0.54, 0), (0.57, 0.03), (0.56, 0.11), (0.53, 0.14)], trim, (0, 0, 2.08), line=0.045)
        s.box((0, -0.55, 1.8), (0.12, 0.12, 0.54), trim, bevel=0.03, line=0.045)
        for x in (-1, 1):
            s.on(c, (0.53, 0.53, 0.5), x * 90, 2, (0.13, 0.13, 0.07), trim, line=0.045)
            if star > 2:
                s.tube([(x * 0.5, 0, 2.05), (x * 0.78, 0, 2.25), (x * 0.8, -0.05, 2.62)], [0.12, 0.09, 0.012], gold)
        for i in range(8):
            a = i / 7
            s.ball((0, -0.24 + 0.72 * a, 2.62 + 0.17 * math.sin(a * 2.6) - 0.42 * a * a), (0.12, 0.15, 0.24 - 0.05 * a), blue, line=0.055)
    with s.part("armF.shoulder", (0.55, -0.1, 1.3)):
        s.ball((0.66, 0, 1.34), (0.31, 0.33, 0.26), steel)
        s.lathe([(0.3, 0), (0.33, 0.04), (0.3, 0.08)], trim, (0.66, 0, 1.2), line=0.035)
    with s.part("armF", (0.55, -0.1, 1.3)):
        shape = [(-0.52, 0.55), (-0.5, 0.0), (-0.32, -0.44), (0, -0.74), (0.32, -0.44), (0.5, 0.0), (0.52, 0.55), (0, 0.7)]
        at, rot = Vector((0.62, -0.72, 0.98)), (0, 0, -8)
        s.plate(shape, 0.12, gold if star > 1 else steel, at, rot, bevel=0.03, dome=0.05)
        s.plate([(x * 0.8, z * 0.8) for x, z in shape], 0.1, blue if star > 1 else dark, at + Vector((-0.012, -0.09, 0)), rot, bevel=0.02, dome=0.09, line=0.03)
        s.plate([(0, 0.34), (-0.19, 0), (0, -0.34), (0.19, 0)], 0.08, glow, at + Vector((-0.03, -0.21, 0.02)), rot, bevel=0.015, dome=0.07, line=0.045)
        if star > 2:
            for x in (-1, 1):
                s.tube([(0.62 + x * 0.42, -0.74, 1.5), (0.62 + x * 0.62, -0.74, 1.62), (0.62 + x * 0.62, -0.74, 1.86)], [0.1, 0.08, 0.01], gold)


def bark_guardian(s, star=1):
    bark, deep = s.mat("#9a5a2b", 0.85), s.mat("#6d3b1a", 0.9)
    wood, leafy = s.mat("#c58a4e", 0.7), s.mat("#3fae4c", 0.6)
    leaf2, glow = s.mat("#2c8a44", 0.6), s.mat("#c6ff5c", 0.2, 0, 1.3)
    gold, pink = s.mat("#f5b820", 0.3, 0.6), s.mat("#ff8fc7", 0.6)
    ink = s.mat("#24120a", 0.8)

    def grain(a, i):
        return 1 + 0.045 * math.sin(a * 9) + 0.02 * math.sin(a * 5 + i), 0

    with s.part("armB", (-0.55, 0, 1.3)):
        s.tube([(-0.5, 0, 1.3), (-0.82, -0.08, 1.12), (-0.94, -0.2, 0.82)], [0.17, 0.16, 0.2], bark)
        for i in range(3):
            s.tube([(-0.94, -0.2, 0.8), (-1.02 + i * 0.11, -0.3, 0.62), (-0.98 + i * 0.1, -0.36, 0.5)], [0.1, 0.08, 0.03], deep, line=0.045)
        s.ball((-0.62, 0, 1.38), (0.27, 0.27, 0.2), leafy)
    for name, x in (("legB", -0.27), ("legF", 0.27)):
        with s.part(name, (x, 0, 0.55)):
            s.lathe([(0.3, 0), (0.27, 0.12), (0.21, 0.34), (0.22, 0.6)], bark, (x, 0, 0.01), wave=grain)
            for t in (-1, 0, 1):
                s.tube([(x + t * 0.1, -0.12, 0.14), (x + t * 0.2, -0.36, 0.07)], [0.11, 0.05], deep, line=0.045)
    with s.part("body", (0, 0, 0.5)):
        s.lathe([(0.42, 0.42), (0.56, 0.52), (0.6, 0.85), (0.56, 1.25), (0.5, 1.55)], bark, squash=0.88, wave=grain, seg=54)
        for x, z, h in [(-0.32, 0.95, 0.34), (0.05, 0.78, 0.26), (0.34, 1.0, 0.36), (-0.1, 1.25, 0.2)]:
            s.on((0, 0, z), (0.6, 0.53, 1), x * 100, 0, (0.022, h / 2, 0.03), ink, line=0)
        s.on((0, 0, 1.0), (0.59, 0.52, 1), -8, 0, (0.14, 0.17, 0.05), wood, line=0.04)
        s.on((0, 0, 1.0), (0.59, 0.52, 1), -8, 0, (0.07, 0.09, 0.05), deep, out=0.03, line=0)
        if star > 1:
            s.lathe([(0.58, 0), (0.62, 0.03), (0.62, 0.12), (0.58, 0.15)], gold, (0, 0, 0.62), squash=0.88)
    with s.part("head", (0, 0, 1.5)):
        c, r = (0, 0, 1.92), (0.56, 0.5, 0.5)
        s.lathe([(0.5, 0), (0.57, 0.12), (0.56, 0.5), (0.45, 0.78)], bark, (0, 0, 1.5), squash=0.9, wave=grain, seg=54)
        for x in (-1, 1):
            s.on(c, (0.57, 0.52, 0.8), x * 25, -4, (0.17, 0.19, 0.06), ink, line=0)
            s.on(c, (0.57, 0.52, 0.8), x * 25, -5, (0.125, 0.145, 0.06), glow, out=0.03, line=0)
            s.on(c, (0.57, 0.52, 0.8), x * 24, -5, (0.045, 0.075, 0.05), ink, out=0.07, line=0)
            s.on(c, (0.57, 0.52, 0.8), x * 27, 11, (0.19, 0.05, 0.08), deep, out=0.03, roll=x * -14, line=0.03)
        s.on(c, (0.57, 0.52, 0.8), 0, -19, (0.17, 0.035, 0.05), ink, line=0)
        s.ball((0, 0.03, 2.28), (0.68, 0.6, 0.27), leafy, shape=lambda v: (v.x, v.y, v.z if v.z > 0 else v.z * 0.5))
        for i in range(13):
            a = math.pi * 2 * i / 13
            s.leaf((0.52 * math.cos(a), 0.46 * math.sin(a), 2.3), 0.36, 0.13, leaf2 if i % 2 else leafy, (118, 0, math.degrees(a) + 90))
        s.tube([(0.05, 0, 2.45), (0.02, 0, 2.66), (0.14, 0, 2.78)], [0.06, 0.05, 0.03], deep, line=0.045)
        s.leaf((0.12, 0, 2.74), 0.3, 0.11, leafy, (0, 60, 0))
        for i in range(5):
            a = i * 72
            s.leaf((-0.34, -0.36, 2.44), 0.15, 0.07, pink, (62, a, 0), line=0.03)
        s.ball((-0.34, -0.4, 2.45), 0.05, gold, line=0.02)
        if star > 1:
            for x in (-1, 1):
                s.tube([(x * 0.42, 0.05, 2.3), (x * 0.72, 0.02, 2.5), (x * 0.74, 0, 2.8)], [0.09, 0.07, 0.015], wood)
                if star > 2:
                    s.tube([(x * 0.7, 0.02, 2.5), (x * 0.95, 0, 2.62)], [0.06, 0.012], wood)
                    s.ball((x * 0.74, 0, 2.84), 0.07, glow, line=0.03)
    with s.part("armF.shoulder", (0.52, -0.1, 1.28)):
        s.ball((0.62, 0, 1.38), (0.27, 0.27, 0.2), leafy)
    with s.part("armF", (0.52, -0.1, 1.28)):
        s.tube([(0.52, -0.05, 1.3), (0.72, -0.3, 1.1), (0.7, -0.52, 0.98)], [0.16, 0.15, 0.15], bark)
        at = Vector((0.68, -0.68, 0.96))
        turn = (90, 0, -6)
        for i in range(9):
            a = math.pi * 2 * i / 9
            s.leaf(at + Vector((0.43 * math.cos(a), 0.06, 0.43 * math.sin(a))), 0.25, 0.12, leafy if i % 2 else leaf2, (0, 90 - math.degrees(a), 0))
        s.lathe([(0.5, 0), (0.55, 0.04), (0.55, 0.1), (0.5, 0.14)], gold if star > 1 else deep, at, turn)
        s.lathe([(0.44, 0), (0.43, 0.05), (0.2, 0.1)], wood, at + Vector((0, -0.12, 0)), turn, line=0.03)
        for r0 in (0.33, 0.2):
            s.lathe([(r0, 0), (r0 + 0.02, 0.02), (r0, 0.04)], deep, at + Vector((0, -0.15 - (0.35 - r0) * 0.2, 0)), turn, line=0)
        s.ball(at + Vector((0, -0.24, 0)), (0.13, 0.08, 0.13), glow if star > 2 else gold, line=0.04)


def forest_ranger(s, star=1):
    green = s.mat("#2f9d57", 0.75)
    deep, tunic = s.mat("#1d6b3e", 0.8), s.mat("#3b7a3f", 0.75)
    leather, skin = s.mat("#8a5530", 0.65), s.mat("#ffd9b5", 0.6)
    hair, gold = s.mat("#ffcb45", 0.5), s.mat("#f5b820", 0.28, 0.6)
    ink, white = s.mat("#101828", 0.25), s.mat("#ffffff", 0.3)
    glow = s.mat("#ffe76a", 0.2, 0, 1.4)
    wood = gold if star > 2 else s.mat("#b97a35", 0.45)

    with s.part("cloak", (0, 0.24, 1.36)):

        def cape(u, v):
            a = (u - 0.5) * 2
            tip = 0.09 * abs(math.sin(u * math.pi * 4)) * v
            return a * (0.4 + 0.36 * v) - 0.14 * v, 0.3 + 0.36 * v - 0.14 * a * a + 0.05 * math.sin(u * 15) * v, 1.42 - 1.06 * v + tip

        s.cloth(cape, deep, nu=28)
        if star > 1:
            s.cloth(lambda u, v: tuple(c + d for c, d in zip(cape(u, 0.9 + 0.08 * v), (0, -0.02, 0))), gold, nu=28, nv=2, thick=0.07, line=0)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.68)):
            s.limb((x, 0, 0.68), (x, 0, 0.36), 0.155, 0.14, s.mat("#5a4030", 0.8))
            s.lathe([(0.17, 0), (0.19, 0.05), (0.16, 0.3), (0.21, 0.38)], leather, (x, 0, 0.02))
            s.ball((x, -0.13, 0.1), (0.16, 0.25, 0.12), leather)
    with s.part("body", (0, 0, 0.68)):
        s.lathe([(0.44, 0.48), (0.42, 0.56), (0.31, 0.84), (0.37, 1.12), (0.32, 1.32), (0.16, 1.42)], tunic, squash=0.8, wave=lambda a, i: (1, 0.05 * math.sin(a * 6) if i == 0 else 0))
        s.lathe([(0.33, 0), (0.35, 0.03), (0.35, 0.1), (0.33, 0.13)], leather, (0, 0, 0.76), squash=0.85, line=0.04)
        s.on((0, 0, 0.82), (0.35, 0.3, 1), 0, 0, (0.08, 0.08, 0.05), gold, line=0.03)
        s.tube([(-0.3, -0.12, 1.3), (0, -0.36, 1.06), (0.28, -0.2, 0.84)], [0.05, 0.05, 0.05], leather, line=0.035)
    with s.part("armF", (0.34, -0.05, 1.24)):
        s.limb((0.38, -0.05, 1.2), (0.62, -0.42, 1.14), 0.12, 0.1, tunic)
        s.lathe([(0.12, 0), (0.13, 0.16)], leather, (0.54, -0.3, 1.16), (90, 0, 35), line=0.04)
        hand = Vector((0.68, -0.52, 1.13))
        bow = [(-0.02, 0.0, 0.92), (0.22, -0.1, 0.62), (0.3, -0.14, 0.22), (0.26, -0.12, 0), (0.3, -0.14, -0.22), (0.22, -0.1, -0.62), (-0.02, 0.0, -0.92)]
        base = hand + Vector((-0.24, 0.1, 0))
        s.tube([base + Vector(p) for p in bow], [0.025, 0.055, 0.075, 0.085, 0.075, 0.055, 0.025], wood)
        for z in (-1, 1):
            s.tube([base + Vector((-0.02, 0, 0.9 * z)), base + Vector((-0.1, 0.03, 1.0 * z))], [0.045, 0.02], gold, line=0.035)
            s.leaf(base + Vector((0.24, -0.12, 0.5 * z)), 0.24, 0.09, green, (0, 60 if z > 0 else 120, 0), line=0.035)
            string = s.limb(base + Vector((-0.02, 0, 0.9 * z)), base + Vector((-0.36, 0.14, 0.0)), 0.012, 0.012, white, line=0.014)
            string["prop"] = "string"
        s.ball(hand, 0.13, skin)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.02, 1.88), (0.5, 0.48, 0.47)
        hood = lambda v: (v.x, max(v.y, -0.5 - 0.1 * v.z), v.z + (0.3 * max(0, v.y) if v.z > 0.4 else 0))
        s.ball((0, 0.1, 1.95), (0.65, 0.6, 0.62), green, shape=hood)
        s.tube([(0, 0.25, 2.4), (0, 0.5, 2.6), (0, 0.78, 2.62)], [0.28, 0.17, 0.02], green)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.14 * max(0, -v.z)), v.y, v.z))
        ring = [(0.56 * math.cos(a), -0.24 - 0.08 * math.sin(a), 1.93 + 0.55 * math.sin(a)) for a in [math.pi * 2 * i / 16 for i in range(17)]]
        s.tube(ring, [0.075] * 17, gold if star > 1 else deep, steps=2, line=0.04)
        for x in (-1, 1):
            s.tube([(x * 0.46, -0.1, 1.86), (x * 0.74, -0.02, 1.96), (x * 0.92, 0.04, 2.06)], [0.11, 0.08, 0.012], skin)
            s.on(c, r, x * 25, -4, (0.1, 0.145, 0.05), white, line=0.03)
            s.on(c, r, x * 24, -5, (0.074, 0.112, 0.05), s.mat("#2f9d57", 0.2), out=0.026, line=0)
            s.on(c, r, x * 24, -6, (0.04, 0.068, 0.04), ink, out=0.046, line=0)
            s.on(c, r, x * 24 - 5, 3, (0.025, 0.03, 0.03), s.mat("#ffffff", 0.2, 0, 0.9), out=0.07, line=0)
            s.on(c, r, x * 26, 17, (0.11, 0.026, 0.04), s.mat("#b97a1f", 0.6), out=0.02, roll=x * -14, line=0)
        s.on(c, r, 4, -26, (0.07, 0.022, 0.03), s.mat("#a63d2f", 0.5), line=0)
        for x0, x1, z1 in [(-0.1, -0.44, 1.98), (-0.05, -0.24, 2.05), (0.0, 0.02, 2.06), (0.06, 0.28, 2.02), (0.1, 0.46, 1.92)]:
            s.tube([(x0, -0.36, 2.34), ((x0 + x1) / 2, -0.52, 2.24), (x1, -0.5 + abs(x1) * 0.35, z1)], [0.12, 0.12, 0.015], hair, line=0.035)
        if star > 2:
            for x in (-1, 1):
                s.leaf((x * 0.3, -0.3, 2.45), 0.42, 0.12, gold, (10, x * 35, 0))
            s.ball((0, -0.42, 2.48), 0.09, glow, line=0.035)
    with s.part("armB", (-0.36, 0, 1.24)):
        hand = Vector((0.14, -0.62, 1.16))
        s.tube([(-0.38, 0, 1.22), (-0.62, -0.3, 1.12), hand + Vector((-0.1, 0, 0))], [0.13, 0.12, 0.1], tunic)
        s.ball((-0.38, 0, 1.27), (0.19, 0.2, 0.15), gold if star > 1 else deep, line=0.05)
        tip = hand + Vector((0.95, -0.22, 0.02))
        shaft = s.limb(hand, tip, 0.028, 0.028, leather, line=0.035)
        point = s.lathe([(0.11, 0), (0.005, 0.24)], glow, tip, (90, 0, 77), seg=4, line=0.045, smooth=False)
        shaft["prop"] = point["prop"] = "arrow"
        s.ball(hand, 0.125, skin)
