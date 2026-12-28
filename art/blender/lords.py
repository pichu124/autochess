"""The other Commanders, their skill icons and the picture on the app's icon."""

import math

from mathutils import Vector

import heroes
from effects import _shoot, thing
from kit import Stage, aim
from recruits import _cheeks
from squad import _crystal, _eyes


def grove_keeper(s, star=1):
    """Calls the forest: antlers, a cape of leaves and a staff with a glowing seed."""
    tunic, deep = s.mat("#3f9a4c", 0.7), s.mat("#24663a", 0.75)
    skin, hair = s.mat("#ffd9b8", 0.6), s.mat("#e2662b", 0.5)
    wood, pale = s.mat("#7a4a26", 0.8), s.mat("#e9cf9f", 0.7)
    gold, seed = s.mat("#f5b820", 0.28, 0.65), s.mat("#d4ff62", 0.15, 0, 1.3)
    cream, pink = s.mat("#fff3da", 0.7), s.mat("#ff8fc0", 0.5)

    with s.part("cloak", (0, 0.3, 1.38)):

        def cape(u, v):
            a = (u - 0.5) * 2
            wide = 0.4 + 0.42 * v
            return a * wide - 0.12 * v, 0.34 + 0.4 * v - 0.16 * a * a, 1.42 - 1.0 * v

        s.cloth(cape, deep, nu=26)
        for row in range(3):
            for i in range(5 + row % 2):
                x, y, z = cape((i + 0.5) / (5 + row % 2), 0.5 + row * 0.24)
                s.leaf((x, y + 0.05, z + 0.3), 0.5, 0.17, tunic if (i + row) % 2 else deep, (186, 0, 0), line=0.045)
    for name, x in (("legB", -0.23), ("legF", 0.23)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.6), (x, 0, 0.34), 0.16, 0.15, cream)
            s.lathe([(0.18, 0), (0.2, 0.05), (0.18, 0.26), (0.22, 0.34)], wood, (x, 0, 0.03))
            s.ball((x, -0.12, 0.11), (0.18, 0.26, 0.13), wood)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.52, 0.5), (0.5, 0.58), (0.34, 0.86), (0.4, 1.12), (0.34, 1.32), (0.17, 1.42)], tunic, squash=0.82)
        for i in range(9):
            a = math.tau * i / 9
            s.leaf((0.44 * math.cos(a), 0.37 * math.sin(a), 0.74), 0.34, 0.14, deep if i % 2 else tunic, (165, 0, math.degrees(a) + 90), line=0.045)
        s.lathe([(0.37, 0), (0.4, 0.03), (0.4, 0.1), (0.37, 0.13)], wood, (0, 0, 0.78), squash=0.84, line=0.04)
        s.on((0, 0, 0.85), (0.39, 0.33, 1), 0, 0, (0.09, 0.09, 0.05), gold, line=0.03)
        for x in (-1, 0, 1):
            s.leaf((x * 0.15, -0.26 + abs(x) * 0.05, 1.32), 0.34, 0.12, tunic if x else deep, (160, x * 42, 0), line=0.04)
        s.ball((0, -0.38, 1.27), 0.08, seed, line=0.035)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.02, 1.9), (0.55, 0.52, 0.51)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.13 * max(0, -v.z)), v.y, v.z))
        for x in (-1, 1):
            s.lathe([(0.1, 0), (0.11, 0.1), (0.01, 0.34)], skin, (x * 0.5, 0.02, 1.86), (0, x * 76, 0), squash=0.5, line=0.045)
            s.tube([(x * 0.46, 0.05, 1.95), (x * 0.62, -0.1, 1.62), (x * 0.52, -0.22, 1.28), (x * 0.56, -0.24, 1.02)], [0.17, 0.15, 0.13, 0.07], hair)
            s.lathe([(0.1, 0), (0.12, 0.03), (0.1, 0.08)], gold, (x * 0.54, -0.23, 1.1), line=0.035)
        s.ball((0, 0.09, 1.97), (0.61, 0.57, 0.55), hair, shape=lambda v: (v.x, max(v.y, -0.42 + 0.58 * max(0, 0.44 - v.z)), v.z))
        for x0, x1, z1 in [(-0.05, -0.5, 1.98), (-0.02, -0.24, 2.16), (0.06, 0.24, 2.14), (0.08, 0.5, 1.98)]:
            s.tube([(x0, -0.38, 2.42), ((x0 + x1) / 2, -0.56, 2.31), (x1, -0.53 + abs(x1) * 0.34, z1)], [0.12, 0.13, 0.015], hair, line=0.04)
        _eyes(s, c, r, 25, -4, s.mat("#2f9e44", 0.2), 1.08, brow=hair)
        s.on(c, r, 0, -28, (0.085, 0.024, 0.03), s.mat("#a63d2f", 0.5), line=0)
        _cheeks(s, c, r, "#ff9a7a")
        for i in range(11):
            a = math.tau * i / 11
            s.leaf((0.52 * math.cos(a), 0.05 + 0.49 * math.sin(a), 2.2), 0.3, 0.1, tunic if i % 2 else deep, (-24, 0, math.degrees(a) + 90), line=0.04)
        s.ball((0.3, -0.5, 2.27), 0.1, pink, line=0.035)
        s.ball((0.3, -0.59, 2.27), 0.045, gold, line=0)
        for x in (-1, 1):
            s.tube([(x * 0.26, 0.05, 2.38), (x * 0.48, 0.08, 2.72), (x * 0.44, 0.06, 3.02)], [0.085, 0.07, 0.015], pale, line=0.045)
            s.tube([(x * 0.44, 0.07, 2.62), (x * 0.68, 0.03, 2.78), (x * 0.74, 0.02, 2.95)], [0.06, 0.05, 0.012], pale, line=0.04)
    with s.part("armB", (-0.4, 0, 1.24)):
        s.limb((-0.4, 0, 1.2), (-0.62, -0.18, 0.94), 0.13, 0.11, cream)
        s.ball((-0.66, -0.24, 0.87), 0.12, skin)
        s.leaf((-0.42, 0.02, 1.38), 0.42, 0.18, tunic, (170, 26, 0), line=0.045)
    with s.part("armF", (0.4, 0, 1.24)):
        s.limb((0.4, 0, 1.2), (0.66, -0.34, 1.04), 0.13, 0.11, cream)
        s.leaf((0.42, 0.0, 1.38), 0.42, 0.18, tunic, (170, -26, 0), line=0.045)
        x, y = 0.76, -0.46
        s.tube([(x, y, 0.02), (x + 0.03, y, 0.8), (x - 0.02, y, 1.5), (x + 0.02, y, 2.05)], [0.06, 0.06, 0.06, 0.07], wood)
        for turn in (-1, 1):
            s.tube([(x + 0.02, y, 1.98), (x + turn * 0.27, y, 2.12), (x + turn * 0.27, y, 2.44), (x + turn * 0.05, y, 2.62)], [0.06, 0.06, 0.05, 0.012], wood, line=0.045)
        s.ball((x + 0.02, y - 0.02, 2.29), (0.15, 0.15, 0.19), seed, line=0.045)
        s.leaf((x, y - 0.03, 1.8), 0.3, 0.1, tunic, (8, 62, 0), line=0.04)
        s.ball((x, y, 1.04), 0.13, skin)


def frost_king(s, star=1):
    """Rules the cold: a white beard, a crown of ice, a fur cloak and an axe of ice."""
    armor, dark = s.mat("#3d62a8", 0.3, 0.35), s.mat("#22386b", 0.45, 0.2)
    fur, cape_mat = s.mat("#f2f7ff", 0.85), s.mat("#1f4fae", 0.7)
    skin, beard = s.mat("#f6d3bd", 0.6), s.mat("#eaf4ff", 0.55)
    ice, gem = s.mat("#a9ecff", 0.06, 0.05, 0.5), s.mat("#4fd3ff", 0.1, 0, 1.0)
    silver, grip = s.mat("#dbe6f5", 0.25, 0.6), s.mat("#4a5a7a", 0.6)

    with s.part("cloak", (0, 0.3, 1.38)):

        def cape(u, v):
            a = (u - 0.5) * 2
            wide = 0.5 + 0.44 * v
            fold = 0.05 * math.sin(u * 15) * v
            return a * wide - 0.1 * v, 0.34 + 0.42 * v - 0.16 * a * a + fold, 1.46 - 1.2 * v

        s.cloth(cape, cape_mat, nu=26)
        for i in range(9):
            x, y, z = cape(i / 8, 1)
            s.ball((x, y, z), (0.13, 0.1, 0.12), fur, line=0.045)
    for name, x in (("legB", -0.25), ("legF", 0.25)):
        with s.part(name, (x, 0, 0.66)):
            s.limb((x, 0, 0.64), (x, 0, 0.36), 0.2, 0.18, dark)
            s.lathe([(0.21, 0), (0.23, 0.05), (0.21, 0.28)], armor, (x, 0, 0.03))
            s.lathe([(0.22, 0), (0.26, 0.05), (0.22, 0.12)], fur, (x, 0, 0.3), line=0.045)
            s.ball((x, -0.14, 0.11), (0.2, 0.27, 0.13), armor)
    with s.part("armF.shoulder", (0.48, 0, 1.24)):
        s.ball((0.54, 0, 1.25), (0.26, 0.26, 0.2), armor)
        _crystal(s, (0.6, 0, 1.36), (0.5, 0, 1), 0.36, 0.1, ice, line=0.045)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.34, 0.52), (0.46, 0.62), (0.42, 0.86), (0.5, 1.12), (0.44, 1.34), (0.22, 1.44)], armor, squash=0.8, bevel=0)
        s.lathe([(0.43, 0), (0.46, 0.03), (0.46, 0.12), (0.43, 0.15)], dark, (0, 0, 0.72), squash=0.84, line=0.04)
        s.on((0, 0, 0.8), (0.45, 0.38, 1), 0, 0, (0.12, 0.1, 0.05), silver, line=0.03)
        s.plate([(-0.16, 0.0), (0.16, 0.0), (0.12, -0.42), (0, -0.52), (-0.12, -0.42)], 0.06, cape_mat, (0, -0.37, 0.74), (-6, 0, 0), line=0.045)
        for i in range(11):
            a = math.tau * i / 11
            s.ball((0.42 * math.cos(a), 0.05 + 0.36 * math.sin(a), 1.4), (0.17, 0.16, 0.13), fur, line=0.045)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, 0, 1.94), (0.56, 0.53, 0.51)
        s.ball(c, r, skin)
        s.ball((0, 0.09, 1.99), (0.61, 0.56, 0.54), beard, shape=lambda v: (v.x, max(v.y, -0.4 + 0.5 * max(0, 0.42 - v.z)), v.z))
        for i, (x, z) in enumerate([(-0.42, 1.36), (-0.22, 1.2), (0, 1.1), (0.22, 1.2), (0.42, 1.36)]):
            s.tube([(x * 1.05, -0.38 + 0.4 * abs(x), 1.72), (x, -0.52 + 0.3 * abs(x), 1.5), (x * 0.7, -0.5, z)], [0.17, 0.16, 0.015], beard, line=0.045)
        for x in (-1, 1):
            s.tube([(0, -0.57, 1.8), (x * 0.18, -0.58, 1.77), (x * 0.36, -0.5, 1.68)], [0.07, 0.085, 0.012], fur, line=0.035)
        _eyes(s, c, r, 25, 3, s.mat("#2f8cf0", 0.2), 1.0)
        for x in (-1, 1):
            s.on(c, r, x * 27, 23, (0.15, 0.045, 0.05), beard, out=0.03, roll=x * -16, line=0.03)
        s.on(c, r, 0, -5, (0.07, 0.06, 0.07), s.mat("#eeb79e", 0.6), out=0.03, line=0.03)
        s.lathe([(0.5, 0), (0.53, 0.03), (0.53, 0.12), (0.5, 0.15)], silver, (0, 0.03, 2.28), squash=0.95)
        for i in range(7):
            a = math.tau * i / 7 - math.pi / 2
            _crystal(s, (0.5 * math.cos(a), 0.03 + 0.475 * math.sin(a), 2.38), (0.28 * math.cos(a), 0.2 * math.sin(a), 1), 0.52 if i == 0 else 0.38, 0.1, ice, line=0.045)
        s.on((0, 0.03, 2.36), (0.52, 0.5, 1), 0, 0, (0.075, 0.08, 0.05), gem, line=0.035)
    with s.part("armB", (-0.48, 0, 1.24)):
        s.limb((-0.54, 0, 1.16), (-0.7, -0.14, 0.86), 0.14, 0.13, dark)
        s.ball((-0.73, -0.19, 0.77), 0.15, armor)
        s.ball((-0.54, 0, 1.25), (0.26, 0.26, 0.2), armor)
        _crystal(s, (-0.6, 0, 1.36), (-0.5, 0, 1), 0.36, 0.1, ice, line=0.045)
    with s.part("armF", (0.48, 0, 1.24)):
        s.limb((0.54, 0, 1.16), (0.72, -0.34, 0.98), 0.14, 0.13, dark)
        x, y = 0.78, -0.46
        s.limb((x - 0.06, y, 0.3), (x + 0.12, y, 2.1), 0.055, 0.055, grip)
        s.ball((x - 0.07, y, 0.26), 0.09, gem, line=0.04)
        s.lathe([(0.09, 0), (0.12, 0.04), (0.09, 0.14)], silver, (x + 0.07, y, 1.62), line=0.04)
        s.plate([(0.0, -0.18), (0.42, -0.46), (0.56, 0.0), (0.42, 0.42), (0.0, 0.18)], 0.13, ice, (x + 0.1, y, 1.86), (0, 6, 0), bevel=0.02, dome=0.05)
        _crystal(s, (x + 0.06, y, 1.86), (-1, 0, 0.1), 0.34, 0.12, ice, line=0.045)
        _crystal(s, (x + 0.12, y, 2.04), (0.1, 0, 1), 0.34, 0.09, ice, line=0.045)
        s.ball((x + 0.01, y, 0.98), 0.16, armor)


# ---- skill icons -------------------------------------------------------------
def icon_sprouts(s):
    leaf, deep = s.mat("#7be05a", 0.45, 0, 0.15), s.mat("#2f9e44", 0.55)
    seed, ink = s.mat("#e8b56a", 0.6), s.mat("#101828", 0.25)
    for x, z, k, y in ((-0.62, -0.35, 0.72, 0.25), (0.66, -0.35, 0.72, 0.25), (0, -0.3, 1.05, -0.2)):
        s.ball((x, y, z), (0.48 * k, 0.42 * k, 0.5 * k), seed, line=0.075)
        for e in (-1, 1):
            s.ball((x + e * 0.17 * k, y - 0.4 * k, z + 0.06 * k), (0.07 * k, 0.05 * k, 0.12 * k), ink, line=0)
            s.leaf((x, y, z + 0.42 * k), 0.95 * k, 0.28 * k, leaf if e > 0 else deep, (-8, e * 42, 0), line=0.075)


def icon_roots(s):
    bark, tip = s.mat("#8a5230", 0.75), s.mat("#b9793f", 0.7)
    glow = s.mat("#b8ff5a", 0.2, 0, 1.2)
    s.ball((0, 0.1, -0.05), 0.46, glow, line=0.07)
    for i in range(5):
        a = math.tau * i / 5 + 0.3
        pts = [(1.2 * math.cos(a), 0.2, 1.2 * math.sin(a)), (0.95 * math.cos(a + 0.5), -0.25, 0.95 * math.sin(a + 0.5)), (0.5 * math.cos(a + 1.1), -0.55, 0.5 * math.sin(a + 1.1)), (0.22 * math.cos(a + 1.9), -0.62, 0.22 * math.sin(a + 1.9))]
        s.tube(pts, [0.26, 0.2, 0.14, 0.015], bark if i % 2 else tip, line=0.08)


def _shield(s, body, rim, crest):
    outline = [(-0.95, 0.8), (-0.5, 0.92), (0, 1.12), (0.5, 0.92), (0.95, 0.8), (0.9, 0.0), (0.6, -0.68), (0, -1.18), (-0.6, -0.68), (-0.9, 0.0)][::-1]
    s.plate(outline, 0.3, rim, bevel=0.07, dome=0.1, line=0.09)
    s.plate([(x * 0.78, z * 0.78) for x, z in outline], 0.16, body, (0, -0.2, 0), bevel=0.04, dome=0.12, line=0.045)
    crest()


def icon_bark(s):
    wood, rim = s.mat("#a8683a", 0.75), s.mat("#5f3a1f", 0.8)
    leaf, deep = s.mat("#7be05a", 0.45, 0, 0.2), s.mat("#2f9e44", 0.55)

    def crest():
        for x, turn, k in ((0, 0, 1.0), (-0.1, -52, 0.8), (0.1, 52, 0.8)):
            s.leaf((x, -0.42, -0.42), 1.0 * k, 0.26 * k, deep if turn else leaf, (6, turn, 0), line=0.06)

    _shield(s, wood, rim, crest)


def icon_spring(s):
    water, pale = s.mat("#4fe0a0", 0.1, 0, 0.55), s.mat("#d8ffe9", 0.15, 0, 1.0)
    leaf = s.mat("#2fbf5b", 0.45, 0, 0.1)
    s.lathe([(0.02, -0.85), (0.42, -0.76), (0.66, -0.42), (0.62, -0.02), (0.36, 0.42), (0.12, 0.86), (0.01, 1.18)], water, line=0.09)
    s.ball((-0.26, -0.55, -0.15), (0.12, 0.08, 0.24), pale, (0, 18, 0), line=0)
    s.box((0.1, -0.6, -0.34), (0.16, 0.14, 0.5), pale, bevel=0.04, line=0)
    s.box((0.1, -0.6, -0.34), (0.5, 0.14, 0.16), pale, bevel=0.04, line=0)
    for x in (-1, 1):
        s.leaf((x * 0.2, -0.2, -0.95), 0.95, 0.27, leaf, (4, x * 68, 0), line=0.075)


def icon_lance(s):
    ice, pale = s.mat("#8fe6ff", 0.06, 0.05, 0.5), s.mat("#eefcff", 0.1, 0, 0.9)
    d = Vector((0.72, 0, 0.72)).normalized()
    _crystal(s, -d * 1.35, d, 2.75, 0.3, ice, line=0.09)
    _crystal(s, -d * 0.7 + Vector((0, -0.2, 0)), d, 1.7, 0.1, pale, line=0)
    for k, turn in ((-0.75, 1), (-0.75, -1), (-0.35, 1), (-0.35, -1)):
        side = Vector((-d.z, 0, d.x)) * turn
        _crystal(s, d * k, (side * 0.8 + d * 0.6), 0.62, 0.13, ice, line=0.075)


def icon_nova(s):
    ice, pale = s.mat("#7fd8ff", 0.08, 0.05, 0.6), s.mat("#f1fdff", 0.1, 0, 1.0)
    for i in range(6):
        a = math.tau * i / 6 + math.pi / 2
        d = Vector((math.cos(a), 0, math.sin(a)))
        _crystal(s, d * 0.1, d, 1.18, 0.17, ice, line=0.08)
        for t in (-1, 1):
            b = a + t * 0.85
            _crystal(s, d * 0.6, (math.cos(b), 0, math.sin(b)), 0.44, 0.1, ice, line=0.07)
    s.ball((0, -0.16, 0), 0.27, pale, line=0.07)


def icon_ice_armor(s):
    ice, rim = s.mat("#8fdcff", 0.08, 0.1, 0.4), s.mat("#dbe6f5", 0.25, 0.6)
    pale = s.mat("#f1fdff", 0.1, 0, 0.9)

    def crest():
        for i in range(6):
            a = math.tau * i / 6 + math.pi / 2
            _crystal(s, (0, -0.44, 0), (math.cos(a), 0, math.sin(a)), 0.58, 0.1, pale, line=0.05)

    _shield(s, ice, rim, crest)


def icon_turret(s):
    ice, pale = s.mat("#8fe6ff", 0.06, 0.05, 0.6), s.mat("#eefcff", 0.1, 0, 0.9)
    stone, gem = s.mat("#5b6f99", 0.6, 0.1), s.mat("#4fd3ff", 0.1, 0, 1.2)
    s.lathe([(0.85, 0), (0.9, 0.12), (0.62, 0.34), (0.5, 0.42)], stone, (0, 0, -1.2), seg=8, smooth=False, line=0.09)
    for i in range(5):
        a = math.tau * i / 5 - math.pi / 2
        _crystal(s, (0.32 * math.cos(a), 0.32 * math.sin(a), -0.82), (0.32 * math.cos(a), 0.32 * math.sin(a), 1), 1.05, 0.2, ice, line=0.08)
    _crystal(s, (0, 0, -0.75), (0, 0, 1), 2.05, 0.3, ice, line=0.09)
    s.ball((0, -0.42, -0.32), 0.22, gem, line=0.07)
    s.ball((-0.07, -0.6, -0.24), 0.06, pale, line=0)


# ---- the app's icon ----------------------------------------------------------
def portrait(width, size=768):
    """The Commander's head and shoulders, in a picture `width` metres wide."""
    stage = Stage(yaw=20, samples=48)
    heroes.commander(stage)
    stage.turn()
    for part in stage.parts.values():
        for ob in part["objects"]:
            ob.location.z -= 1.9
    return _shoot(stage, size, width)


PICTURES = {
    "skill_call_sprouts": thing(icon_sprouts, 160, 2.75),
    "skill_root_grasp": thing(icon_roots, 160, 2.85),
    "skill_bark_shield": thing(icon_bark, 160, 2.8, yaw=14),
    "skill_life_spring": thing(icon_spring, 160, 2.75, yaw=12),
    "skill_ice_lance": thing(icon_lance, 160, 2.8),
    "skill_frost_nova": thing(icon_nova, 160, 2.9, yaw=10),
    "skill_ice_armor": thing(icon_ice_armor, 160, 2.8, yaw=14),
    "skill_frost_turret": thing(icon_turret, 160, 2.85),
}
