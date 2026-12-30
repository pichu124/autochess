"""Third wave of units: two assassins, an archer and the three 4-gold legends, with the shade one of them calls."""

import math

from mathutils import Vector

from kit import aim
from recruits import _cheeks, _dagger
from squad import _crystal, _eyes

GOLD = ("#f5b820", 0.28, 0.6)


def _legs(s, x, top, thigh, boot, trim, width=0.15, foot=0.28):
    """Two plain legs in boots with a band on top."""
    for name, side in (("legB", -1), ("legF", 1)):
        with s.part(name, (side * x, 0, top)):
            s.limb((side * x, 0, top), (side * x, 0, 0.24), width, width * 0.86, thigh)
            s.ball((side * x, -0.1, 0.13), (width * 1.15, foot, 0.14), boot)
            s.lathe([(width, 0), (width * 1.22, 0.03), (width, 0.1)], trim, (side * x, 0, 0.27), line=0.035)


def _bolt(s, loc, size, mat, rot=(0, 0, 0)):
    """A flash of lightning, `size` high."""
    shape = [(0.1, 0.5), (-0.26, -0.06), (-0.04, -0.06), (-0.14, -0.5), (0.26, 0.1), (0.05, 0.1), (0.26, 0.5)]
    s.plate([(x * size, z * size) for x, z in shape], 0.07, mat, loc, rot, bevel=0.01, line=0.035)


def _arc(center, radius, start, end, steps=14, tilt=0.0):
    """Points on an upright arc; angles in degrees, 0 to the right, 90 up."""
    x, y, z = center
    turns = [math.radians(start + (end - start) * i / steps) for i in range(steps + 1)]
    return [(x + radius * math.cos(a), y + tilt * math.sin(a), z + radius * math.sin(a)) for a in turns]


def thorn_panther(s, star=1):
    fur, belly = s.mat("#2f5b3a", 0.75), s.mat("#9fd07a", 0.75)
    vest, vine = s.mat("#6b4326", 0.75), s.mat("#6fd04c", 0.6)
    thorn, eye = s.mat("#fff0c2", 0.35), s.mat("#ffd23f", 0.2, 0, 0.8)
    ink, rose = s.mat("#101828", 0.3), s.mat("#ff4f79", 0.55)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#b98a4e", 0.5)

    with s.part("tail", (0, 0.3, 0.7)):
        s.tube([(0, 0.26, 0.7), (-0.5, 0.5, 0.6), (-0.95, 0.5, 0.9), (-0.98, 0.42, 1.4), (-0.7, 0.36, 1.62)], [0.1, 0.12, 0.12, 0.11, 0.08], fur)
        for x, z, a in ((-0.72, 0.68, 200), (-1.0, 1.0, 175), (-1.02, 1.32, 150)):
            d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
            s.lathe([(0.075, 0), (0.004, 0.24)], thorn, Vector((x, 0.46, z)), aim(d), line=0.035)
        if star > 2:
            for i in range(5):
                a = math.tau * i / 5
                s.ball((-0.68 + 0.11 * math.cos(a), 0.26, 1.66 + 0.11 * math.sin(a)), (0.1, 0.06, 0.1), rose, line=0.03)
            s.ball((-0.68, 0.2, 1.66), 0.07, gold, line=0.03)
    _legs(s, 0.21, 0.52, fur, fur, vine)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.32, 0.5), (0.38, 0.62), (0.33, 0.86), (0.4, 1.12), (0.32, 1.3), (0.16, 1.4)], fur, squash=0.84)
        s.on((0, 0, 0.98), (0.36, 0.31, 0.5), 0, 0, (0.2, 0.36, 0.05), belly, line=0)
        s.lathe([(0.37, 0), (0.41, 0.03), (0.41, 0.1), (0.37, 0.13)], vest, (0, 0, 0.6), squash=0.86, line=0.04)
        s.on((0, 0, 0.67), (0.41, 0.35, 1), 0, 0, (0.09, 0.08, 0.05), trim, line=0.035)
        s.tube([(-0.34, -0.14, 1.24), (-0.05, -0.38, 1.05), (0.33, -0.2, 0.78)], [0.05, 0.05, 0.05], vine, line=0.035)
        for i, x in enumerate((-0.24, -0.08, 0.08, 0.24)):
            s.leaf((x, -0.32 + abs(x) * 0.2, 0.62), 0.32, 0.1, vine if i % 2 else vest, (164, 0, 0), line=0.04)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.02, 1.86), (0.56, 0.5, 0.46)
        s.ball(c, r, fur, shape=lambda v: (v.x * (1 + 0.1 * max(0, -v.z)), v.y, v.z))
        for x in (-1, 1):
            s.lathe([(0.21, 0), (0.19, 0.16), (0.03, 0.38)], fur, (x * 0.36, 0.05, 2.14), (0, x * 20, 0), squash=0.55)
            s.lathe([(0.13, 0), (0.11, 0.1), (0.02, 0.24)], belly, (x * 0.36, -0.05, 2.17), (0, x * 20, 0), squash=0.4, line=0)
            s.on(c, r, x * 24, 2, (0.16, 0.12, 0.05), eye, roll=x * -12, line=0.035)
            s.on(c, r, x * 22, 2, (0.045, 0.11, 0.04), ink, out=0.04, line=0)
            s.on(c, r, x * 25, 18, (0.17, 0.045, 0.05), ink, roll=x * -22, line=0)
            for k in range(2):
                s.on(c, r, x * (62 + 14 * k), 8 - 14 * k, (0.12, 0.03, 0.04), belly, roll=x * 14, line=0)
        s.ball((0, -0.47, 1.73), (0.2, 0.13, 0.12), belly, line=0.035)
        s.ball((0, -0.6, 1.79), (0.065, 0.045, 0.045), rose, line=0)
        s.lathe([(0.32, 0), (0.42, 0.05), (0.4, 0.13), (0.3, 0.18)], vine, (0, 0, 1.32), squash=0.92, line=0.045)
        # A crown of briar.
        s.lathe([(0.51, 0), (0.55, 0.03), (0.53, 0.1), (0.49, 0.12)], vest, (0, 0, 2.06), squash=0.92, line=0.04)
        for i in range(5 if star > 2 else 3):
            k = i - (2 if star > 2 else 1)
            a = math.radians(-90 + 32 * k)
            s.lathe([(0.07, 0), (0.004, 0.34 - 0.05 * abs(k))], gold if star > 2 else thorn, (0.52 * math.cos(a), 0.47 * math.sin(a), 2.12), aim((0.4 * math.cos(a), 0.4 * math.sin(a), 1)), line=0.035)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.34, 0, 1.22)):
            hand = Vector((x * 0.8, -0.5, 1.0 if x < 0 else 1.24))
            s.tube([(x * 0.34, 0, 1.22), (x * 0.64, -0.18, 1.04), hand], [0.14, 0.12, 0.12], fur)
            s.lathe([(0.12, 0), (0.15, 0.03), (0.15, 0.16), (0.12, 0.19)], vest, (x * 0.7, -0.3, hand.z - 0.06), aim((x * 0.2, -0.5, 0.2)), line=0.035)
            s.ball(hand, 0.15, fur)
            for k in (-1, 0, 1):
                root = hand + Vector((k * 0.09, -0.06, 0.08))
                s.tube([root, root + Vector((x * 0.08 + k * 0.07, -0.08, 0.22)), root + Vector((x * 0.04 + k * 0.1, -0.12, 0.5))], [0.06, 0.05, 0.004], trim if star > 1 else thorn, seg=8, line=0.04)


def steel_duelist(s, star=1):
    steel, dark = s.mat("#b9c6da", 0.28, 0.6), s.mat("#4a5b78", 0.45, 0.4)
    coat, lining = s.mat("#b3203f", 0.7), s.mat("#6d1029", 0.75)
    skin, hair = s.mat("#f2c39c", 0.6), s.mat("#2d2a3e", 0.5)
    white, blade = s.mat("#f7f2e6", 0.7), s.mat("#eef6ff", 0.12, 0.5)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else steel

    with s.part("cloak", (-0.2, 0.2, 1.4)):

        def cape(u, v):
            a = (u - 0.62) * 1.7
            return a * (0.34 + 0.5 * v) - 0.42 * v * v, 0.24 + 0.36 * v - 0.12 * a * a, 1.44 - 1.14 * v + 0.05 * math.sin(u * 14) * v

        s.cloth(cape, coat, nu=26)
    _legs(s, 0.21, 0.54, white, dark, trim)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.42, 0.46), (0.44, 0.54), (0.34, 0.84), (0.42, 1.12), (0.33, 1.32), (0.16, 1.4)], coat, squash=0.84)
        s.lathe([(0.37, 0.84), (0.45, 1.0), (0.44, 1.18), (0.3, 1.34)], steel, squash=0.86, line=0.045)
        s.on((0, 0, 1.08), (0.45, 0.4, 0.5), 0, 0, (0.09, 0.12, 0.05), trim, line=0.035)
        s.lathe([(0.35, 0), (0.39, 0.03), (0.39, 0.09), (0.35, 0.12)], dark, (0, 0, 0.74), squash=0.87, line=0.04)
        for x in (-1, 1):
            s.leaf((x * 0.24, -0.26, 0.72), 0.42, 0.16, lining, (166, x * -10, 0), line=0.04)
        for i in range(3):
            s.leaf((0, -0.34, 1.34 - i * 0.06), 0.24 - i * 0.03, 0.1, white, (150, (i - 1) * 24, 0), line=0.035)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.03, 1.84), (0.5, 0.47, 0.45)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.12 * max(0, -v.z)), v.y, v.z))
        s.ball((0, 0.1, 1.9), (0.57, 0.52, 0.47), hair, shape=lambda v: (v.x, max(v.y, -0.42 + 0.6 * max(0, 0.36 - v.z)), v.z))
        s.tube([(0.02, 0.5, 1.9), (-0.24, 0.62, 1.6), (-0.4, 0.56, 1.24)], [0.13, 0.13, 0.012], hair)
        _eyes(s, c, r, 23, -4, s.mat("#7a8cab", 0.2), 0.95, brow=hair)
        for x in (-1, 1):
            s.tube([(0, -0.52, 1.7), (x * 0.14, -0.52, 1.69), (x * 0.26, -0.46, 1.78)], [0.04, 0.04, 0.006], hair, line=0.02)
        s.lathe([(0.02, -0.12), (0.05, 0)], hair, (0, -0.46, 1.52), line=0.02)
        # A wide hat with a plume.
        s.lathe([(0.5, 0), (0.86, 0.05), (0.86, 0.1), (0.5, 0.12)], coat, (0, 0.06, 2.18), (-15, 0, 0), wave=lambda a, i: (1, 0.13 * math.cos(2 * a) * (i in (1, 2))), seg=48)
        s.lathe([(0.52, 0), (0.5, 0.2), (0.36, 0.34), (0.05, 0.38)], coat, (0, 0.09, 2.22), (-15, 0, 0))
        s.lathe([(0.53, 0), (0.55, 0.02), (0.54, 0.1), (0.52, 0.12)], trim, (0, 0.09, 2.24), (-15, 0, 0), line=0.035)
        plume = white if star < 3 else gold
        s.tube([(0.34, -0.1, 2.38), (0.2, 0.2, 2.72), (-0.3, 0.4, 2.8), (-0.72, 0.44, 2.54)], [0.05, 0.14, 0.15, 0.012], plume, line=0.05)
    with s.part("armB", (-0.36, 0, 1.24)):
        s.tube([(-0.36, 0, 1.24), (-0.68, -0.04, 1.06), (-0.52, -0.34, 0.92)], [0.15, 0.13, 0.11], coat)
        s.ball((-0.42, 0.0, 1.28), (0.2, 0.2, 0.15), steel, line=0.045)
        s.lathe([(0.12, 0), (0.18, 0.04), (0.15, 0.12)], white, (-0.56, -0.28, 0.94), aim((0.2, -0.6, -0.2)), line=0.035)
        hand = Vector((-0.5, -0.42, 0.9))
        if star > 1:
            _dagger(s, hand, (-0.7, -0.4, 0.3), blade, trim, 0.5, 0.07)
        s.ball(hand, 0.12, dark)
    with s.part("armF", (0.36, 0, 1.24)):
        s.tube([(0.36, 0, 1.2), (0.66, -0.16, 0.98), (0.84, -0.4, 1.08)], [0.15, 0.13, 0.11], coat)
        s.ball((0.42, 0.0, 1.22), (0.19, 0.19, 0.14), steel, line=0.045)
        hand, d = Vector((0.88, -0.46, 1.12)), Vector((0.42, -0.3, 0.86)).normalized()
        s.limb(hand - d * 0.18, hand + d * 0.1, 0.045, 0.045, dark, line=0.035)
        s.ball(hand - d * 0.2, 0.07, trim, line=0.035)
        s.lathe([(0.05, 0), (0.2, 0.02), (0.17, 0.1), (0.05, 0.13)], trim, hand + d * 0.1, aim(d), line=0.04)
        s.lathe([(0.075, 0), (0.06, 0.5), (0.004, 1.12)], blade, hand + d * 0.2, aim(d), seg=4, squash=0.55, smooth=False, line=0.045)
        s.ball(hand, 0.13, dark)


def crystal_archer(s, star=1):
    cloak, deep = s.mat("#2b7fb8", 0.7), s.mat("#164a78", 0.75)
    suit, skin = s.mat("#dbeeff", 0.7), s.mat("#cfe4ff", 0.6)
    hair, ice = s.mat("#f4fbff", 0.45), s.mat("#8fe6ff", 0.08, 0.05, 0.55)
    leather, gold = s.mat("#51607f", 0.7), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#c6d6ee", 0.3, 0.5)

    with s.part("cloak", (0, 0.2, 1.4)):

        def cape(u, v):
            a = (u - 0.5) * 2
            return a * (0.32 + 0.4 * v) - 0.26 * v * v, 0.26 + 0.3 * v - 0.14 * a * a, 1.44 - 1.0 * v + 0.12 * abs(math.sin(u * math.pi * 3)) * v

        s.cloth(cape, cloak, nu=26)
        for i in range(3):
            _crystal(s, (-0.24 - 0.12 * i, 0.4, 1.2 - 0.1 * i), (-0.5 - 0.1 * i, 0.1, 1), 0.7, 0.05, ice, line=0.035)
        s.limb((-0.2, 0.42, 0.72), (-0.44, 0.42, 1.24), 0.14, 0.17, leather)
    _legs(s, 0.2, 0.54, suit, deep, trim)
    with s.part("body", (0, 0, 0.55)):
        s.lathe([(0.46, 0.44), (0.47, 0.5), (0.34, 0.84), (0.37, 1.12), (0.3, 1.3), (0.16, 1.4)], cloak, squash=0.84, wave=lambda a, i: (1 + 0.06 * math.sin(a * 7) * (i < 2), 0), seg=56)
        s.lathe([(0.35, 0), (0.39, 0.03), (0.39, 0.1), (0.35, 0.13)], leather, (0, 0, 0.72), squash=0.87, line=0.04)
        s.on((0, 0, 0.78), (0.4, 0.34, 1), 0, 0, (0.09, 0.09, 0.05), trim, line=0.035)
        s.limb((0.28, -0.22, 1.24), (-0.24, -0.3, 0.8), 0.045, 0.045, leather, line=0.03)
        s.on((0, 0, 1.12), (0.37, 0.31, 1), 0, 0, (0.08, 0.1, 0.05), ice, line=0.035)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.05, 1.84), (0.48, 0.45, 0.43)
        s.ball(c, r, skin)
        s.ball((0, 0.07, 1.92), (0.6, 0.56, 0.54), cloak, shape=lambda v: (v.x, max(v.y, -0.5 + 0.55 * max(0, 0.5 - v.z)), v.z + 0.34 * max(0, v.z) ** 3))
        for x0, x1, z1 in [(-0.04, -0.42, 1.86), (0.02, 0.2, 2.06), (0.05, 0.44, 1.86)]:
            s.tube([(x0, -0.38, 2.26), ((x0 + x1) / 2, -0.52, 2.18), (x1, -0.46 + abs(x1) * 0.2, z1)], [0.09, 0.1, 0.012], hair, line=0.035)
        _eyes(s, c, r, 23, -6, s.mat("#23a6d9", 0.2), 1.0)
        s.on(c, r, 2, -30, (0.06, 0.024, 0.03), s.mat("#5b7fc4", 0.5), line=0)
        _cheeks(s, c, r, "#9fc4ff")
        for x in (-1, 1):
            s.lathe([(0.11, 0), (0.09, 0.14), (0.006, 0.4)], skin, (x * 0.48, -0.04, 1.86), (0, x * 66, 0), squash=0.5, line=0.045)
        s.lathe([(0.3, 0), (0.42, 0.06), (0.38, 0.16), (0.28, 0.2)], deep, (0, 0, 1.3), squash=0.92)
        s.plate([(0, 0.13), (-0.1, 0), (0, -0.14), (0.1, 0)], 0.07, trim, (0, -0.48, 2.36), (-24, 0, 0), bevel=0.01, line=0.035)
        if star > 2:
            for k in (-1, 0, 1):
                _crystal(s, (0.2 * k, -0.3, 2.42), (0.5 * k, 0, 1), 0.46 - 0.12 * abs(k), 0.075, ice, line=0.04)
    with s.part("armB", (-0.3, 0, 1.22)):
        s.tube([(-0.3, 0, 1.22), (-0.62, -0.16, 1.14), (-0.3, -0.56, 1.2)], [0.13, 0.12, 0.1], suit)
        # The arrow lies across, on its way to the bow.
        a, d = Vector((-0.3, -0.62, 1.22)), Vector((1, -0.16, 0.02)).normalized()
        before = len(s.parts["armB"]["objects"])
        s.limb(a, a + d * 1.0, 0.025, 0.025, trim, line=0.03)
        _crystal(s, a + d * 0.98, d, 0.3, 0.08, ice, line=0.04)
        for piece in s.parts["armB"]["objects"][before:]:
            piece["prop"] = "arrow"
        s.ball(a, 0.115, deep)
    with s.part("armF", (0.3, 0, 1.22)):
        s.tube([(0.3, 0, 1.22), (0.58, -0.28, 1.2), (0.82, -0.56, 1.22)], [0.13, 0.12, 0.11], suit)
        x, y, z = 0.86, -0.62, 1.22
        for k in (-1, 1):
            s.tube([(x, y, z), (x + 0.12, y, z + k * 0.34), (x + 0.02, y, z + k * 0.68), (x - 0.2, y, z + k * 0.98)], [0.08, 0.1, 0.08, 0.012], ice, seg=6, smooth=False, line=0.045)
            string = s.limb((x - 0.18, y, z + k * 0.94), (-0.24, y, z), 0.012, 0.012, hair, line=0.012)
            string["prop"] = "string"
            s.lathe([(0.09, 0), (0.12, 0.03), (0.09, 0.1)], trim, (x + 0.08, y, z + k * 0.28 - 0.05), line=0.035)
            if star > 1:
                _crystal(s, (x + 0.12, y, z + k * 0.44), (1, 0, k * 0.8), 0.28, 0.06, ice, line=0.035)
        s.ball((x, y, z), 0.125, deep)


def storm_titan(s, star=1):
    steel, dark = s.mat("#8296b8", 0.3, 0.55), s.mat("#33415f", 0.45, 0.45)
    plate_, glow = s.mat("#3454a4", 0.32, 0.4), s.mat("#ffe45c", 0.15, 0, 1.9)
    gold, fist = s.mat(*GOLD), s.mat("#a9bad6", 0.28, 0.6)
    trim = gold if star > 1 else fist

    with s.part("orb", (0, 0.3, 1.9)):
        # Drums of thunder behind the shoulders.
        count = {1: 3, 2: 5, 3: 7}[star]
        for i in range(count):
            a = math.radians(90 + (i - (count - 1) / 2) * (150 / max(1, count - 1)))
            at = Vector((1.12 * math.cos(a), 0.46, 1.62 + 1.0 * math.sin(a)))
            s.ball(at, (0.17, 0.1, 0.17), dark, line=0.045)
            s.ball(at + Vector((0, -0.09, 0)), (0.11, 0.05, 0.11), glow, line=0)
        s.tube(_arc((0, 0.5, 1.62), 1.1, 14, 166, tilt=0.0), [0.035] * 15, trim, steps=2, line=0.035)
    for name, x in (("legB", -0.36), ("legF", 0.36)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.64), (x, 0, 0.34), 0.24, 0.22, dark)
            s.lathe([(0.27, 0), (0.33, 0.06), (0.28, 0.36), (0.25, 0.4)], plate_, (x, 0, 0.12))
            s.box((x, -0.16, 0.12), (0.48, 0.68, 0.24), steel, bevel=0.08, taper=0.84)
            s.on((x, 0, 0.44), (0.29, 0.29, 0.2), 0, 0, (0.13, 0.12, 0.07), trim, line=0.04)
    with s.part("body", (0, 0, 0.62)):
        s.lathe([(0.44, 0.58), (0.5, 0.7), (0.46, 0.92), (0.7, 1.24), (0.72, 1.5), (0.4, 1.74)], plate_, squash=0.8)
        s.lathe([(0.48, 0), (0.54, 0.04), (0.54, 0.16), (0.48, 0.2)], trim, (0, 0, 0.72), squash=0.84, line=0.045)
        for x in (-1, 0, 1):
            s.box((x * 0.27, -0.42 + abs(x) * 0.06, 0.6), (0.25, 0.08, 0.34), steel, (6, 0, 0), bevel=0.03, taper=0.8, line=0.045)
        s.ball((0, -0.5, 1.32), (0.27, 0.14, 0.27), dark, line=0.045)
        s.ball((0, -0.58, 1.32), (0.19, 0.1, 0.19), glow, line=0)
        s.lathe([(0.24, 0), (0.28, 0.02), (0.24, 0.06)], trim, (0, -0.54, 1.32), aim((0, -1, 0)), line=0.035)
        for x in (-1, 1):
            _bolt(s, (x * 0.42, -0.5, 1.3), 0.3, glow, (0, 0, x * 26))
    with s.part("head", (0, 0, 1.7)):
        s.lathe([(0.3, 0), (0.36, 0.04), (0.3, 0.14)], dark, (0, -0.04, 1.68))
        s.ball((0, -0.06, 2.06), (0.46, 0.44, 0.42), steel)
        s.on((0, -0.06, 2.06), (0.46, 0.44, 0.42), 0, -2, (0.34, 0.16, 0.06), dark, line=0.035)
        for x in (-1, 1):
            s.on((0, -0.06, 2.06), (0.46, 0.44, 0.42), x * 19, 0, (0.1, 0.055, 0.05), glow, out=0.05, roll=x * -16, line=0)
            s.tube([(x * 0.4, 0, 2.2), (x * 0.66, 0.02, 2.32), (x * 0.62, -0.04, 2.6), (x * 0.78, -0.04, 2.8)], [0.12, 0.1, 0.08, 0.008], trim, seg=6, smooth=False)
        s.box((0, -0.46, 1.84), (0.3, 0.12, 0.16), plate_, bevel=0.04, line=0.04)
        s.box((0, -0.1, 2.44), (0.1, 0.62, 0.22), trim, (8, 0, 0), bevel=0.03, line=0.045)
        if star > 2:
            _bolt(s, (0, -0.3, 2.74), 0.5, glow)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.7, 0, 1.5)):
            s.tube([(x * 0.68, 0, 1.5), (x * 1.0, -0.1, 1.16), (x * 1.04, -0.42, 0.98 if x < 0 else 1.12)], [0.2, 0.19, 0.18], dark)
            s.ball((x * 0.82, 0, 1.6), (0.38, 0.38, 0.3), plate_)
            s.lathe([(0.35, 0), (0.4, 0.03), (0.36, 0.1)], trim, (x * 0.82, 0, 1.46), line=0.045)
            _crystal(s, (x * 0.9, -0.04, 1.82), (x * 0.45, 0, 1), 0.36, 0.09, glow, line=0.045)
            hand = Vector((x * 1.06, -0.56, 0.92 if x < 0 else 1.1))
            s.box(hand, (0.44, 0.46, 0.44), fist, (0, x * 8, 0), bevel=0.1)
            s.box(hand + Vector((0, -0.2, 0.04)), (0.46, 0.12, 0.32), trim, (0, x * 8, 0), bevel=0.04, line=0.045)
            for k in (-1, 0, 1):
                s.ball(hand + Vector((k * 0.13, -0.28, 0.05)), 0.055, glow, line=0.02)


def night_queen(s, star=1):
    gown, deep = s.mat("#4b2a8c", 0.6), s.mat("#23124a", 0.7)
    skin, hair = s.mat("#d9c6ff", 0.6), s.mat("#191232", 0.4)
    moon, glow = s.mat("#ffe9a8", 0.25, 0.1, 0.65), s.mat("#ff7af0", 0.15, 0, 1.5)
    veil, gold = s.mat("#8f5be0", 0.5), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#c7b3f5", 0.35, 0.4)

    with s.part("orb", (0, 0.4, 2.0)):
        # The crescent she wears like a halo.
        points = _arc((0, 0.5, 1.98), 0.92, -48, 228, 20)
        s.tube(points, [0.012 + 0.13 * math.sin(math.pi * i / 20) for i in range(21)], moon, steps=2)
        for i in range({1: 0, 2: 3, 3: 5}[star]):
            a = math.radians(90 + (i - (1 if star == 2 else 2)) * 38)
            _crystal(s, (1.02 * math.cos(a), 0.48, 1.98 + 1.02 * math.sin(a)), (math.cos(a), 0, math.sin(a)), 0.3, 0.07, glow, line=0.04)
    with s.part("cloak", (0, 0.2, 1.8)):
        for x in (-1, 1):
            s.tube([(x * 0.28, 0.22, 2.16), (x * 0.58, 0.34, 1.6), (x * 0.5, 0.36, 1.0), (x * 0.82, 0.3, 0.5)], [0.26, 0.27, 0.2, 0.012], hair, seg=18)
        s.tube([(0, 0.3, 2.1), (-0.1, 0.46, 1.3), (-0.2, 0.4, 0.5)], [0.3, 0.3, 0.015], hair, seg=18)
    with s.part("body", (0, 0, 0.4)):

        def hem(a, i):
            return 1 + 0.09 * math.sin(a * 8) * (i < 3), 0.1 * math.sin(a * 8) * (i < 2)

        s.lathe([(0.6, 0.2), (0.64, 0.26), (0.5, 0.6), (0.29, 0.96), (0.33, 1.18), (0.26, 1.32), (0.13, 1.42)], gown, squash=0.86, wave=hem, seg=80)
        s.lathe([(0.47, 0.08), (0.5, 0.14), (0.42, 0.46)], deep, squash=0.86, wave=hem, seg=80)
        s.lathe([(0.29, 0), (0.33, 0.03), (0.33, 0.09), (0.29, 0.12)], trim, (0, 0, 0.92), squash=0.88, line=0.04)
        s.plate([(-0.09, 0.0), (0.09, 0.0), (0.2, -0.56), (0, -0.7), (-0.2, -0.56)], 0.05, deep, (0, -0.32, 0.96), (-18, 0, 0), line=0.045)
        s.on((0, 0, 1.2), (0.33, 0.29, 1), 0, 0, (0.08, 0.1, 0.05), glow, line=0.035)
        for i in range(6):
            a = math.radians(-160 + 28 * i)
            s.leaf((0.24 * math.cos(a), 0.2 * math.sin(a), 1.32), 0.34, 0.12, deep if i % 2 else veil, (58, 0, math.degrees(a) + 90), line=0.04)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.03, 1.86), (0.5, 0.47, 0.46)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.16 * max(0, -v.z)), v.y, v.z))
        s.ball((0, 0.09, 1.94), (0.58, 0.54, 0.52), hair, shape=lambda v: (v.x, max(v.y, -0.44 + 0.6 * max(0, 0.4 - v.z)), v.z))
        for x0, x1, z1 in [(-0.03, -0.5, 1.82), (0.03, 0.5, 1.82)]:
            s.tube([(x0, -0.38, 2.36), ((x0 + x1) / 2, -0.55, 2.22), (x1, -0.36, z1)], [0.11, 0.13, 0.012], hair, line=0.04)
        _eyes(s, c, r, 24, -5, s.mat("#d13bd9", 0.2), 1.08, brow=hair)
        s.on(c, r, 2, -29, (0.07, 0.03, 0.03), s.mat("#8a1f6b", 0.4), line=0)
        s.lathe([(0.5, 0), (0.54, 0.025), (0.53, 0.09), (0.49, 0.11)], trim, (0, 0.03, 2.18), squash=0.95, line=0.04)
        for k in (-1, 0, 1):
            s.lathe([(0.09, 0), (0.05, 0.16), (0.004, 0.42 - 0.12 * abs(k))], trim, (0.24 * k, -0.42 + 0.06 * abs(k), 2.24), (-6, k * 14, 0), squash=0.6, line=0.04)
        s.ball((0, -0.5, 2.27), 0.065, glow, line=0.035)
    with s.part("armB", (-0.28, 0, 1.26)):
        s.lathe([(0.1, 0), (0.14, 0.24), (0.27, 0.56)], gown, (-0.27, 0, 1.24), aim((-0.62, -0.42, 0.06)))
        hand = Vector((-0.78, -0.42, 1.3))
        s.ball(hand, 0.11, skin)
        s.ball(hand + Vector((-0.04, -0.06, 0.32)), 0.17, deep, line=0.045)
        for x in (-1, 1):
            s.ball(hand + Vector((-0.04 + x * 0.06, -0.2, 0.34)), 0.035, glow, line=0)
    with s.part("armF", (0.28, 0, 1.26)):
        s.lathe([(0.1, 0), (0.14, 0.22), (0.24, 0.48)], gown, (0.27, 0, 1.18), aim((0.66, -0.42, 0.04)))
        x, y = 0.8, -0.44
        s.limb((x, y, 0.24), (x, y, 1.9), 0.045, 0.045, deep)
        s.lathe([(0.06, 0), (0.11, 0.04), (0.06, 0.12)], trim, (x, y, 1.8), line=0.04)
        s.tube(_arc((x, y, 2.2), 0.28, -70, 200, 16), [0.01 + 0.085 * math.sin(math.pi * i / 16) for i in range(17)], moon, steps=2, line=0.045)
        s.ball((x, y, 2.2), 0.12, glow, line=0.035)
        s.ball((x, y, 1.2), 0.12, skin)


def elder_stag(s, star=1):
    fur, chest = s.mat("#e9f3ef", 0.8), s.mat("#ffffff", 0.85)
    robe, leaf = s.mat("#2f8f7a", 0.75), s.mat("#7ed957", 0.6)
    horn, ice = s.mat("#a9764a", 0.7), s.mat("#9ff0ff", 0.08, 0.05, 0.6)
    bloom, ink = s.mat("#ffb3d9", 0.55), s.mat("#101828", 0.3)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#cfe8d8", 0.4, 0.3)
    muzzle = s.mat("#c9dcd6", 0.8)

    with s.part("cloak", (0, 0.2, 1.4)):

        def cape(u, v):
            a = (u - 0.5) * 2
            return a * (0.36 + 0.5 * v) - 0.26 * v * v, 0.26 + 0.34 * v - 0.14 * a * a, 1.48 - 1.3 * v + 0.1 * abs(math.sin(u * math.pi * 4)) * v

        s.cloth(cape, robe, nu=30)
        for i in range(7):
            a = (i - 3) / 3
            s.leaf((a * 0.4, 0.42, 1.42), 0.5, 0.17, leaf if i % 2 else robe, (150, a * -34, 0), line=0.045)
    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.5)):
            s.limb((x, 0, 0.54), (x, 0, 0.26), 0.17, 0.12, fur)
            s.lathe([(0.17, 0), (0.12, 0.2)], horn, (x, -0.06, 0.02))
            s.lathe([(0.13, 0), (0.18, 0.04), (0.13, 0.11)], chest, (x, -0.02, 0.2), line=0.035)
    with s.part("body", (0, 0, 0.5)):
        s.lathe([(0.5, 0.42), (0.53, 0.5), (0.42, 0.82), (0.46, 1.14), (0.34, 1.36), (0.18, 1.46)], robe, squash=0.86)
        s.lathe([(0.42, 0), (0.46, 0.03), (0.46, 0.1), (0.42, 0.13)], trim, (0, 0, 0.74), squash=0.88, line=0.04)
        s.plate([(-0.14, 0.0), (0.14, 0.0), (0.18, -0.44), (0, -0.56), (-0.18, -0.44)], 0.05, trim, (0, -0.4, 0.76), (-8, 0, 0), line=0.045)
        _crystal(s, (0, -0.47, 0.42), (0, 0, 1), 0.24, 0.07, ice, line=0.035)
        for i in range(7):
            a = math.radians(-160 + 23.3 * i)
            s.leaf((0.24 * math.cos(a), 0.2 * math.sin(a), 1.44), 0.5, 0.17, chest, (146, 0, math.degrees(a) + 90), line=0.045)
    with s.part("head", (0, 0, 1.46)):
        c, r = (0, -0.04, 1.86), (0.46, 0.44, 0.44)
        s.ball(c, r, fur)
        s.ball((0, -0.44, 1.7), (0.24, 0.26, 0.2), muzzle, line=0.045)
        s.ball((0, -0.69, 1.77), (0.1, 0.06, 0.07), ink, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 27, 6, (0.09, 0.12, 0.04), ink, line=0)
            s.on(c, r, x * 27 - 3, 11, (0.034, 0.04, 0.03), s.mat("#ffffff", 0.2, 0, 0.9), out=0.03, line=0)
            s.on(c, r, x * 27, 24, (0.13, 0.035, 0.05), chest, out=0.02, roll=x * -14, line=0.02)
            s.leaf((x * 0.4, 0.02, 1.98), 0.44, 0.15, fur, (-10, x * 78, 0), line=0.045)
            # Antlers, wider with every star.
            w = 1 + 0.1 * (star - 1)
            s.tube([(x * 0.2, 0, 2.2), (x * 0.4 * w, 0.04, 2.42), (x * 0.72 * w, 0.02, 2.5), (x * 0.86 * w, -0.02, 2.78)], [0.085, 0.08, 0.07, 0.012], horn, line=0.045)
            s.tube([(x * 0.38 * w, 0.04, 2.4), (x * 0.36 * w, -0.02, 2.62), (x * 0.44 * w, -0.04, 2.84)], [0.065, 0.055, 0.01], horn, line=0.045)
            s.tube([(x * 0.68 * w, 0.02, 2.48), (x * 0.96 * w, 0, 2.46), (x * 1.08 * w, 0, 2.6)], [0.06, 0.05, 0.01], horn, line=0.045)
            for px, pz, m in ((0.5, 2.5, leaf), (0.84, 2.66, bloom), (0.38, 2.68, bloom), (0.98, 2.48, leaf))[: 2 * star]:
                s.ball((x * px * w, -0.08, pz), (0.1, 0.07, 0.1), m, line=0.03)
        for k in (-1, 0, 1):
            s.tube([(0.08 * k, -0.24, 2.26), (0.13 * k, -0.42, 2.18), (0.17 * k, -0.5, 2.02)], [0.09, 0.09, 0.01], chest, line=0.035)
        if star > 2:
            _crystal(s, (0, -0.2, 2.28), (0, 0, 1), 0.44, 0.1, ice, line=0.045)
    with s.part("armB", (-0.34, 0, 1.26)):
        s.lathe([(0.12, 0), (0.16, 0.24), (0.25, 0.5)], robe, (-0.32, 0, 1.24), aim((-0.6, -0.46, -0.06)))
        hand = Vector((-0.78, -0.4, 1.18))
        s.ball(hand, 0.13, fur)
        for i in range(5):
            a = math.tau * i / 5
            s.ball(hand + Vector((-0.03 + 0.12 * math.cos(a), -0.08, 0.3 + 0.12 * math.sin(a))), (0.1, 0.06, 0.1), bloom, line=0.03)
        s.ball(hand + Vector((-0.03, -0.15, 0.3)), 0.07, ice, line=0.03)
    with s.part("armF", (0.34, 0, 1.26)):
        s.lathe([(0.12, 0), (0.16, 0.22), (0.24, 0.44)], robe, (0.32, 0, 1.16), aim((0.66, -0.42, 0.02)))
        x, y = 0.82, -0.46
        s.tube([(x, y, 0.06), (x + 0.03, y, 0.8), (x - 0.03, y, 1.4), (x, y, 1.84)], [0.06, 0.055, 0.055, 0.07], horn)
        for k in (-1, 1):
            s.tube([(x, y, 1.8), (x + k * 0.26, y, 1.94), (x + k * 0.24, y, 2.24), (x + k * 0.08, y, 2.42)], [0.065, 0.06, 0.05, 0.01], horn, line=0.045)
            s.leaf((x + k * 0.2, y - 0.02, 1.9), 0.28, 0.1, leaf, (0, k * 74, 0), line=0.04)
        _crystal(s, (x, y, 1.96), (0, 0, 1), 0.42, 0.13, ice, line=0.045)
        if star > 1:
            for z in (0.56, 1.6):
                s.lathe([(0.07, 0), (0.1, 0.03), (0.07, 0.1)], gold, (x, y, z), line=0.04)
        s.ball((x, y, 1.18), 0.13, fur)


def shade(s, star=1):
    """What the queen of the night calls: a little ghost with claws."""
    body, deep = s.mat("#5a34a8", 0.6), s.mat("#23124a", 0.7)
    eye, claw = s.mat("#ff7af0", 0.15, 0, 1.8), s.mat("#ffe9a8", 0.3, 0.1, 0.4)
    with s.part("tail", (0, 0, 0.8)):
        s.tube([(0, 0.02, 0.86), (-0.1, 0.06, 0.52), (-0.34, 0.08, 0.36), (-0.6, 0.08, 0.44)], [0.36, 0.26, 0.15, 0.012], deep, seg=18)
    with s.part("body", (0, 0, 0.9)):
        s.ball((0, 0, 1.3), (0.58, 0.52, 0.6), body, shape=lambda v: (v.x, v.y, v.z + 0.22 * max(0, v.z) ** 3))
        for x in (-1, 1):
            s.lathe([(0.17, 0), (0.12, 0.2), (0.01, 0.5)], body, (x * 0.32, 0.02, 1.72), (0, x * 26, 0), squash=0.6)
            s.on((0, 0, 1.36), (0.58, 0.52, 0.6), x * 24, 4, (0.17, 0.12, 0.05), eye, roll=x * -20, line=0.03)
        teeth = [(-0.2, 0.06), (-0.12, -0.05), (-0.05, 0.03), (0.02, -0.06), (0.1, 0.03), (0.16, -0.04), (0.22, 0.07), (0, 0.0)]
        s.plate(teeth, 0.05, eye, (0, -0.52, 1.08), (8, 0, 0), bevel=0.0, line=0)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.5, 0, 1.24)):
            hand = Vector((x * 0.92, -0.4, 1.12 if x < 0 else 1.34))
            s.tube([(x * 0.48, 0, 1.24), (x * 0.74, -0.16, 1.08), hand], [0.14, 0.12, 0.13], deep)
            for k in (-1, 0, 1):
                s.tube([hand + Vector((k * 0.07, -0.04, 0.04)), hand + Vector((x * 0.1 + k * 0.1, -0.12, 0.24)), hand + Vector((x * 0.06 + k * 0.12, -0.16, 0.42))], [0.055, 0.045, 0.004], claw, seg=8, line=0.035)
