"""Later monsters: each one has its own way of fighting."""

import math

from mathutils import Vector

from kit import aim


def spore_bomb(s, star=1):
    """A swollen mushroom about to burst."""
    cap, crack = s.mat("#c0392b", 0.5), s.mat("#ffd23f", 0.2, 0, 2.2)
    stem, shade = s.mat("#f0d9b0", 0.75), s.mat("#a98a5e", 0.8)
    ink, spot = s.mat("#1a0d10", 0.3), s.mat("#ffb35c", 0.4, 0, 0.5)
    c, r = (0, 0, 1.3), (1.02, 0.98, 0.94)
    for name, x in (("legB", -0.34), ("legF", 0.34)):
        with s.part(name, (x, 0, 0.45)):
            s.limb((x, 0, 0.5), (x, 0, 0.18), 0.2, 0.18, stem)
            s.ball((x, -0.1, 0.13), (0.26, 0.34, 0.15), shade)
    with s.part("body", (0, 0, 0.5)):
        s.ball((0, 0, 0.72), (0.66, 0.62, 0.42), stem)
        s.ball(c, r, cap, shape=lambda v: (v.x, v.y, v.z if v.z > -0.45 else -0.45 + (v.z + 0.45) * 0.3))
        for az, el, w in [(-60, 34, 0.17), (52, 42, 0.2), (88, 10, 0.16), (-95, 8, 0.17), (8, 68, 0.18), (-20, 50, 0.1)]:
            s.on(c, r, az, el, (w, w * 0.95, 0.07), spot, line=0.035)
        # Glowing seams where the cap is splitting.
        for line in [[(-34, 58), (-22, 40), (-34, 30), (-26, 22)], [(30, 62), (22, 50), (34, 36)], [(66, 30), (58, 14), (68, 2)], [(-72, 14), (-62, 2), (-70, -10)]]:
            pts = []
            for az, el in line:
                a, e = math.radians(az), math.radians(el)
                pts.append((c[0] + r[0] * 1.0 * math.sin(a) * math.cos(e), c[1] - r[1] * math.cos(a) * math.cos(e), c[2] + r[2] * math.sin(e)))
            s.tube(pts, [0.02, 0.055, 0.045, 0.01][: len(pts)], crack, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 22, 4, (0.17, 0.19, 0.07), crack, roll=x * -14, line=0.04)
            s.on(c, r, x * 20, 3, (0.06, 0.08, 0.06), ink, out=0.06, line=0)
            s.on(c, r, x * 23, 19, (0.25, 0.065, 0.1), ink, out=0.04, roll=x * -28, line=0)
        s.on(c, r, 0, -17, (0.28, 0.1, 0.06), ink, line=0.03)
        for i in range(5):
            s.on(c, r, -12 + 6 * i, -14 if i % 2 else -19, (0.05, 0.05, 0.05), s.mat("#fff4dc", 0.4), out=0.04, line=0)
    with s.part("orb", (0.1, 0, 2.2)):
        # The fuse.
        s.tube([(0, 0, 2.18), (0.04, 0, 2.42), (0.2, 0, 2.56), (0.36, 0, 2.52)], [0.11, 0.08, 0.07, 0.06], shade)
        s.ball((0.4, 0, 2.52), 0.12, crack, line=0)
        for i in range(6):
            a = math.tau * i / 6
            s.lathe([(0.05, 0), (0.004, 0.2)], crack, (0.4 + 0.1 * math.cos(a), 0, 2.52 + 0.1 * math.sin(a)), aim((math.cos(a), 0, math.sin(a))), seg=8, line=0)


def moss_witch(s, star=1):
    """Mends its friends from the back row."""
    robe, deep = s.mat("#3f7d4e", 0.8), s.mat("#234d33", 0.85)
    skin, ink = s.mat("#9fc97a", 0.65), s.mat("#0d1a12", 0.3)
    hat, band = s.mat("#2c5a3c", 0.8), s.mat("#c98a3a", 0.5, 0.2)
    glow, wood = s.mat("#8dffb0", 0.15, 0, 1.6), s.mat("#6b4527", 0.85)
    bloom, hair = s.mat("#ff8fc4", 0.6), s.mat("#c8d6a0", 0.85)
    with s.part("body", (0, 0, 0.2)):

        def hem(a, i):
            return 1 + 0.06 * math.sin(a * 7) * (i < 3), [0.14, 0.08, 0.02, 0, 0, 0][i] * math.sin(a * 5)

        s.lathe([(0.66, 0.12), (0.68, 0.2), (0.56, 0.6), (0.42, 1.0), (0.36, 1.3), (0.2, 1.42)], robe, squash=0.86, wave=hem, seg=56)
        for i in range(11):
            a = math.tau * i / 11
            s.leaf((0.6 * math.cos(a), 0.52 * math.sin(a), 0.42), 0.36, 0.15, deep if i % 2 else robe, (165, 0, math.degrees(a) + 90), line=0.045)
        s.lathe([(0.42, 0), (0.46, 0.03), (0.45, 0.1), (0.41, 0.13)], band, (0, 0, 0.92), squash=0.87, line=0.04)
        s.on((0, 0, 0.98), (0.45, 0.39, 1), 0, 0, (0.1, 0.1, 0.05), glow, line=0.035)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.04, 1.72), (0.44, 0.41, 0.39)
        for x in (-1, 1):
            for i in range(4):
                s.tube([(x * 0.34, 0.02 + i * 0.07, 1.86), (x * (0.52 + 0.03 * i), 0.0, 1.5), (x * (0.4 + 0.05 * i), -0.08, 1.12 + 0.06 * i)], [0.11, 0.1, 0.012], hair, line=0.045)
        s.ball(c, r, skin)
        for x in (-1, 1):
            s.on(c, r, x * 23, 1, (0.11, 0.1, 0.05), glow, roll=x * -16, line=0.03)
            s.on(c, r, x * 21, 0, (0.032, 0.07, 0.05), ink, out=0.03, line=0)
            s.on(c, r, x * 24, 15, (0.15, 0.035, 0.06), deep, out=0.02, roll=x * -24, line=0)
            s.lathe([(0.1, 0), (0.09, 0.14), (0.005, 0.42)], skin, (x * 0.38, -0.02, 1.68), aim((x, 0.1, 0.3)), squash=0.5, line=0.045)
        s.ball((0, -0.47, 1.64), (0.09, 0.14, 0.08), skin, line=0.035)
        s.on(c, r, 3, -32, (0.13, 0.025, 0.03), ink, line=0)
        s.lathe([(0.4, 0.0), (0.76, 0.02), (0.78, 0.07), (0.44, 0.13)], hat, (0, 0.03, 2.02), wave=lambda a, i: (1, 0.06 * math.sin(a * 2 + 1) if i in (1, 2) else 0))
        s.tube([(0, 0, 2.0), (0.0, 0.02, 2.4), (-0.1, 0.05, 2.72), (-0.34, 0.06, 2.86), (-0.52, 0.04, 2.7)], [0.43, 0.31, 0.19, 0.11, 0.03], hat, seg=24)
        s.lathe([(0.42, 0), (0.45, 0.03), (0.41, 0.13)], band, (0, 0, 2.05), line=0.04)
        for i in range(5):
            a = math.tau * i / 5
            s.ball((0.3 + 0.1 * math.cos(a), -0.36, 2.14 + 0.1 * math.sin(a)), (0.075, 0.05, 0.075), bloom, line=0.03)
        s.ball((0.3, -0.42, 2.14), 0.055, band, line=0)
    with s.part("armB", (-0.36, 0, 1.24)):
        s.lathe([(0.13, 0), (0.17, 0.24), (0.25, 0.46)], robe, (-0.32, 0, 1.2), aim((-0.62, -0.5, 0.06)))
        s.ball((-0.72, -0.36, 1.26), 0.12, skin)
    with s.part("orb", (-0.82, -0.4, 1.62)):
        s.ball((-0.82, -0.42, 1.62), 0.18, glow, line=0.045)
        for i in range(4):
            a = math.tau * i / 4 + 0.4
            s.leaf((-0.82 + 0.17 * math.cos(a), -0.42, 1.62 + 0.17 * math.sin(a)), 0.2, 0.07, skin, (0, 90 - math.degrees(a), 0), line=0.035)
    with s.part("armF", (0.36, 0, 1.24)):
        s.lathe([(0.13, 0), (0.17, 0.22), (0.24, 0.42)], robe, (0.32, 0, 1.16), aim((0.62, -0.46, 0.0)))
        x, y = 0.8, -0.44
        s.tube([(x, y, 0.06), (x - 0.03, y, 0.8), (x + 0.03, y, 1.4), (x, y, 1.96)], [0.06, 0.055, 0.055, 0.065], wood)
        for side in (-1, 1):
            s.tube([(x, y, 1.9), (x + side * 0.24, y, 2.06), (x + side * 0.24, y, 2.34), (x + side * 0.08, y, 2.48)], [0.065, 0.06, 0.05, 0.012], wood)
        s.ball((x, y, 2.2), 0.14, glow, line=0.04)
        s.ball((x, y, 1.18), 0.13, skin)


def shield_guard(s, star=1):
    """Hides behind a door of a shield."""
    bone, shade = s.mat("#ece3cf", 0.7), s.mat("#b9a98a", 0.75)
    iron, dark = s.mat("#64748b", 0.35, 0.55), s.mat("#334155", 0.5, 0.4)
    cloth, rune = s.mat("#a8432f", 0.8), s.mat("#ffb03d", 0.2, 0, 1.5)
    ink, eye = s.mat("#14100c", 0.6), s.mat("#ffcf4d", 0.2, 0, 2.0)
    with s.part("cloak", (0, 0.2, 1.5)):

        def rag(u, v):
            a = (u - 0.5) * 2
            return a * (0.42 + 0.3 * v), 0.3 + 0.24 * v - 0.1 * a * a, 1.62 - 1.25 * v + 0.16 * abs(math.sin(u * 11)) * v

        s.cloth(rag, cloth, nu=26)
    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.66)):
            s.limb((x, 0, 0.7), (x, 0, 0.36), 0.09, 0.08, bone)
            s.lathe([(0.17, 0), (0.2, 0.04), (0.17, 0.3)], iron, (x, 0, 0.14), line=0.045)
            s.ball((x, -0.12, 0.12), (0.19, 0.3, 0.14), dark)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.4, 0.62), (0.44, 0.72), (0.36, 0.86)], cloth, squash=0.82)
        s.lathe([(0.34, 0.84), (0.5, 1.05), (0.54, 1.3), (0.4, 1.52), (0.16, 1.58)], iron, squash=0.8)
        for i in range(3):
            s.on((0, 0, 1.2), (0.52, 0.44, 0.4), 0, 24 - i * 24, (0.3 - 0.04 * i, 0.035, 0.03), dark, line=0)
        s.lathe([(0.38, 0), (0.42, 0.03), (0.38, 0.11)], dark, (0, 0, 0.8), squash=0.84, line=0.04)
        for i in range(7):
            a = math.tau * i / 7
            s.leaf((0.38 * math.cos(a), 0.31 * math.sin(a), 0.78), 0.34, 0.13, iron if i % 2 else dark, (172, 0, math.degrees(a) + 90), line=0.045)
    with s.part("head", (0, 0, 1.55)):
        c, r = (0, -0.04, 1.96), (0.42, 0.4, 0.4)
        s.ball(c, r, bone)
        s.box((0, -0.3, 1.66), (0.38, 0.22, 0.17), bone, bevel=0.05)
        for i in range(5):
            s.box((-0.14 + 0.07 * i, -0.42, 1.7), (0.02, 0.03, 0.13), ink, bevel=0, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 24, -2, (0.14, 0.14, 0.05), ink, line=0.03)
            s.on(c, r, x * 23, -3, (0.06, 0.06, 0.05), eye, out=0.035, line=0)
        s.on(c, r, 0, -20, (0.045, 0.06, 0.04), ink, line=0)
        s.lathe([(0.45, 0.0), (0.47, 0.06), (0.4, 0.3), (0.22, 0.44), (0.02, 0.48)], iron, (0, -0.02, 2.06))
        s.lathe([(0.46, 0), (0.51, 0.03), (0.46, 0.11)], dark, (0, -0.02, 2.04), line=0.045)
        s.box((0, -0.45, 1.98), (0.09, 0.07, 0.34), dark, bevel=0.02, line=0.035)
        for i in range(6):
            y = -0.3 + i * 0.13
            s.leaf((0, y, 2.42 + 0.1 * math.sin(math.pi * i / 5)), 0.42, 0.13, cloth, (-22 - i * 12, 0, 0), line=0.045)
    with s.part("armB", (-0.48, 0, 1.4)):
        # The sword arm is the far one: the shield leads.
        s.tube([(-0.46, 0, 1.4), (-0.76, -0.04, 1.2), (-0.86, -0.3, 1.28)], [0.08, 0.075, 0.07], bone)
        s.ball((-0.52, 0, 1.46), (0.24, 0.24, 0.19), iron)
        s.ball((-0.88, -0.36, 1.3), 0.11, dark)
        d = Vector((-0.2, -0.15, 1)).normalized()
        h = Vector((-0.88, -0.36, 1.3))
        s.limb(h - d * 0.2, h + d * 0.1, 0.045, 0.045, ink, line=0.035)
        s.box(h + d * 0.14, (0.34, 0.1, 0.08), dark, bevel=0.02, line=0.04)
        s.lathe([(0.12, 0), (0.12, 0.6), (0.004, 0.84)], iron, h + d * 0.17, aim(d), seg=4, squash=0.3, smooth=False, line=0.045)
    with s.part("armF", (0.44, 0, 1.4)):
        s.ball((0.5, 0, 1.46), (0.24, 0.24, 0.19), iron)
        x, y, z = 0.42, -0.66, 1.0
        s.tube([(0.48, 0, 1.4), (0.66, -0.3, 1.2), (0.5, -0.56, 1.1)], [0.08, 0.075, 0.07], bone)
        tower = [(-0.5, 0.62), (0, 0.78), (0.5, 0.62), (0.52, -0.3), (0.3, -0.66), (0, -0.84), (-0.3, -0.66), (-0.52, -0.3)]
        s.plate(tower, 0.16, dark, (x, y, z), bevel=0.04, dome=0.1)
        s.plate([(px * 0.82, pz * 0.84) for px, pz in tower], 0.1, iron, (x, y - 0.12, z), bevel=0.03, dome=0.1, line=0.04)
        s.plate([(0, 0.34), (-0.2, 0), (0, -0.4), (0.2, 0)], 0.1, rune, (x, y - 0.27, z), bevel=0.02, line=0.04)
        for px, pz in ((-0.4, 0.54), (0.4, 0.54), (-0.42, -0.28), (0.42, -0.28), (0, -0.7)):
            s.ball((x + px, y - 0.1, z + pz), 0.055, shade, line=0.03)


def gold_champion(s, star=1):
    """The elite that sometimes leads a camp."""
    gold, pale = s.mat("#f2b01e", 0.25, 0.65), s.mat("#ffe08a", 0.25, 0.5)
    dark, mail = s.mat("#3a2350", 0.6, 0.2), s.mat("#5b4a78", 0.5, 0.4)
    cape, gem = s.mat("#8e1f3b", 0.75), s.mat("#ff4d6d", 0.1, 0, 1.4)
    void, eye = s.mat("#0c0714", 0.9), s.mat("#ff5a5a", 0.2, 0, 2.4)
    steel, leather = s.mat("#dbe6f5", 0.2, 0.6), s.mat("#4a2c1c", 0.8)
    with s.part("cloak", (0, 0.3, 1.8)):

        def fall(u, v):
            a = (u - 0.5) * 2
            return a * (0.55 + 0.5 * v), 0.36 + 0.4 * v - 0.12 * a * a + 0.05 * math.sin(u * 14) * v, 1.86 - 1.72 * v

        s.cloth(fall, cape, nu=28)
    for name, x in (("legB", -0.32), ("legF", 0.32)):
        with s.part(name, (x, 0, 0.8)):
            s.limb((x, 0, 0.84), (x, 0, 0.44), 0.2, 0.17, mail)
            s.lathe([(0.2, 0), (0.25, 0.05), (0.2, 0.36), (0.24, 0.4)], gold, (x, 0, 0.14))
            s.ball((x, -0.03, 0.56), (0.2, 0.2, 0.14), pale, line=0.045)
            s.ball((x, -0.15, 0.13), (0.24, 0.38, 0.16), gold)
    with s.part("body", (0, 0, 0.85)):
        s.lathe([(0.5, 0.76), (0.54, 0.86), (0.42, 1.0)], mail, squash=0.8)
        s.lathe([(0.4, 0.98), (0.6, 1.2), (0.7, 1.5), (0.52, 1.78), (0.2, 1.88)], gold, squash=0.78)
        # One heavy breastplate in the shape of a shield.
        s.plate([(-0.4, 0.24), (0, 0.16), (0.4, 0.24), (0.34, -0.12), (0, -0.4), (-0.34, -0.12)], 0.14, pale, (0, -0.52, 1.46), (-8, 0, 0), bevel=0.03, dome=0.08, line=0.045)
        s.plate([(-0.28, 0.13), (0, 0.06), (0.28, 0.13), (0.24, -0.09), (0, -0.28), (-0.24, -0.09)], 0.1, dark, (0, -0.62, 1.46), (-8, 0, 0), bevel=0.02, line=0.035)
        s.plate([(0, 0.13), (-0.11, 0), (0, -0.17), (0.11, 0)], 0.1, gem, (0, -0.7, 1.42), bevel=0.02, line=0.04)
        s.lathe([(0.45, 0), (0.5, 0.03), (0.46, 0.14)], leather, (0, 0, 0.94), squash=0.82, line=0.045)
        s.on((0, 0, 1.0), (0.5, 0.42, 1), 0, 0, (0.13, 0.12, 0.05), pale, line=0.04)
        for i in range(7):
            a = math.tau * i / 7 + 0.2
            s.leaf((0.47 * math.cos(a), 0.38 * math.sin(a), 0.94), 0.46, 0.17, gold if i % 2 else pale, (170, 0, math.degrees(a) + 90), line=0.05)
    with s.part("head", (0, 0, 1.85)):
        c, r = (0, -0.03, 2.24), (0.43, 0.42, 0.46)
        s.ball(c, (0.4, 0.38, 0.42), void, line=0)
        s.ball(c, r, gold, shape=lambda v: (v.x, max(v.y, -0.96), v.z))
        s.plate([(-0.32, 0.1), (0, 0.02), (0.32, 0.1), (0.3, -0.06), (0.06, -0.12), (0.04, -0.36), (-0.04, -0.36), (-0.06, -0.12), (-0.3, -0.06)], 0.1, void, (0, -0.46, 2.26), bevel=0.01, line=0.03)
        for x in (-1, 1):
            s.ball((x * 0.17, -0.54, 2.27), (0.1, 0.05, 0.05), eye, (0, x * 16, 0), line=0)
            s.tube([(x * 0.36, 0, 2.46), (x * 0.72, -0.02, 2.52), (x * 0.86, -0.06, 2.82), (x * 0.74, -0.08, 3.0)], [0.14, 0.13, 0.08, 0.01], pale)
        for i in range(5):
            a = math.radians(-90 + (i - 2) * 32)
            s.lathe([(0.09, 0), (0.08, 0.1), (0.005, 0.36 if i == 2 else 0.25)], pale, (0.4 * math.cos(a), 0.4 * math.sin(a), 2.5), seg=8, squash=0.6, line=0.04)
        s.ball((0, -0.42, 2.54), 0.075, gem, line=0.03)
    with s.part("armB", (-0.68, 0, 1.66)):
        s.tube([(-0.66, 0, 1.64), (-0.96, -0.06, 1.34), (-0.96, -0.36, 1.12)], [0.19, 0.17, 0.16], mail)
        s.lathe([(0.17, 0), (0.22, 0.06), (0.2, 0.32)], gold, (-0.97, -0.1, 1.3), aim((0.0, -0.8, -0.6)))
        s.ball((-0.96, -0.44, 1.06), 0.17, dark)
        s.ball((-0.76, 0, 1.76), (0.36, 0.36, 0.27), gold)
        s.lathe([(0.1, 0), (0.09, 0.12), (0.005, 0.42)], pale, (-0.86, 0, 1.96), aim((-0.6, 0, 1)), line=0.045)
    with s.part("armF", (0.68, 0, 1.66)):
        s.tube([(0.66, 0, 1.64), (0.98, -0.14, 1.42), (1.04, -0.42, 1.42)], [0.19, 0.17, 0.16], mail)
        s.lathe([(0.17, 0), (0.22, 0.06), (0.2, 0.3)], gold, (1.0, -0.18, 1.42), aim((0.1, -1, 0)))
        s.ball((0.76, 0, 1.76), (0.36, 0.36, 0.27), gold)
        s.lathe([(0.1, 0), (0.09, 0.12), (0.005, 0.42)], pale, (0.86, 0, 1.96), aim((0.6, 0, 1)), line=0.045)
        h, d = Vector((1.06, -0.54, 1.42)), Vector((0.22, -0.1, 1)).normalized()
        s.limb(h - d * 0.42, h + d * 0.22, 0.055, 0.055, leather)
        s.ball(h - d * 0.46, 0.1, gem, line=0.04)
        s.ball(h, 0.17, dark)
        s.box(h + d * 0.28, (0.62, 0.15, 0.13), gold, (0, 12, 0), bevel=0.04)
        s.lathe([(0.2, 0), (0.24, 0.3), (0.2, 0.9), (0.005, 1.26)], steel, h + d * 0.32, aim(d), seg=4, squash=0.3, smooth=False)
        s.lathe([(0.045, 0), (0.045, 0.7), (0.005, 0.9)], gem, h + d * 0.36 + Vector((0, -0.07, 0)), aim(d), seg=8, line=0)
