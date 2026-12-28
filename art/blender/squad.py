"""The units bought in the shop. Each function builds one character for a star level."""

import math

from mathutils import Matrix, Vector

from kit import aim


def _eyes(s, c, r, az, el, iris, size=1.0, brow=None):
    """Big round eyes with a highlight."""
    white, ink = s.mat("#ffffff", 0.3), s.mat("#101828", 0.25)
    shine = s.mat("#ffffff", 0.2, 0, 0.9)
    k = size
    for x in (-1, 1):
        s.on(c, r, x * az, el, (0.11 * k, 0.155 * k, 0.05), white, line=0.03)
        s.on(c, r, x * az - x, el - 1, (0.085 * k, 0.125 * k, 0.05), iris, out=0.028, line=0)
        s.on(c, r, x * az - x, el - 2, (0.045 * k, 0.074 * k, 0.04), ink, out=0.05, line=0)
        s.on(c, r, x * az - x - 5, el + 6, (0.03 * k, 0.036 * k, 0.03), shine, out=0.075, line=0)
        if brow:
            s.on(c, r, x * (az + 2), el + 21, (0.12 * k, 0.028, 0.04), brow, out=0.02, roll=x * -12, line=0)


def _crystal(s, at, direction, length, width, mat, **kw):
    """A long cut stone growing along the direction."""
    profile = [(width * 0.55, 0), (width, length * 0.3), (width * 0.8, length * 0.68), (0.004, length)]
    s.lathe(profile, mat, at, aim(direction), seg=6, smooth=False, bevel=0.012, **kw)


def void_acolyte(s, star=1):
    robe, deep = s.mat("#6d3be0", 0.75), s.mat("#4a1fa3", 0.8)
    face, pink = s.mat("#e9dbff", 0.65), s.mat("#ff4f9e", 0.2)
    orb, moon = s.mat("#ff8ccf", 0.1, 0, 0.7), s.mat("#ff7ab8", 0.2, 0, 0.8)
    gold = s.mat("#f5b820", 0.28, 0.6)
    trim = gold if star > 1 else s.mat("#a78bfa", 0.6)

    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.3)):
            s.ball((x, -0.12, 0.12), (0.2, 0.3, 0.14), deep)
            s.limb((x, 0, 0.35), (x, 0, 0.16), 0.13, 0.13, deep)
    with s.part("body", (0, 0, 0.3)):

        def fold(a, i):
            return 1 + 0.05 * math.sin(a * 9) * (i < 3), 0

        s.lathe([(0.66, 0.2), (0.68, 0.26), (0.58, 0.6), (0.44, 1.02), (0.36, 1.34), (0.18, 1.46)], robe, squash=0.86, wave=fold, seg=72)
        s.lathe([(0.67, 0), (0.7, 0.03), (0.69, 0.11), (0.655, 0.14)], trim, (0, 0, 0.2), squash=0.86, wave=lambda a, i: (1 + 0.05 * math.sin(a * 9), 0), seg=72, line=0.045)
        s.plate([(-0.13, 0.0), (0.13, 0.0), (0.17, -0.72), (0, -0.84), (-0.17, -0.72)], 0.05, deep, (0, -0.46, 1.16), (-13, 0, 0), line=0.045)
        s.lathe([(0.3, 0), (0.42, 0.05), (0.3, 0.16)], deep, (0, 0, 1.28), squash=0.9, line=0.045)
        star5 = [((0.14 if i % 2 else 0.065) * math.sin(math.pi * i / 5 + math.pi), -(0.14 if i % 2 else 0.065) * math.cos(math.pi * i / 5 + math.pi)) for i in range(10)]
        s.plate(star5[::-1], 0.06, moon, (0, -0.43, 1.27), bevel=0.01, line=0.04)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.04, 1.88), (0.5, 0.47, 0.45)
        s.ball((0, 0.09, 1.94), (0.66, 0.6, 0.6), robe, shape=lambda v: (v.x, max(v.y, -0.52 - 0.1 * v.z), v.z + (0.34 * max(0, v.y) if v.z > 0.35 else 0)))
        s.tube([(0, 0.2, 2.38), (0, 0.32, 2.64), (0.02, 0.62, 2.78)], [0.33, 0.2, 0.02], robe)
        s.ball(c, r, face)
        ring = [(0.55 * math.cos(a), -0.27 - 0.07 * math.sin(a), 1.92 + 0.53 * math.sin(a)) for a in [math.tau * i / 18 for i in range(19)]]
        s.tube(ring, [0.08] * 19, trim, steps=2, line=0.045)
        _eyes(s, c, r, 24, -4, pink, 1.1)
        s.on(c, r, 2, -27, (0.07, 0.022, 0.03), deep, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 42, -20, (0.07, 0.04, 0.03), s.mat("#ff9ecb", 0.6), line=0)
        if star > 2:
            for i in range(5):
                a = math.radians(-90 + (i - 2) * 30)
                at = Vector((0.56 * math.cos(a), 0.04 + 0.52 * math.sin(a), 2.24 - 0.04 * abs(i - 2)))
                s.lathe([(0.12, 0), (0.01, 0.38 if i == 2 else 0.27)], gold, at, (14 * math.sin(a) * -1, 14 * math.cos(a), 0), seg=8, squash=0.5, line=0.045)
                s.ball(at + Vector((0, -0.05, 0.06)), 0.045, moon, line=0.025)
    with s.part("armB", (-0.38, 0, 1.26)):
        s.lathe([(0.12, 0), (0.17, 0.26), (0.25, 0.54)], robe, (-0.34, 0, 1.3), aim((-0.5, -0.5, -0.32)))
        s.lathe([(0.25, 0), (0.27, 0.03), (0.25, 0.08)], trim, Vector((-0.34, 0, 1.3)) + Vector((-0.5, -0.5, -0.32)).normalized() * 0.5, aim((-0.5, -0.5, -0.32)), line=0.04)
        s.ball((-0.72, -0.42, 1.05), 0.13, face)
        s.ball((-0.8, -0.58, 1.34), 0.25, orb)
        s.on((-0.8, -0.58, 1.34), (0.25, 0.25, 0.25), -12, 34, (0.09, 0.05, 0.03), s.mat("#ffffff", 0.2, 0, 1.0), roll=20, line=0)
    with s.part("armF", (0.38, 0, 1.26)):
        s.lathe([(0.12, 0), (0.16, 0.24), (0.23, 0.46)], robe, (0.34, 0, 1.3), aim((0.5, -0.45, -0.24)))
        x, y = 0.76, -0.42
        s.limb((x, y, 0.06), (x, y, 1.98), 0.055, 0.055, deep)
        for z in (0.2, 1.86):
            s.lathe([(0.08, 0), (0.1, 0.03), (0.1, 0.12), (0.08, 0.15)], gold, (x, y, z), line=0.045)
        arc = [math.radians(-70 + 25 * i) for i in range(12)]
        curve = [(x + 0.02 + 0.24 * math.cos(-a - 1.3), y, 2.3 + 0.24 * math.sin(-a - 1.3)) for a in arc]
        s.tube(curve, [0.01, 0.05, 0.075, 0.09, 0.1, 0.105, 0.105, 0.1, 0.09, 0.075, 0.05, 0.01], moon, steps=3)
        if star > 1:
            for a in (110, 180, 250):
                d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
                s.lathe([(0.06, 0), (0.005, 0.15)], gold, Vector((x, y, 2.3)) + d * 0.31, aim(d), seg=8, line=0.035)
        s.ball((x, y, 1.12), 0.14, face)


def steel_gunner(s, star=1):
    steel, dark = s.mat("#93a1b8", 0.35, 0.5), s.mat("#47546b", 0.45, 0.4)
    leather, brown = s.mat("#8a4f2a", 0.65), s.mat("#5f3519", 0.75)
    orange, skin = s.mat("#e8702a", 0.75), s.mat("#eab08a", 0.6)
    gold, lens = s.mat("#f5b820", 0.28, 0.6), s.mat("#9b5cff", 0.08, 0, 0.45)
    glow = s.mat("#a855f7", 0.15, 0, 1.3)
    trim = gold if star > 1 else steel

    for name, x in (("legB", -0.27), ("legF", 0.27)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.62), (x, 0, 0.36), 0.2, 0.19, brown)
            s.lathe([(0.22, 0), (0.25, 0.06), (0.22, 0.32), (0.26, 0.38)], steel, (x, 0, 0.02))
            s.ball((x, -0.15, 0.12), (0.23, 0.31, 0.15), dark)
            s.ball((x, -0.2, 0.42), (0.13, 0.08, 0.12), trim, line=0.045)
    with s.part("body", (0, 0, 0.62)):
        s.lathe([(0.46, 0.5), (0.52, 0.58), (0.48, 0.8), (0.55, 1.1), (0.47, 1.36), (0.24, 1.46)], leather, squash=0.82)
        s.lathe([(0.49, 0), (0.52, 0.03), (0.52, 0.13), (0.49, 0.16)], brown, (0, 0, 0.66), squash=0.86, line=0.045)
        s.on((0, 0, 0.74), (0.52, 0.45, 1), 0, 0, (0.12, 0.1, 0.06), gold, line=0.04)
        for x in (-1, 1):
            s.box((x * 0.34, -0.36, 0.72), (0.18, 0.14, 0.2), dark, (0, 0, x * 30), bevel=0.03, line=0.045)
        s.box((0, 0.45, 1.1), (0.62, 0.3, 0.7), steel, bevel=0.08)
        s.lathe([(0.3, 0), (0.42, 0.06), (0.42, 0.16), (0.3, 0.26)], orange, (0, -0.02, 1.27), squash=0.95, wave=lambda a, i: (1 + 0.05 * math.sin(a * 6 + i), 0), seg=48)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.02, 1.86), (0.5, 0.48, 0.46)
        s.ball(c, r, skin)
        s.ball((0, 0.06, 1.95), (0.57, 0.55, 0.53), leather, shape=lambda v: (v.x, max(v.y, -0.5 + 0.5 * max(0, 0.35 - v.z)), v.z))
        s.lathe([(0.56, 0), (0.59, 0.03), (0.59, 0.11), (0.56, 0.14)], brown, (0, 0.03, 2.08), squash=0.95, line=0.045)
        s.tube([(0, -0.52, 2.2), (0, -0.2, 2.49), (0, 0.25, 2.47), (0, 0.55, 2.2)], [0.055, 0.07, 0.07, 0.055], brown, line=0.045)
        for x in (-1, 1):
            s.ball((x * 0.55, 0.02, 1.78), (0.1, 0.19, 0.27), leather)
            s.on(c, (0.5, 0.5, 0.46), x * 25, 2, (0.2, 0.2, 0.1), trim, line=0.05)
            s.on(c, (0.5, 0.5, 0.46), x * 25, 2, (0.145, 0.145, 0.07), lens, out=0.07, line=0)
            s.on(c, (0.5, 0.5, 0.46), x * 25 - 6, 10, (0.042, 0.042, 0.03), s.mat("#ffffff", 0.2, 0, 1.0), out=0.135, line=0)
        beard = [(-0.36, -0.3, 1.66), (-0.2, -0.42, 1.56), (0, -0.48, 1.52), (0.2, -0.42, 1.56), (0.36, -0.3, 1.66)]
        for x, y, z in beard:
            s.ball((x, y, z), (0.16, 0.13, 0.19), orange, line=0.05)
        for x in (-1, 1):
            s.tube([(0, -0.55, 1.71), (x * 0.15, -0.57, 1.7), (x * 0.3, -0.5, 1.77)], [0.075, 0.075, 0.012], orange, line=0.035)
        s.ball((0, -0.55, 1.79), (0.085, 0.08, 0.075), skin, line=0.03)
        if star > 1:
            s.on((0, 0.03, 2.15), (0.59, 0.56, 1), 0, 0, (0.11, 0.12, 0.06), gold, line=0.045)
            s.on((0, 0.03, 2.15), (0.59, 0.56, 1), 0, 0, (0.055, 0.065, 0.05), glow, out=0.05, line=0)
        if star > 2:
            for i in range(5):
                a = math.radians(-90 + (i - 2) * 34)
                s.lathe([(0.1, 0), (0.08, 0.16), (0.075, 0.24)], gold, (0.5 * math.cos(a), 0.05 + 0.47 * math.sin(a), 2.26 - 0.02 * abs(i - 2)), seg=4, line=0.045, smooth=False)
    # The cannon lies across the body and points out of the picture's right side.
    along = Vector((0.8, -0.6, 0.02)).normalized()
    side = along.cross(Vector((0, 0, 1))).normalized()
    turn = Matrix((along, -side, side.cross(along))).transposed().to_4x4()
    base = Vector((-0.02, -0.52, 0.98))
    with s.part("armF", (-0.3, -0.1, 1.2)):
        s.limb((0.5, -0.02, 1.2), base + along * 0.78 + Vector((0, 0, 0.0)), 0.16, 0.14, leather)
        s.box(base - along * 0.36, (0.3, 0.32, 0.38), gold if star > 1 else dark, turn, bevel=0.05)
        s.lathe([(0.2, 0), (0.25, 0.05), (0.25, 0.78), (0.21, 0.84), (0.17, 0.86), (0.17, 1.12)], steel, base - along * 0.24, aim(along))
        for t in (0.06, 0.26, 0.46):
            s.lathe([(0.245, 0), (0.275, 0.02), (0.275, 0.09), (0.245, 0.11)], glow, base + along * t, aim(along), line=0.035)
        s.lathe([(0.18, 0), (0.25, 0.04), (0.27, 0.2), (0.22, 0.22)], trim, base + along * 0.84, aim(along))
        s.lathe([(0.16, 0), (0.15, 0.03)], glow, base + along * 1.05, aim(along), line=0)
        s.limb(base + along * 0.0 + Vector((0, 0, 0.33)), base + along * 0.42 + Vector((0, 0, 0.33)), 0.075, 0.075, gold if star > 1 else dark, line=0.045)
        s.ball(base + along * 0.47 + Vector((0, 0, 0.33)), 0.06, lens, line=0.03)
        if star > 2:
            for t in (0.2, 0.42):
                s.lathe([(0.07, 0), (0.005, 0.2)], gold, base + along * (t + 0.3) + Vector((0, 0, 0.24)), aim(along * -0.6 + Vector((0, 0, 1))), seg=8, line=0.04)
        s.limb((-0.52, 0, 1.2), (-0.62, -0.34, 0.98), 0.17, 0.15, leather)
        s.limb((-0.62, -0.34, 0.98), base - along * 0.12 + Vector((0, -0.24, -0.06)), 0.15, 0.13, leather)
        s.ball(base - along * 0.1 + Vector((0, -0.27, -0.08)), 0.16, dark)
        s.ball((-0.56, 0, 1.28), (0.28, 0.3, 0.23), steel)
        s.lathe([(0.27, 0), (0.3, 0.03), (0.27, 0.07)], trim, (-0.56, 0, 1.17), line=0.035)


def thorn_weaver(s, star=1):
    skin, vine = s.mat("#c4eeb8", 0.6), s.mat("#0f7a52", 0.65)
    vine2, thorn = s.mat("#0a5a3e", 0.7), s.mat("#9ed15a", 0.5)
    dress, dress2 = s.mat("#6b21a8", 0.7), s.mat("#4a1577", 0.75)
    petal, bud = s.mat("#c78bff", 0.4, 0, 0.35), s.mat("#fff3a6", 0.3, 0, 0.9)
    gold = s.mat("#f5b820", 0.28, 0.6)
    tip = gold if star > 1 else thorn

    def spike(at, d, size=0.17):
        s.lathe([(size * 0.42, 0), (0.005, size)], tip, at, aim(d), seg=10, line=0.04)

    with s.part("cloak", (0, 0.2, 1.7)):
        for x in (-1, 1):
            strands = [
                ([(x * 0.3, 0.25, 2.2), (x * 0.72, 0.28, 1.7), (x * 0.86, 0.2, 1.05), (x * 0.62, 0.05, 0.5), (x * 0.86, -0.05, 0.28)], [0.28, 0.3, 0.27, 0.18, 0.02], vine),
                ([(x * 0.14, 0.35, 2.1), (x * 0.36, 0.46, 1.4), (x * 0.4, 0.42, 0.75), (x * 0.3, 0.34, 0.26)], [0.3, 0.32, 0.25, 0.02], vine2),
            ]
            for points, radii, mat in strands:
                s.tube(points, radii, mat, seg=18)
            for z, px, d in [(1.75, 0.98, (1, 0, 0.35)), (1.3, 1.1, (1, 0, 0.1)), (0.85, 1.0, (1, 0, -0.2))]:
                spike((x * px, 0.2, z), (x * d[0], -0.2, d[2]))
    for name, x in (("legB", -0.17), ("legF", 0.17)):
        with s.part(name, (x, 0, 0.55)):
            s.limb((x, 0, 0.56), (x, 0, 0.2), 0.13, 0.12, skin)
            s.ball((x, -0.08, 0.11), (0.15, 0.23, 0.12), dress2)
            s.lathe([(0.14, 0), (0.17, 0.03), (0.14, 0.08)], vine, (x, 0, 0.24), line=0.035)
    with s.part("body", (0, 0, 0.5)):
        n = 10
        s.lathe([(0.5, 0.4), (0.44, 0.62), (0.27, 0.9), (0.33, 1.14), (0.27, 1.3), (0.14, 1.4)], dress, squash=0.86, wave=lambda a, i: (1, -0.11 * math.cos(a * n) if i == 0 else 0), seg=70)
        for i in range(n):
            a = math.tau * i / n
            s.leaf((0.29 * math.cos(a), 0.25 * math.sin(a), 0.92), 0.46, 0.13, dress2 if i % 2 else dress, (146, 0, math.degrees(a) + 90), line=0.04)
        s.lathe([(0.27, 0), (0.31, 0.03), (0.31, 0.08), (0.27, 0.11)], tip if star > 1 else vine, (0, 0, 0.87), squash=0.88, line=0.04)
        for x in (-1, 1):
            s.leaf((x * 0.05, -0.27, 1.12), 0.34, 0.12, vine, (28, x * 52, 0), line=0.04)
        s.ball((0, -0.32, 1.13), 0.065, petal, line=0.035)
    with s.part("head", (0, 0, 1.38)):
        c, r = (0, -0.03, 1.86), (0.54, 0.5, 0.49)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.14 * max(0, -v.z)), v.y, v.z))
        s.ball((0, 0.09, 1.94), (0.62, 0.57, 0.55), vine, shape=lambda v: (v.x, max(v.y, -0.44 + 0.6 * max(0, 0.42 - v.z)), v.z))
        for x0, x1, z1 in [(-0.05, -0.5, 1.98), (-0.02, -0.26, 2.13), (0.04, 0.26, 2.11), (0.08, 0.52, 1.95)]:
            s.tube([(x0, -0.36, 2.4), ((x0 + x1) / 2, -0.55, 2.3), (x1, -0.52 + abs(x1) * 0.34, z1)], [0.13, 0.13, 0.015], vine, line=0.04)
        _eyes(s, c, r, 24, -5, s.mat("#a24bff", 0.2), 1.1, brow=vine2)
        s.on(c, r, 2, -27, (0.075, 0.024, 0.03), s.mat("#7a2f5f", 0.5), line=0)
        for x in (-1, 1):
            s.on(c, r, x * 42, -19, (0.075, 0.045, 0.03), s.mat("#ff9ecb", 0.6), line=0)
            s.tube([(x * 0.5, 0, 1.86), (x * 0.74, 0.02, 1.96), (x * 0.88, 0.04, 2.08)], [0.1, 0.075, 0.01], skin, line=0.045)
        bun = Vector((-0.46, -0.12, 2.36))
        spiral = [bun + Vector((0.2 * (1 - i / 14) * math.cos(i * 0.9), -0.12, 0.2 * (1 - i / 14) * math.sin(i * 0.9))) for i in range(14)]
        s.ball(bun, (0.25, 0.19, 0.25), petal)
        s.tube(spiral, [0.03] * 14, dress, steps=3, seg=8, line=0)
        for i in range(5):
            a = math.radians(-90 + (i - 2) * 26)
            at = Vector((0.52 * math.cos(a), 0.06 + 0.49 * math.sin(a), 2.3 - 0.03 * abs(i - 2)))
            if star > 2:
                s.lathe([(0.11, 0), (0.01, 0.34 if i == 2 else 0.25)], gold, at, (0, 12 * math.cos(a), 0), seg=8, squash=0.55, line=0.045)
                s.ball(at + Vector((0, -0.05, 0.05)), 0.042, petal, line=0.025)
            elif i in (1, 3):
                s.leaf(at, 0.32, 0.11, thorn, (0, 40 * math.cos(a), 0))
    with s.part("armB", (-0.3, 0, 1.24)):
        s.tube([(-0.28, 0, 1.24), (-0.52, -0.18, 1.02), (-0.36, -0.44, 0.9)], [0.115, 0.1, 0.09], skin)
        s.lathe([(0.11, 0), (0.13, 0.03), (0.11, 0.09)], tip, (-0.5, -0.24, 0.99), aim((0.5, -0.8, -0.3)), line=0.035)
        s.ball((-0.34, -0.46, 0.9), 0.11, skin)
    with s.part("armF", (0.3, 0, 1.24)):
        s.tube([(0.28, 0, 1.24), (0.62, -0.2, 1.08), (0.86, -0.34, 1.36)], [0.115, 0.1, 0.09], skin)
        s.ball((0.88, -0.35, 1.42), 0.115, skin)
        s.tube([(0.86, -0.4, 1.26), (0.88, -0.4, 1.5), (0.96, -0.38, 1.82)], [0.03, 0.04, 0.04], vine, line=0.04)
        spike((0.92, -0.4, 1.62), (1, 0, 0.3), 0.13)
        flower = Vector((0.98, -0.44, 1.98))
        turn = Matrix.Rotation(math.radians(8), 4, "Z")
        for i in range(6):
            a = math.tau * i / 6 + 0.26
            s.ball(flower + Vector((0.2 * math.cos(a), 0, 0.2 * math.sin(a))), (0.15, 0.07, 0.15), petal, turn, line=0.05)
            if star > 1:
                spike(flower + Vector((0.3 * math.cos(a + 0.52), 0.05, 0.3 * math.sin(a + 0.52))), (math.cos(a + 0.52), 0, math.sin(a + 0.52)), 0.17)
        s.ball(flower + Vector((0, -0.07, 0)), 0.1, bud, line=0.035)


def moss_colossus(s, star=1):
    stone, dark = s.mat("#8593b0", 0.85), s.mat("#5b6886", 0.88)
    moss, moss2 = s.mat("#3fbf6a", 0.9), s.mat("#279150", 0.9)
    gem, gold = s.mat("#4dffa0", 0.1, 0, 0.9), s.mat("#f5b820", 0.3, 0.6)
    ink = s.mat("#10182a", 0.8)

    def band(at, size, rot=(0, 0, 0)):
        if star > 1:
            s.box(at, size, gold, rot, bevel=0.04, line=0.05)

    def drape(at, size, n=4):
        s.ball(at, size, moss, shape=lambda v: (v.x, v.y, v.z if v.z > 0 else v.z * 0.45))
        for i in range(n):
            a = math.radians(-150 + 120 * i / max(1, n - 1))
            p = Vector(at) + Vector((size[0] * 0.8 * math.cos(a), size[1] * 0.86 * math.sin(a), 0))
            s.leaf(p, 0.26, 0.1, moss2 if i % 2 else moss, (165, 0, math.degrees(a) + 90), line=0.045)

    for name, x in (("legB", -0.38), ("legF", 0.38)):
        with s.part(name, (x, 0, 0.66)):
            s.box((x, 0, 0.58), (0.44, 0.46, 0.4), dark, bevel=0.08)
            s.box((x, -0.06, 0.24), (0.62, 0.74, 0.46), stone, bevel=0.1, taper=0.84)
    with s.part("body", (0, 0, 0.66)):
        s.box((0, 0, 0.82), (0.86, 0.64, 0.4), dark, bevel=0.1)
        s.box((0, 0, 1.42), (1.08, 0.78, 0.96), stone, bevel=0.14, taper=1.24)
        for x, z, w, a in [(-0.4, 1.12, 0.26, 24), (0.42, 1.2, 0.22, -30), (0.36, 1.72, 0.2, 40)]:
            s.box((x, -0.42 - (z - 1.1) * 0.1, z), (w, 0.05, 0.035), ink, (0, a, 0), bevel=0.01, line=0)
        for a, b in [((-0.3, 1.86), (-0.12, 1.62)), ((0.3, 1.86), (0.12, 1.62))]:
            s.limb((a[0], -0.47, a[1]), (b[0], -0.45, b[1]), 0.022, 0.03, gem, line=0)
        s.plate([(0, 0.32), (-0.22, 0), (0, -0.32), (0.22, 0)], 0.12, gold if star > 1 else dark, (0, -0.42, 1.44), (-6, 0, 0), bevel=0.02)
        s.plate([(0, 0.24), (-0.16, 0), (0, -0.24), (0.16, 0)], 0.1, gem, (0, -0.51, 1.44), (-6, 0, 0), bevel=0.01, dome=0.09, line=0.03)
        drape((-0.02, 0.1, 1.9), (0.64, 0.42, 0.16), 5)
    with s.part("head", (0, -0.1, 1.9)):
        s.box((0, -0.2, 2.14), (0.66, 0.56, 0.52), stone, bevel=0.1, taper=0.9)
        s.box((0, -0.46, 2.12), (0.52, 0.1, 0.2), ink, bevel=0.04, line=0)
        for x in (-1, 1):
            s.ball((x * 0.13, -0.52, 2.12), (0.075, 0.04, 0.075), gem, line=0)
        s.box((0, -0.3, 2.3), (0.72, 0.5, 0.12), gold if star > 1 else dark, bevel=0.04, line=0.05)
        s.ball((0, -0.12, 2.38), (0.36, 0.3, 0.13), moss)
        if star > 2:
            for x, h, lean in [(0, 0.46, 0), (-0.18, 0.34, -0.35), (0.18, 0.34, 0.35)]:
                _crystal(s, (x, -0.2, 2.4), (lean, 0, 1), h, 0.1, gem, line=0.045)
        else:
            s.leaf((0.0, -0.12, 2.46), 0.32, 0.1, moss2, (0, 20, 0))
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.78, 0, 1.7)):
            s.rock((x * 0.86, 0, 1.66), (0.38, 0.4, 0.36), stone, seed=40 + x, rough=0.2)
            s.box((x * 0.98, -0.06, 1.26), (0.36, 0.4, 0.42), dark, (0, x * -8, 0), bevel=0.08)
            s.box((x * 1.03, -0.16, 0.76), (0.58, 0.62, 0.72), stone, (0, x * -4, 0), bevel=0.11, taper=0.86)
            band((x * 1.02, -0.15, 0.98), (0.6, 0.64, 0.14), (0, x * -4, 0))
            s.box((x * 1.03 + 0.02, -0.49, 0.6), (0.28, 0.05, 0.035), ink, (0, 32, 0), bevel=0.01, line=0)
            drape((x * 0.88, 0, 1.94), (0.4, 0.38, 0.17))
            if x < 0:
                for dx, h, w in [(-0.12, 0.22, 0.15), (0.1, 0.15, 0.11)]:
                    s.limb((x * 0.88 + dx, -0.1, 2.04), (x * 0.88 + dx, -0.1, 2.06 + h), 0.05, 0.045, s.mat("#f3e3c4", 0.7), line=0.04)
                    s.ball((x * 0.88 + dx, -0.1, 2.08 + h), (w, w, w * 0.65), s.mat("#ff9f43", 0.5), line=0.045, shape=lambda v: (v.x, v.y, max(v.z, -0.25)))
            if star > 2:
                for i in range(3):
                    _crystal(s, (x * (1.18 + 0.02 * i), -0.1 + 0.16 * i, 1.72 - 0.05 * i), (x * 1.0, -0.2, 0.5 - 0.4 * i), 0.36, 0.085, gem, line=0.045)


def void_archon(s, star=1):
    armour, deep = s.mat("#5a5fe8", 0.4, 0.3), s.mat("#312a86", 0.7)
    dark, eye = s.mat("#070a1a", 0.9), s.mat("#6be8ff", 0.2, 0, 2.2)
    ice = s.mat("#8fdcff", 0.08, 0.05, 0.28)
    ice2 = s.mat("#43a9ee", 0.1, 0.05, 0.22)
    silver, gold = s.mat("#c9d3ea", 0.3, 0.5), s.mat("#f5b820", 0.28, 0.6)
    trim = gold if star > 1 else silver

    for name, x in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (x * 0.2, 0.34, 1.5)):
            blades = [((x * 0.95, 0.12, 0.62), 1.18, 0.2, ice), ((x * 1.0, 0.1, 0.05), 1.0, 0.17, ice2), ((x * 0.8, 0.1, -0.55), 0.82, 0.14, ice)]
            if star > 2:
                blades.append(((x * 0.6, 0.14, 1.05), 1.12, 0.15, ice2))
            for d, length, width, mat in blades:
                start = Vector((x * 0.16, 0.36, 1.45)) + Vector(d).normalized() * 0.1
                _crystal(s, start, d, length, width, mat)
            s.ball((x * 0.2, 0.33, 1.45), 0.13, trim, line=0.05)
    with s.part("tail", (0, 0.05, 0.95)):

        def rags(a, i):
            return 1 + 0.08 * math.sin(a * 7) * (i < 2), [0.26, 0.08, 0, 0][i] * math.sin(a * 5 + 0.6)

        s.lathe([(0.13, 0.36), (0.3, 0.6), (0.42, 0.86), (0.34, 1.02)], deep, (0, 0.04, 0), squash=0.82, wave=rags, seg=70)
        for x, z, m in [(-0.26, 0.24, deep), (0.02, 0.06, armour), (0.27, 0.26, deep)]:
            s.lathe([(0.008, 0), (0.13, 0.36), (0.12, 0.66)], m, (x, -0.16, z), seg=8, squash=0.5, smooth=False, line=0.05)
    with s.part("body", (0, 0, 0.95)):
        s.lathe([(0.3, 0.86), (0.36, 0.92), (0.33, 1.06), (0.5, 1.36), (0.42, 1.54), (0.18, 1.64)], armour, squash=0.78)
        s.lathe([(0.34, 0), (0.38, 0.03), (0.38, 0.1), (0.34, 0.13)], trim, (0, 0, 0.92), squash=0.82, line=0.045)
        for x in (-1, 1):
            s.plate([(0, 0.0), (0.0, -0.36), (x * 0.3, 0.04)][:: x], 0.07, silver, (x * 0.04, -0.4, 1.52), (-8, 0, 0), bevel=0.015, line=0.045)
        s.on((0, 0, 1.32), (0.48, 0.38, 0.6), 0, 2, (0.12, 0.13, 0.08), eye, line=0.045)
    with s.part("head", (0, 0, 1.6)):
        s.ball((0, 0.05, 2.0), (0.5, 0.48, 0.5), armour, shape=lambda v: (v.x, max(v.y, -0.6), v.z + 0.25 * max(0, v.z) ** 3))
        s.ball((0, -0.15, 1.94), (0.39, 0.33, 0.37), dark, line=0)
        ring = [(0.43 * math.cos(a), -0.27 - 0.05 * math.sin(a), 1.95 + 0.42 * math.sin(a)) for a in [math.tau * i / 16 for i in range(17)]]
        s.tube(ring, [0.07] * 17, deep, steps=2, line=0.045)
        for x in (-1, 1):
            s.on((0, -0.15, 1.94), (0.39, 0.35, 0.37), x * 24, 5, (0.125, 0.05, 0.05), eye, roll=x * -24, line=0)
            s.tube([(x * 0.42, 0.05, 2.18), (x * 0.76, 0.03, 2.26), (x * 0.8, 0, 2.66)], [0.13, 0.1, 0.012], silver)
            if star > 1:
                s.lathe([(0.11, 0), (0.125, 0.02), (0.11, 0.09)], gold, (x * 0.6, 0.04, 2.22), (0, x * 72, 0), line=0.04)
        s.lathe([(0.48, 0), (0.51, 0.03), (0.5, 0.1), (0.46, 0.13)], trim, (0, 0.03, 2.2), squash=0.96, line=0.045)
        s.plate([(0, 0.17), (-0.12, 0), (0, -0.17), (0.12, 0)], 0.09, trim, (0, -0.5, 2.27), bevel=0.012, dome=0.05, line=0.045)
        if star > 2:
            halo = [(0.4 * math.cos(a), 0.2 + 0.36 * math.sin(a), 2.72) for a in [math.tau * i / 20 for i in range(21)]]
            s.tube(halo, [0.04] * 21, s.mat("#ffe27a", 0.2, 0.3, 0.8), steps=2, line=0.04)
            _crystal(s, (0, -0.42, 2.36), (0, -0.05, 1), 0.34, 0.075, ice, line=0.04)
    with s.part("armB", (-0.46, 0, 1.46)):
        s.limb((-0.5, 0, 1.42), (-0.72, -0.26, 1.16), 0.13, 0.12, deep)
        d = Vector((0.25, -0.75, 0.12)).normalized()
        s.lathe([(0.13, 0), (0.18, 0.05), (0.2, 0.36), (0.16, 0.4)], trim, (-0.74, -0.24, 1.14), aim(d))
        s.on((-0.68, -0.44, 1.17), (0.2, 0.2, 0.2), -62, 8, (0.1, 0.1, 0.05), ice2, line=0.04)
        _claw(s, Vector((-0.74, -0.24, 1.14)) + d * 0.48, d, silver)
        s.ball((-0.54, 0, 1.5), (0.26, 0.26, 0.2), armour)
        s.lathe([(0.1, 0), (0.008, 0.36)], trim, (-0.66, 0, 1.58), (0, -42, 0), seg=10, line=0.05)
    with s.part("armF.shoulder", (0.46, 0, 1.46)):
        s.ball((0.54, 0, 1.5), (0.26, 0.26, 0.2), armour)
        s.lathe([(0.1, 0), (0.008, 0.36)], trim, (0.66, 0, 1.58), (0, 42, 0), seg=10, line=0.05)
    with s.part("armF", (0.46, 0, 1.46)):
        s.limb((0.5, 0, 1.42), (0.68, -0.32, 1.24), 0.13, 0.12, deep)
        d = Vector((0.5, -0.75, 0.1)).normalized()
        s.lathe([(0.12, 0), (0.16, 0.04), (0.17, 0.24), (0.14, 0.28)], trim, (0.68, -0.32, 1.24), aim(d))
        _claw(s, Vector((0.68, -0.32, 1.24)) + d * 0.36, d, silver)
    with s.part("orb", (1.0, -0.72, 1.72)):
        at = Vector((1.0, -0.72, 1.74))
        s.ball(at, 0.19, s.mat("#120a3a", 0.1, 0, 0.0))
        s.on(at, (0.19, 0.19, 0.19), -15, 30, (0.05, 0.04, 0.03), eye, line=0)
        loop = [at + Vector((0.31 * math.cos(a), 0.31 * math.sin(a), 0.08 * math.cos(a))) for a in [math.tau * i / 20 for i in range(21)]]
        s.tube(loop, [0.03] * 21, eye, steps=2, line=0.035)


def _claw(s, wrist, d, mat):
    s.ball(wrist, 0.13, mat)
    side = d.cross(Vector((0, 0, 1))).normalized()
    for i in range(3):
        k = (i - 1) * 0.1
        s.tube([wrist + side * k, wrist + side * k * 1.7 + d * 0.18 + Vector((0, 0, 0.07)), wrist + side * k * 1.5 + d * 0.34], [0.06, 0.05, 0.01], mat, line=0.04)
