"""The four hidden bosses, one for each stage."""

import math

from mathutils import Vector

from kit import aim


def mushroom_king(s, star=1):
    cap, pale = s.mat("#d1364f", 0.45), s.mat("#fff1dc", 0.7)
    flesh, shade = s.mat("#f0dcbc", 0.8), s.mat("#c9a57e", 0.85)
    moss, ink = s.mat("#6ea93f", 0.9), s.mat("#2b1620", 0.5)
    eye, gold = s.mat("#ffd84a", 0.2, 0, 1.2), s.mat("#f5b820", 0.28, 0.6)
    spore = s.mat("#b7ff6a", 0.3, 0, 1.2)
    for name, x in (("legB", -0.42), ("legF", 0.42)):
        with s.part(name, (x, 0, 0.5)):
            s.limb((x, 0, 0.55), (x * 1.1, 0, 0.25), 0.26, 0.26, shade)
            s.ball((x * 1.12, -0.12, 0.16), (0.32, 0.4, 0.19), shade)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.3, 0.3), (0.72, 0.4), (0.84, 0.75), (0.74, 1.2), (0.6, 1.8), (0.3, 1.95)], flesh, squash=0.84, line=0.1)
        s.lathe([(0.74, 0), (0.92, -0.1), (0.96, -0.26), (0.8, -0.16)], shade, (0, 0, 1.62), squash=0.86, wave=lambda a, i: (1, 0.05 * math.sin(a * 8) * (i in (1, 2))), seg=48, line=0.07)
        for a, z in ((-50, 0.62), (-18, 0.5), (24, 0.56), (58, 0.7)):
            x, y = 0.82 * math.sin(math.radians(a)), -0.7 * math.cos(math.radians(a))
            s.ball((x, y, z), (0.2, 0.12, 0.14), moss, line=0.05)
    with s.part("jaw", (0, -0.4, 1.0)):
        s.ball((0, -0.72, 0.9), (0.36, 0.1, 0.17), ink, line=0.045)
        for x in (-0.2, 0.0, 0.2):
            s.lathe([(0.06, 0), (0.004, 0.17)], pale, (x, -0.82, 0.99), (180, 0, 0), seg=8, line=0.03)
        for x in (-0.12, 0.12):
            s.lathe([(0.055, 0), (0.004, 0.15)], pale, (x, -0.82, 0.79), seg=8, line=0.03)
    with s.part("head", (0, 0, 1.6)):
        for x in (-1, 1):
            s.ball((x * 0.3, -0.68, 1.3), (0.2, 0.1, 0.18), eye, line=0.05)
            s.ball((x * 0.27, -0.78, 1.29), (0.06, 0.03, 0.12), ink, line=0)
            s.ball((x * 0.31, -0.72, 1.48), (0.28, 0.11, 0.08), shade, (0, x * -22, 0), line=0.05)
        s.lathe([(0.5, 1.96), (1.34, 1.9), (1.5, 2.06), (1.3, 2.5), (0.82, 2.84), (0.004, 3.0)], cap, squash=0.9, line=0.11)
        s.lathe([(0.45, 1.94), (1.3, 1.9), (0.5, 2.04)], pale, squash=0.9, line=0)
        for a, z, r, w in ((-58, 2.26, 1.42, 0.2), (-24, 2.50, 1.22, 0.27), (14, 2.26, 1.42, 0.24), (46, 2.48, 1.22, 0.24), (76, 2.20, 1.42, 0.18), (6, 2.76, 0.88, 0.16)):
            x, y = r * math.sin(math.radians(a)), -0.9 * r * math.cos(math.radians(a))
            s.ball((x * 0.97, y * 0.97, z), (w, 0.1 + 0.1 * abs(math.sin(math.radians(a))), w * 0.85), pale, (0, 0, a), line=0.055)
        s.lathe([(0.42, 0), (0.46, 0.04), (0.45, 0.2), (0.4, 0.22)], gold, (0, 0, 2.9), squash=0.9, line=0.06)
        for i in range(7):
            a = math.tau * i / 7 - math.pi / 2
            s.lathe([(0.11, 0), (0.004, 0.42 if i == 0 else 0.32)], gold, (0.42 * math.cos(a), 0.38 * math.sin(a), 3.08), aim((0.25 * math.cos(a), 0.2 * math.sin(a), 1)), seg=8, line=0.045)
        s.ball((0, -0.44, 3.02), 0.09, spore, line=0.035)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.74, 0, 1.2)):
            hand = Vector((k * 1.2, -0.45, 0.72))
            s.tube([(k * 0.72, 0, 1.2), (k * 1.08, -0.15, 1.02), hand], [0.2, 0.19, 0.19], flesh, line=0.085)
            s.ball(hand + Vector((0, -0.05, -0.08)), (0.3, 0.3, 0.27), flesh, line=0.085)
            s.ball(hand + Vector((k * -0.24, -0.16, 0.02)), (0.12, 0.12, 0.14), flesh, line=0.055)
            for i in range(3):
                s.ball(hand + Vector((k * (0.02 + 0.13 * i), -0.02 + 0.03 * i, 0.22 - 0.09 * i)), (0.13, 0.12, 0.08), cap, line=0.045)
                s.ball(hand + Vector((k * (0.02 + 0.13 * i), -0.1 + 0.03 * i, 0.27 - 0.09 * i)), 0.035, pale, line=0)


def mimic_king(s, star=1):
    wood, dark = s.mat("#8a4d25", 0.7), s.mat("#5a2f17", 0.75)
    gold, coin = s.mat("#f5b820", 0.28, 0.65), s.mat("#ffd95a", 0.25, 0.5)
    maw, tongue = s.mat("#3d0d1e", 0.8), s.mat("#e8486f", 0.4)
    tooth, eye = s.mat("#fff6e0", 0.35), s.mat("#fff3b0", 0.2, 0, 1.0)
    ink, gem = s.mat("#1a0c10", 0.4), s.mat("#46d2ff", 0.1, 0, 0.7)
    for name, x in (("legB", -0.62), ("legF", 0.62)):
        with s.part(name, (x, 0, 0.45)):
            s.limb((x, 0, 0.5), (x * 1.1, -0.05, 0.24), 0.2, 0.18, dark)
            for i in (-1, 0, 1):
                s.lathe([(0.12, 0), (0.1, 0.12), (0.004, 0.34)], gold, (x * 1.1 + i * 0.15, -0.16, 0.14), aim((i * 0.35, -1, -0.15)), seg=8, line=0.05)
    with s.part("body", (0, 0, 0.5)):
        s.box((0, 0, 0.78), (2.1, 1.3, 0.86), wood, bevel=0.08, taper=1.05, line=0.1)
        for z in (0.52, 0.8, 1.06):
            s.box((0, -0.67, z), (2.0, 0.02, 0.025), dark, bevel=0, line=0)
        for x in (-0.94, 0.94):
            s.box((x, -0.02, 0.78), (0.24, 1.38, 0.93), gold, bevel=0.05, line=0.07)
        s.box((0, -0.03, 1.17), (2.2, 1.36, 0.16), gold, bevel=0.05, line=0.07)
        s.ball((0, 0, 1.24), (0.95, 0.56, 0.12), maw, line=0)
        for i in range(24):
            a, r = i * 2.4, 0.2 + 0.72 * math.sqrt(i / 24)
            s.lathe([(0.004, -0.03), (0.15, -0.03), (0.15, 0.03), (0.004, 0.03)], coin, (r * math.cos(a), 0.5 * r * math.sin(a) + 0.1, 1.3 + 0.05 * (i % 3)), (i * 37 % 50 - 25, i * 53 % 50 - 25, 0), seg=16, line=0.03)
        for i in range(8):
            x = -0.88 + 0.25 * i
            s.lathe([(0.115, 0), (0.09, 0.14), (0.004, 0.4 if i % 2 else 0.3)], tooth, (x, -0.62, 1.22), (8, 0, 0), seg=10, line=0.045)
        s.box((0, -0.72, 0.9), (0.4, 0.14, 0.42), gold, bevel=0.05, line=0.06)
        s.ball((0, -0.8, 0.94), (0.09, 0.05, 0.09), ink, line=0)
        s.box((0, -0.8, 0.82), (0.06, 0.05, 0.16), ink, bevel=0, line=0)
    with s.part("jaw", (0, -0.2, 1.3)):
        s.tube([(0.1, 0.1, 1.36), (0.16, -0.5, 1.46), (0.42, -0.98, 1.16), (0.62, -1.08, 0.62), (0.9, -1.1, 0.44)], [0.24, 0.26, 0.24, 0.2, 0.05], tongue, line=0.075)
    with s.part("head", (0, 0.5, 1.4)):
        lid = [(1.0 * math.cos(a), 0.62 * math.sin(a)) for a in [math.pi * i / 10 for i in range(11)]]

        def vault(u, v):
            a = math.pi * u
            y, z = -0.7 * math.cos(a), 0.6 * math.sin(a)
            tilt = math.radians(-34)
            y -= 0.7
            y, z = y * math.cos(tilt) - z * math.sin(tilt), y * math.sin(tilt) + z * math.cos(tilt)
            return (v - 0.5) * 2.16, y + 0.62, z + 1.62

        s.cloth(vault, wood, nu=20, nv=2, thick=0.14, line=0.1)
        for lo, hi in ((0.0, 0.12), (0.88, 1.0), (0.44, 0.56)):
            s.cloth(lambda u, v, lo=lo, hi=hi: tuple(Vector(vault(u, lo + (hi - lo) * v)) * 1.0 + Vector((0, -0.05, 0.07))), gold, nu=20, nv=1, thick=0.1, line=0.05)
        front = [vault(0, 0), vault(0, 1)]
        s.limb(front[0], front[1], 0.1, 0.1, gold, line=0.07)
        for i in range(7):
            x = -0.84 + 0.28 * i
            y, z = front[0][1], front[0][2]
            s.lathe([(0.12, 0), (0.09, 0.14), (0.004, 0.42 if i % 2 == 0 else 0.3)], tooth, (x, y - 0.02, z - 0.04), (168, 0, 0), seg=10, line=0.045)
        for x in (-1, 1):
            c = Vector((x * 0.5, front[0][1] + 0.08, front[0][2] + 0.34))
            s.ball(c, (0.27, 0.2, 0.27), eye, line=0.075)
            s.ball(c + Vector((x * -0.03, -0.19, -0.02)), (0.07, 0.04, 0.16), ink, line=0)
            s.ball(c + Vector((0, -0.08, 0.2)), (0.32, 0.18, 0.1), wood, (0, x * -24, 0), line=0.06)
        top = Vector((0, 0.42, 2.62))
        s.lathe([(0.4, 0), (0.44, 0.05), (0.42, 0.24), (0.38, 0.26)], gold, top, (-14, 0, 0), line=0.065)
        for i in range(7):
            a = math.tau * i / 7 - math.pi / 2
            d = Vector((0.4 * math.cos(a), 0.4 * math.sin(a), 0.2))
            s.lathe([(0.12, 0), (0.004, 0.36)], gold, top + d, aim((d.x * 0.5, d.y * 0.5 + 0.1, 1)), seg=8, line=0.05)
        s.ball(top + Vector((0, -0.42, 0.16)), (0.1, 0.06, 0.12), gem, line=0.04)


def shade_knight(s, star=1):
    plate, deep = s.mat("#38325f", 0.3, 0.55), s.mat("#1c1836", 0.5, 0.3)
    ghost, fire = s.mat("#7a5cff", 0.25, 0, 0.9), s.mat("#c9b8ff", 0.2, 0, 1.6)
    trim, cape = s.mat("#aab4d8", 0.3, 0.6), s.mat("#4b1f6e", 0.75)
    void = s.mat("#0b0818", 0.7)
    with s.part("cloak", (0, 0.25, 1.7)):

        def cloak(u, v):
            a = (u - 0.5) * 2.5
            rag = 0.17 * abs(math.sin(u * 19)) * (v > 0.95)
            return math.sin(a) * (0.62 + 0.62 * v), 0.3 + 0.3 * math.cos(a) + 0.22 * v, 1.86 - 1.6 * v + rag

        s.cloth(cloak, cape, nu=40, nv=12, line=0.085)
    with s.part("tail", (0, 0, 0.8)):
        for x, h, r in ((-0.36, 0.5, 0.2), (0, 0.72, 0.28), (0.36, 0.5, 0.2)):
            s.tube([(x, 0.02, 0.92), (x * 1.3 + 0.05, 0, 0.62), (x * 1.2 - 0.1, 0.06, 0.92 - h - 0.06), (x * 1.5 + 0.1, 0.08, 0.86 - h - 0.1)], [r, r * 0.9, r * 0.5, 0.01], ghost, line=0.06)
    with s.part("body", (0, 0, 0.85)):
        s.lathe([(0.3, 0.74), (0.6, 0.8), (0.46, 1.06), (0.7, 1.46), (0.62, 1.8), (0.26, 1.96)], plate, squash=0.78, line=0.1)
        for i in range(5):
            x = (i - 2) * 0.24
            s.plate([(x - 0.15, 0.98), (x - 0.13, 0.66), (x, 0.48 + 0.05 * abs(i - 2)), (x + 0.13, 0.66), (x + 0.15, 0.98)], 0.08, plate if i % 2 else deep, (0, -0.46 + 0.07 * abs(i - 2), 0), line=0.05)
        s.lathe([(0.48, 0), (0.54, 0.04), (0.54, 0.13), (0.48, 0.17)], trim, (0, 0, 0.98), squash=0.82, line=0.05)
        s.plate([(0, 1.76), (0.2, 1.54), (0.08, 1.28), (0, 1.16), (-0.08, 1.28), (-0.2, 1.54)], 0.09, ghost, (0, -0.56, 0), bevel=0.02, line=0.05)
        s.tube([(-0.5, -0.36, 1.76), (0, -0.62, 1.8), (0.5, -0.36, 1.76)], [0.05, 0.06, 0.05], trim, line=0.045)
    with s.part("head", (0, 0, 1.9)):
        s.ball((0, -0.04, 2.26), (0.44, 0.42, 0.46), plate, line=0.09)
        s.ball((0, -0.36, 2.2), (0.31, 0.12, 0.27), void, line=0.05)
        for x in (-1, 1):
            s.ball((x * 0.14, -0.48, 2.27), (0.115, 0.04, 0.05), fire, (0, x * 18, 0), line=0)
            s.tube([(x * 0.36, 0, 2.46), (x * 0.74, 0.04, 2.58), (x * 0.86, 0, 3.0)], [0.14, 0.11, 0.008], trim, line=0.06)
            s.plate([(x * 0.05, 2.12), (x * 0.36, 2.2), (x * 0.3, 1.86), (x * 0.06, 1.8)][:: -x], 0.07, plate, (0, -0.44, 0), (0, 0, x * 16), line=0.05)
        s.plate([(-0.05, 2.06), (0.05, 2.06), (0.07, 2.6), (0, 2.78), (-0.07, 2.6)], 0.09, trim, (0, -0.45, 0), line=0.045)
        for x, h, w in ((0, 0.78, 0.17), (-0.17, 0.5, 0.12), (0.17, 0.54, 0.12)):
            s.tube([(x, 0.1, 2.62), (x * 1.4 - 0.05, 0.16, 2.62 + h * 0.45), (x + 0.1, 0.2, 2.62 + h * 0.78), (x, 0.22, 2.62 + h)], [w, w, w * 0.5, 0.01], ghost, line=0.055)
        s.tube([(0, 0.0, 2.64), (0.02, 0.05, 2.9), (0.05, 0.1, 3.1)], [0.09, 0.08, 0.01], fire, line=0)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.72, 0, 1.68)):
            s.ball((k * 0.8, 0, 1.7), (0.35, 0.34, 0.3), plate, line=0.08)
            for i in range(3):
                s.lathe([(0.1, 0), (0.004, 0.34 - 0.06 * i)], trim, (k * (0.72 + 0.15 * i), -0.02, 1.94 - 0.09 * i), aim((k * (0.2 + 0.4 * i), 0, 1)), seg=8, line=0.045)
            hand = Vector((k * 1.12, -0.44, 1.12))
            s.limb((k * 0.88, -0.04, 1.5), hand, 0.18, 0.19, deep)
            s.lathe([(0.21, 0), (0.25, 0.18), (0.22, 0.32)], plate, hand + Vector((k * -0.03, 0.05, 0.06)), aim((k * -0.3, 0.7, 1)), line=0.055)
            if k > 0:
                tip = Vector((0.3, -0.24, 1.0)).normalized()
                s.limb(hand - tip * 0.4, hand + tip * 0.24, 0.07, 0.07, deep, line=0.055)
                s.ball(hand - tip * 0.46, 0.12, ghost, line=0.05)
                s.plate([(-0.44, 0.02), (-0.36, -0.1), (0.36, -0.1), (0.44, 0.02), (0.12, 0.13), (-0.12, 0.13)], 0.15, trim, hand + tip * 0.26, aim(tip), line=0.06)
                s.plate([(-0.18, 0.1), (0.18, 0.1), (0.22, 1.15), (0.0, 1.62), (-0.2, 1.1)], 0.1, ghost, hand + tip * 0.26, aim(tip), bevel=0.025, line=0.075)
                s.plate([(-0.05, 0.12), (0.05, 0.12), (0.04, 1.1), (0, 1.36), (-0.04, 1.1)], 0.13, fire, hand + tip * 0.26, aim(tip), bevel=0.01, line=0)
            s.ball(hand, (0.21, 0.21, 0.19), plate, line=0.07)


def snow_owl(s, star=1):
    snow, shade = s.mat("#f5f9ff", 0.85), s.mat("#b8cdea", 0.85)
    slate, ice = s.mat("#5c7db4", 0.8), s.mat("#9ae9ff", 0.1, 0, 0.8)
    beak, ink = s.mat("#ffb52e", 0.4), s.mat("#14203a", 0.3)
    eye, iron = s.mat("#ffcf3a", 0.2, 0, 0.9), s.mat("#3b4a6b", 0.35, 0.6)
    for name, x in (("legB", -0.38), ("legF", 0.38)):
        with s.part(name, (x, 0, 0.5)):
            s.limb((x, 0, 0.56), (x, -0.02, 0.26), 0.25, 0.17, shade)
            for i in (-1, 0, 1):
                s.lathe([(0.11, 0), (0.1, 0.18), (0.004, 0.42)], beak, (x + i * 0.13, -0.08, 0.12), aim((i * 0.45, -1, -0.12)), seg=8, line=0.05)
    with s.part("tail", (0, 0.4, 0.8)):
        for i in range(5):
            s.leaf((0.0, 0.5, 0.95), 1.0, 0.3, slate if i % 2 else shade, (190, (i - 2) * 24, 0), line=0.065)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, 0, 1.12), (0.92, 0.76, 0.84), snow, line=0.1)
        for row, (z, n, r) in enumerate(((1.42, 4, 0.72), (1.16, 5, 0.76), (0.9, 4, 0.72))):
            for i in range(n):
                a = math.radians((i - (n - 1) / 2) * 19)
                s.leaf((0.92 * math.sin(a), -r * math.cos(a) - 0.02, z), 0.24, 0.17, slate if row % 2 else shade, (172, 0, 0), line=0.03)
        s.lathe([(0.55, 0), (0.64, 0.05), (0.62, 0.17), (0.52, 0.2)], iron, (0, -0.02, 1.68), squash=0.9, line=0.06)
        s.lathe([(0.004, -0.24), (0.14, -0.05), (0.12, 0.1), (0.004, 0.2)], ice, (0, -0.66, 1.62), seg=6, smooth=False, line=0.05)
    with s.part("head", (0, 0, 1.8)):
        c, r = (0, -0.05, 2.22), (0.8, 0.66, 0.62)
        s.ball(c, r, snow, line=0.1)
        for x in (-1, 1):
            s.on(c, r, x * 26, 2, (0.36, 0.37, 0.08), shade, line=0.05)
            s.on(c, r, x * 25, 3, (0.23, 0.24, 0.08), eye, out=0.06, line=0.05)
            s.on(c, r, x * 23, 3, (0.1, 0.13, 0.05), ink, out=0.13, line=0)
            s.on(c, r, x * 22, 7, (0.035, 0.04, 0.03), snow, out=0.18, line=0)
            s.on(c, r, x * 28, 27, (0.36, 0.1, 0.1), slate, out=0.07, roll=x * -26, line=0.055)
            s.leaf((x * 0.44, -0.12, 2.62), 0.72, 0.3, snow, (0, x * 34, 0), line=0.075)
            s.leaf((x * 0.46, -0.17, 2.66), 0.46, 0.16, slate, (0, x * 34, 0), line=0)
        s.lathe([(0.15, 0), (0.12, 0.16), (0.004, 0.42)], beak, (0, -0.72, 2.2), aim((0, -0.5, -1)), seg=10, line=0.055)
        for i in range(5):
            k = i - 2
            s.lathe([(0.1, 0), (0.1, 0.12), (0.004, 0.62 - 0.13 * abs(k))], ice, (k * 0.17, -0.12, 2.76 - 0.03 * abs(k)), aim((k * 0.2, -0.05, 1)), seg=6, smooth=False, line=0.055)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.78, 0.05, 1.5)):
            s.ball((k * 0.86, 0.06, 1.46), (0.34, 0.36, 0.38), snow, line=0.08)
            for i in range(5):
                a = 128 + 17 * i
                s.leaf((k * (0.9 + 0.02 * i), 0.14 + 0.03 * i, 1.6 - 0.06 * i), 1.42 - 0.12 * i, 0.4, (slate, snow, slate, snow, shade)[i], (0, k * a - k * 52, 0), line=0.075)
            for i in range(4):
                s.leaf((k * (0.84 + 0.1 * i), -0.2, 1.62 - 0.05 * i), 0.5, 0.26, snow if i % 2 else shade, (0, k * (92 + 20 * i), 0), line=0.05)
            s.ball((k * 0.86, -0.18, 1.62), (0.27, 0.2, 0.22), iron, line=0.06)
            s.lathe([(0.1, 0), (0.004, 0.34)], ice, (k * 0.92, -0.22, 1.78), aim((k * 0.5, -0.2, 1)), seg=6, smooth=False, line=0.05)
