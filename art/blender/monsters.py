"""Monsters and the boss of the Mist Forest."""

import math

from mathutils import Vector


def mist_slime(s, star=1):
    jelly, light = s.mat("#27a9f2", 0.08, 0, 0.12), s.mat("#9be4ff", 0.1, 0, 0.35)
    ink, white = s.mat("#0b1220", 0.2), s.mat("#ffffff", 0.2, 0, 0.6)
    mouth, tongue = s.mat("#3b0a22", 0.6), s.mat("#ff7596", 0.4)
    c, r = (0, 0, 1.02), (1.12, 0.98, 1.02)

    def drop(v):
        x, y, z = v
        wide = 1 + 0.13 * max(0, -z) - 0.4 * max(0, z) ** 2
        a = math.atan2(y, x)
        if z < -0.5:
            z = -0.82 + (z + 0.5) * 0.3
            wide *= 1.04 + 0.1 * math.sin(a * 7)
        return x * wide, y * wide, z + 0.16 * max(0, z) ** 3

    with s.part("orb", (-1.25, 0, 1.75)):
        s.lathe([(0.05, -0.12), (0.12, -0.04), (0.11, 0.05), (0.01, 0.24)], jelly, (-1.25, 0, 1.75), line=0.05)
    with s.part("orb.2", (1.28, 0, 0.95)):
        s.lathe([(0.05, -0.1), (0.1, -0.03), (0.09, 0.05), (0.01, 0.2)], jelly, (1.28, 0, 0.95), line=0.05)
    with s.part("body", (0, 0, 0.1)):
        s.ball(c, r, jelly, shape=drop)
        s.tube([(0, 0, 1.95), (-0.03, 0, 2.2), (0.12, 0, 2.38), (0.28, 0, 2.28), (0.22, 0, 2.14)], [0.24, 0.17, 0.14, 0.1, 0.03], jelly)
        for i in range(7):
            a = math.pi * 2 * i / 7 + 0.25
            s.ball((1.13 * math.cos(a), 0.98 * math.sin(a), 0.14), (0.27, 0.25, 0.16 + 0.03 * (i % 2)), jelly)
        s.on(c, (1.02, 0.9, 1.02), -46, 38, (0.2, 0.3, 0.03), light, roll=28, line=0)
        s.on(c, (1.08, 0.94, 1.02), -62, 12, (0.07, 0.1, 0.03), light, roll=10, line=0)
        for x in (-1, 1):
            s.on(c, (1.1, 0.97, 1.02), x * 23, 8, (0.2, 0.25, 0.07), ink, roll=x * -8, line=0)
            s.on(c, (1.1, 0.97, 1.02), x * 23 - 4, 13, (0.075, 0.085, 0.05), white, out=0.06, line=0)
            s.on(c, (1.1, 0.97, 1.02), x * 23 + 4, 3, (0.035, 0.04, 0.05), white, out=0.06, line=0)
            s.on(c, (1.06, 0.95, 1.02), x * 23, 24, (0.27, 0.065, 0.1), ink, out=0.03, roll=x * -24, line=0)
        s.on(c, (1.12, 0.98, 1.02), 0, -14, (0.33, 0.19, 0.06), mouth, line=0.035)
        s.on(c, (1.12, 0.98, 1.02), 0, -19, (0.17, 0.08, 0.06), tongue, out=0.035, line=0)
        for x in (-1, 1):
            at = Vector((x * 0.17, -1.03, 0.9))
            s.lathe([(0.065, 0), (0.005, -0.17)][::-1], white, at, seg=10, line=0)


def forest_wolf(s, star=1):
    fur, back = s.mat("#2f8f4e", 0.85), s.mat("#1c5f38", 0.85)
    pale, moss = s.mat("#b9d8a4", 0.8), s.mat("#58c45a", 0.7)
    ink, eye = s.mat("#0b1220", 0.25), s.mat("#ffd43b", 0.2, 0, 1.3)
    white, mouth = s.mat("#ffffff", 0.3), s.mat("#5b1226", 0.6)

    # Faces -y, then turned most of the way to the side.
    for name, x, y in (("legB", 0.27, 0.62), ("legF", 0.27, -0.55), ("legB.near", -0.27, 0.62), ("legF.near", -0.27, -0.55)):
        with s.part(name, (x, y, 0.95)):
            hind = y > 0
            s.limb((x, y, 0.95), (x, y + (0.14 if hind else 0.02), 0.5), 0.26 if hind else 0.2, 0.13, fur)
            s.limb((x, y + (0.14 if hind else 0.02), 0.5), (x, y, 0.16), 0.12, 0.11, fur)
            s.ball((x, y - 0.1, 0.11), (0.15, 0.22, 0.12), pale)
    with s.part("tail", (0, 0.95, 1.2)):
        s.tube([(0, 0.85, 1.15), (0, 1.2, 1.35), (0, 1.38, 1.75), (0, 1.3, 2.1)], [0.14, 0.24, 0.24, 0.02], fur)
        s.tube([(0, 1.36, 1.8), (0, 1.31, 2.0), (0, 1.22, 2.22)], [0.2, 0.14, 0.01], pale, line=0.05)
    with s.part("body", (0, 0.1, 1.0)):
        s.ball((0, 0.35, 1.12), (0.42, 0.75, 0.42), fur)
        s.ball((0, -0.4, 1.2), (0.5, 0.56, 0.54), fur)
        s.ball((0, -0.66, 1.05), (0.36, 0.36, 0.42), pale, line=0.04)
        for i in range(6):
            y = -0.62 + i * 0.27
            z = 1.66 - 0.05 * i
            for x in (-0.2, 0.0, 0.2):
                s.leaf((x, y, z - abs(x) * 0.5), 0.42 - 0.03 * i, 0.12, moss if (i + int(x * 5)) % 2 else back, (-58, x * -120, 0))
    c, r = (0, -0.98, 1.66), (0.42, 0.42, 0.38)
    with s.part("jaw", (0, -1.05, 1.5)):
        s.limb((0, -1.1, 1.44), (0, -1.62, 1.33), 0.2, 0.12, pale)
        s.box((0, -1.42, 1.47), (0.22, 0.42, 0.06), mouth, (12, 0, 0), bevel=0.02, line=0)
        for x in (-1, 1):
            s.lathe([(0.045, 0), (0.004, 0.15)], white, (x * 0.1, -1.62, 1.42), seg=10, line=0.025)
    with s.part("head", (0, -0.75, 1.5)):
        s.ball(c, r, fur)
        s.limb((0, -1.2, 1.64), (0, -1.7, 1.6), 0.24, 0.15, fur)
        s.ball((0, -1.84, 1.68), (0.11, 0.1, 0.09), ink, line=0.03)
        for x in (-1, 1):
            s.lathe([(0.18, 0), (0.13, 0.22), (0.01, 0.52)], fur, (x * 0.25, -0.86, 1.92), (0, x * 14, 0), squash=0.55)
            s.lathe([(0.1, 0), (0.07, 0.16), (0.005, 0.34)], back, (x * 0.25, -0.94, 1.95), (0, x * 14, 0), squash=0.4, line=0)
            s.on(c, r, x * 46, 12, (0.12, 0.085, 0.05), eye, roll=x * -24, line=0.035)
            s.on(c, r, x * 44, 11, (0.03, 0.075, 0.05), ink, out=0.045, line=0)
            s.on(c, r, x * 44, 27, (0.17, 0.05, 0.07), back, out=0.02, roll=x * -26, line=0.02)
            for i in range(3):
                s.leaf((x * 0.32, -0.82 + 0.06 * i, 1.72 - i * 0.16), 0.36, 0.12, moss if i % 2 else pale, (-30, x * (105 + 14 * i), 0), line=0.04)
            for y in (-1.55, -1.7):
                s.lathe([(0.004, -0.13), (0.04, 0)], white, (x * 0.11, y, 1.53), seg=10, line=0.025)


def void_wraith(s, star=1):
    robe, deep = s.mat("#8b45e6", 0.75), s.mat("#4c1d95", 0.85)
    dark, eye = s.mat("#0a0716", 0.95), s.mat("#ff7de0", 0.2, 0, 2.0)
    hand, orb = s.mat("#d9c2ff", 0.6), s.mat("#ff9af0", 0.1, 0, 1.1)
    gold = s.mat("#e8b93a", 0.3, 0.6)

    with s.part("tail", (-0.1, 0.25, 1.1)):

        def rag(u, v):
            a = (u - 0.5) * 2
            tip = 0.3 * abs(math.sin(u * math.pi * 3.5)) * v
            return a * (0.45 + 0.42 * v) - 0.5 * v, 0.3 + 0.35 * v - 0.12 * a * a, 1.7 - 1.45 * v + tip

        s.cloth(rag, deep, nu=30)
    with s.part("body", (0, 0, 1.0)):

        def hem(a, i):
            fall = [0.34, 0.16, 0.04, 0, 0, 0][i]
            return 1 + 0.07 * math.sin(a * 6) * (i < 3), fall * math.sin(a * 5 + 1)

        s.lathe([(0.3, 0.42), (0.5, 0.62), (0.52, 0.9), (0.44, 1.2), (0.48, 1.5), (0.22, 1.68)], robe, squash=0.82, wave=hem, seg=60)
        s.lathe([(0.45, 0), (0.48, 0.03), (0.48, 0.1), (0.45, 0.13)], gold, (0, 0, 1.12), squash=0.84, line=0.04)
        s.on((0, 0, 1.19), (0.48, 0.41, 1), 0, 0, (0.09, 0.09, 0.05), orb, line=0.035)
        for i, x in enumerate((-0.3, -0.05, 0.22)):
            s.lathe([(0.01, 0), (0.13, 0.34), (0.12, 0.5)], deep if i % 2 else robe, (x, -0.12, 0.1 + 0.07 * i), seg=16, line=0.05)
    with s.part("head", (0, 0, 1.62)):
        c = (0, 0, 2.08)
        s.ball((0, 0.06, 2.08), (0.62, 0.6, 0.6), robe, shape=lambda v: (v.x, max(v.y, -0.55), v.z + (0.35 * max(0, v.y) if v.z > 0.3 else 0)))
        s.tube([(0, 0.2, 2.5), (0, 0.48, 2.72), (0, 0.8, 2.68)], [0.28, 0.16, 0.02], robe)
        s.ball((0, -0.16, 2.02), (0.47, 0.38, 0.45), dark, line=0)
        ring = [(0.52 * math.cos(a), -0.3 - 0.06 * math.sin(a), 2.04 + 0.5 * math.sin(a)) for a in [math.pi * 2 * i / 16 for i in range(17)]]
        s.tube(ring, [0.08] * 17, deep, steps=2, line=0.04)
        for x in (-1, 1):
            s.on((0, -0.16, 2.02), (0.47, 0.4, 0.45), x * 24, 4, (0.14, 0.07, 0.05), eye, roll=x * -24, line=0)

    def claw(x, wrist):
        w = Vector(wrist)
        s.ball(w, 0.13, hand)
        for i in range(4):
            sx = (i - 1.5) * 0.085
            s.tube([w + Vector((sx, -0.05, 0.02)), w + Vector((sx * 1.7 + 0.05 * x, -0.24, 0.12)), w + Vector((sx * 1.5 + 0.1 * x, -0.36, 0.02))], [0.055, 0.045, 0.012], hand, line=0.04)

    with s.part("armB", (-0.42, 0, 1.45)):
        s.lathe([(0.12, 0), (0.17, 0.3), (0.26, 0.66)], robe, (-0.38, 0.02, 1.46), Vector((-0.28, -0.55, -0.32)).to_track_quat("Z", "Y").to_matrix().to_4x4())
        claw(-1, (-0.68, -0.6, 1.1))
    with s.part("armF.sleeve", (0.42, 0, 1.45)):
        s.ball((0.44, 0, 1.45), 0.2, robe)
    with s.part("armF", (0.42, 0, 1.45)):
        s.lathe([(0.13, 0), (0.17, 0.3), (0.26, 0.62)], robe, (0.44, -0.02, 1.42), Vector((0.4, -0.55, -0.1)).to_track_quat("Z", "Y").to_matrix().to_4x4())
        claw(1, (0.82, -0.6, 1.3))
    with s.part("orb", (0.72, -0.9, 1.72)):
        s.ball((0.86, -0.86, 1.78), 0.2, orb)
        s.on((0.86, -0.86, 1.78), (0.2, 0.2, 0.2), -20, 30, (0.06, 0.05, 0.03), s.mat("#ffffff", 0.2, 0, 1.0), line=0)


def stone_golem(s, star=1):
    stone, dark = s.mat("#8b97ab", 0.9), s.mat("#5d6880", 0.9)
    lava, moss = s.mat("#ff8a1c", 0.3, 0, 1.3), s.mat("#5fae4d", 0.9)
    ink = s.mat("#161c2a", 0.9)

    def crack(points, width=0.035):
        s.tube(points, [width * 0.4, *[width] * (len(points) - 2), width * 0.4], lava, steps=2, seg=8, line=0)

    for name, x in (("legB", -0.36), ("legF", 0.36)):
        with s.part(name, (x, 0, 0.72)):
            s.rock((x, 0, 0.6), (0.27, 0.28, 0.26), dark, seed=x * 9)
            s.box((x, -0.06, 0.24), (0.56, 0.68, 0.46), stone, bevel=0.1, taper=0.82)
    with s.part("body", (0, 0, 0.75)):
        s.rock((0, 0, 0.95), (0.55, 0.46, 0.38), dark, seed=4)
        s.rock((0, 0, 1.5), (0.86, 0.6, 0.62), stone, seed=11, rough=0.35)
        s.on((0, 0, 1.5), (0.8, 0.6, 0.6), 0, -2, (0.15, 0.17, 0.08), lava, line=0.045)
        crack([(0.12, -0.64, 1.6), (0.3, -0.62, 1.74), (0.36, -0.54, 1.9), (0.55, -0.42, 1.94)])
        crack([(-0.12, -0.64, 1.44), (-0.3, -0.62, 1.38), (-0.38, -0.56, 1.2)])
        crack([(-0.1, -0.64, 1.6), (-0.26, -0.6, 1.78), (-0.24, -0.5, 1.94)])
        s.ball((-0.45, 0.05, 1.98), (0.3, 0.32, 0.12), moss)
    with s.part("head", (0, -0.1, 1.95)):
        s.box((0, -0.2, 2.2), (0.72, 0.6, 0.56), stone, bevel=0.1, taper=0.82)
        s.box((0, -0.36, 2.3), (0.76, 0.44, 0.16), dark, bevel=0.06)
        s.box((0, -0.36, 1.99), (0.5, 0.42, 0.18), dark, bevel=0.06)
        for x in (-1, 1):
            s.box((x * 0.17, -0.5, 2.17), (0.17, 0.08, 0.085), lava, (0, x * 14, 0), bevel=0.02, line=0)
        s.ball((0.1, -0.1, 2.48), (0.32, 0.28, 0.09), moss)
        s.leaf((0.05, -0.1, 2.5), 0.3, 0.09, s.mat("#7bd15e", 0.7), (0, 24, 0))
    with s.part("armB", (-0.82, 0, 1.75)):
        s.rock((-0.92, 0, 1.76), (0.4, 0.4, 0.36), stone, seed=21)
        s.rock((-1.0, -0.12, 1.28), (0.22, 0.24, 0.3), dark, seed=22)
        s.rock((-1.04, -0.24, 0.78), (0.38, 0.4, 0.4), stone, seed=23)
        crack([(-1.2, -0.58, 0.95), (-1.05, -0.64, 0.8), (-0.9, -0.62, 0.72)], 0.04)
        for i in range(3):
            s.lathe([(0.13, 0), (0.01, 0.3)], dark, (-1.05 + 0.16 * i, 0.02, 2.02), (0, -22 + 16 * i, 0), seg=6, smooth=False, bevel=0.015)
    with s.part("armF", (0.82, 0, 1.75)):
        s.rock((0.9, 0, 1.76), (0.38, 0.4, 0.36), stone, seed=31)
        s.rock((1.1, -0.2, 1.62), (0.24, 0.26, 0.26), dark, seed=32)
        s.rock((1.2, -0.34, 2.08), (0.36, 0.38, 0.38), stone, seed=33)
        crack([(1.04, -0.68, 2.2), (1.18, -0.73, 2.05), (1.34, -0.68, 1.98)], 0.04)


def mist_treant(s, star=1):
    bark, deep = s.mat("#8a4b22", 0.9), s.mat("#532a14", 0.95)
    glow, leafy = s.mat("#a9ff4d", 0.2, 0, 2.0), s.mat("#3da34a", 0.7)
    leaf2, ink = s.mat("#256f3a", 0.8), s.mat("#160b06", 0.95)
    tooth = s.mat("#f1dfb4", 0.6)

    def grain(a, i):
        return 1 + 0.06 * math.sin(a * 8) + 0.025 * math.sin(a * 5 + i * 2), 0

    def claw_arm(x):
        s.tube([(x * 0.62, 0, 1.6), (x * 0.98, -0.05, 1.72), (x * 1.22, -0.22, 1.36), (x * 1.26, -0.4, 1.02)], [0.22, 0.21, 0.19, 0.25], bark)
        for i in range(4):
            t = (i - 1.5) * 0.14
            s.tube([(x * 1.26 + t, -0.44, 0.98), (x * 1.28 + t * 1.8, -0.62, 0.8), (x * 1.24 + t * 1.7, -0.66, 0.5)], [0.12, 0.09, 0.012], deep)
        s.tube([(x * 1.0, 0, 1.78), (x * 1.18, 0.02, 2.0), (x * 1.16, 0.02, 2.16)], [0.1, 0.07, 0.012], deep)
        for i in range(5):
            s.leaf((x * (0.72 + 0.09 * i), -0.06, 1.82 - 0.02 * i), 0.32, 0.13, leafy if i % 2 else leaf2, (30 - 25 * i, x * (20 + 16 * i), 0))

    for name, x in (("legB", -0.38), ("legF", 0.38)):
        with s.part(name, (x, 0, 0.72)):
            s.lathe([(0.34, 0), (0.3, 0.14), (0.25, 0.4), (0.29, 0.78)], bark, (x, 0, 0.02), wave=grain, seg=48)
            for t in (-1, 0, 1):
                s.tube([(x + t * 0.14, -0.1, 0.2), (x + t * 0.3, -0.36, 0.1), (x + t * 0.38, -0.56, 0.05)], [0.14, 0.1, 0.03], deep)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.46, 0.56), (0.62, 0.72), (0.6, 1.0), (0.72, 1.42), (0.62, 1.78)], bark, squash=0.84, wave=grain, seg=56)
        s.on((0, 0, 1.2), (0.68, 0.57, 1), 0, 0, (0.21, 0.27, 0.07), deep, line=0.045)
        s.on((0, 0, 1.2), (0.68, 0.57, 1), 0, 0, (0.14, 0.2, 0.06), glow, out=0.045, line=0)
        for pts in ([(-0.19, 1.3), (-0.36, 1.4), (-0.4, 1.56)], [(0.19, 1.32), (0.32, 1.46), (0.46, 1.5)], [(-0.18, 1.08), (-0.34, 1.0), (-0.36, 0.84)], [(0.17, 1.06), (0.28, 0.94), (0.42, 0.92)]):
            s.tube([(x, -0.6 + x * x * 0.5, z) for x, z in pts], [0.05, 0.04, 0.01], glow, steps=3, line=0.025)
        for i in range(12):
            a = math.pi * 2 * i / 12
            s.leaf((0.52 * math.cos(a), 0.42 * math.sin(a), 0.74), 0.4, 0.14, leafy if i % 2 else leaf2, (158, 0, math.degrees(a) + 90))
    with s.part("jaw", (0, -0.2, 1.9)):
        s.lathe([(0.3, -0.24), (0.46, -0.1), (0.5, 0.08)], deep, (0, -0.1, 1.9), squash=0.9, wave=grain, seg=48)
    with s.part("head", (0, 0, 1.8)):
        c, r = (0, 0, 2.2), (0.6, 0.55, 0.5)
        s.lathe([(0.48, 0), (0.6, 0.16), (0.6, 0.5), (0.42, 0.72), (0.2, 0.8)], bark, (0, 0, 1.84), squash=0.92, wave=grain, seg=56)
        for x in (-1, 1):
            s.on(c, (0.6, 0.56, 0.6), x * 25, 6, (0.2, 0.15, 0.06), ink, roll=x * -22, line=0)
            s.on(c, (0.6, 0.56, 0.6), x * 25, 5, (0.145, 0.09, 0.06), glow, out=0.035, roll=x * -24, line=0)
            s.on(c, (0.6, 0.56, 0.6), x * 26, 21, (0.25, 0.07, 0.11), deep, out=0.03, roll=x * -26, line=0.04)
            s.tube([(x * 0.36, 0, 2.5), (x * 0.66, 0, 2.72), (x * 0.96, 0, 2.78), (x * 1.24, 0, 3.0)], [0.14, 0.11, 0.08, 0.012], bark)
            s.tube([(x * 0.62, 0, 2.7), (x * 0.66, 0, 2.94)], [0.08, 0.012], bark)
            s.tube([(x * 0.94, 0, 2.77), (x * 1.16, 0, 2.7)], [0.07, 0.012], bark)
            for at, turn in [((x * 1.22, 0, 2.94), x * 40), ((x * 1.12, 0, 2.7), x * 95), ((x * 0.66, 0, 2.9), x * -10), ((x * 0.9, 0, 2.8), x * 10)]:
                s.leaf(at, 0.3, 0.12, leafy, (0, turn, 0))
                s.leaf(at, 0.26, 0.11, leaf2, (0, turn + 55, 0))
        s.on(c, (0.6, 0.56, 0.6), 0, -20, (0.4, 0.13, 0.07), ink, line=0.03)
        s.on(c, (0.6, 0.56, 0.6), 0, -21, (0.3, 0.05, 0.07), glow, out=0.02, line=0)
        for i in range(6):
            x = (i - 2.5) * 0.115
            up = i % 2
            y = -0.63 + abs(x) * 0.35
            s.lathe([(0.055, 0), (0.005, 0.16)] if up else [(0.005, -0.17), (0.055, 0)], tooth, (x, y, 1.87 if up else 2.09), seg=8, line=0.02)
        for i in range(7):
            s.leaf((-0.3 + 0.1 * i, -0.12, 2.56 + 0.05 * math.sin(i)), 0.34, 0.12, leafy if i % 2 else leaf2, (35, -45 + 15 * i, 0))
    with s.part("armB", (-0.68, 0, 1.62)):
        claw_arm(-1)
    with s.part("armF", (0.68, 0, 1.62)):
        claw_arm(1)
