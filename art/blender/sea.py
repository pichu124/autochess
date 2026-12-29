"""The sunken sea: its creatures, its two rulers, and what the tide leaves behind."""

import math

from mathutils import Vector

import abyss
from bastion import _spot
from effects import thing
from kit import aim
from scenery import _soil, _wrap, picture, tile


def shell_hermit(s, star=1):
    """A hermit crab under a shell it is far too proud of."""
    skin, belly = s.mat("#e2703f", 0.6), s.mat("#ffc08a", 0.7)
    shell, band = s.mat("#f3e2c4", 0.45), s.mat("#c9785c", 0.5)
    ink, white = s.mat("#2a1420", 0.3), s.mat("#fdfdff", 0.3, 0, 0.3)
    for name, k in (("legB", -1), ("legF", 1)):
        with s.part(name, (k * 0.5, 0, 0.5)):
            for i, y in enumerate((0.26, 0.0, -0.26)):
                s.tube([(k * 0.45, y, 0.5), (k * (0.86 + 0.05 * i), y * 1.3, 0.6), (k * (0.98 + 0.06 * i), y * 1.5, 0.04)], [0.13, 0.11, 0.03], skin, steps=3, line=0.06)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, -0.1, 0.62), (0.72, 0.6, 0.36), skin, line=0.08)
        # The shell winds up and to one side.
        for i, (x, z, r) in enumerate([(0, 1.12, 0.78), (0.14, 1.64, 0.58), (0.24, 2.02, 0.41), (0.3, 2.3, 0.26), (0.33, 2.48, 0.13)]):
            s.ball((x, 0.18, z), (r, r * 0.86, r * 0.66), band if i % 2 else shell, (0, 10, 0), line=0.085 - 0.01 * i)
    with s.part("head", (0, -0.5, 0.8)):
        s.ball((0, -0.5, 0.74), (0.42, 0.3, 0.28), belly, line=0.07)
        for x in (-1, 1):
            s.limb((x * 0.2, -0.56, 0.86), (x * 0.26, -0.72, 1.14), 0.065, 0.065, skin, line=0.045)
            s.ball((x * 0.27, -0.76, 1.24), 0.17, white, line=0.055)
            s.ball((x * 0.25, -0.91, 1.23), (0.085, 0.05, 0.11), ink, line=0)
            s.ball((x * 0.28, -0.78, 1.38), (0.18, 0.14, 0.06), skin, (0, x * 20, 0), line=0.04)
            s.tube([(x * 0.1, -0.72, 0.82), (x * 0.3, -0.98, 0.98), (x * 0.52, -0.96, 0.86)], [0.035, 0.03, 0.01], skin, line=0.03)
        s.tube([(-0.15, -0.78, 0.66), (0, -0.81, 0.61), (0.15, -0.78, 0.66)], [0.02, 0.03, 0.02], ink, line=0)
    for name, k, big in (("armB", -1, 0.84), ("armF", 1, 1.2)):
        with s.part(name, (k * 0.6, -0.3, 0.7)):
            s.limb((k * 0.6, -0.34, 0.7), (k * 0.96, -0.6, 0.82), 0.15, 0.15, skin)
            c = Vector((k * 1.04, -0.78, 1.0))
            s.ball(c, (0.34 * big, 0.26 * big, 0.34 * big), skin, (0, k * 14, 0), line=0.08)
            s.tube([c + Vector((k * 0.18, 0, 0.16)) * big, c + Vector((k * 0.3, -0.04, 0.46)) * big, c + Vector((k * 0.02, -0.08, 0.7)) * big], [0.17 * big, 0.14 * big, 0.02], belly, line=0.06)
            s.tube([c + Vector((k * -0.16, 0, 0.18)) * big, c + Vector((k * -0.25, -0.04, 0.4)) * big, c + Vector((k * -0.06, -0.08, 0.58)) * big], [0.12 * big, 0.1 * big, 0.02], belly, line=0.055)


def reef_shark(s, star=1):
    """Walks when the tide is out, and is in a bad mood about it."""
    hide, deep = s.mat("#4a8fbd", 0.5), s.mat("#2f6c98", 0.55)
    belly, gum = s.mat("#eaf6fb", 0.6), s.mat("#8f2f45", 0.6)
    tooth, ink = s.mat("#ffffff", 0.3, 0, 0.3), s.mat("#0e1c2e", 0.35)
    eye, gold = s.mat("#ffe066", 0.2, 0, 1.0), s.mat("#e8b440", 0.3, 0.6)
    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.6)):
            s.limb((x, 0, 0.64), (x * 1.1, -0.03, 0.26), 0.17, 0.14, hide)
            s.ball((x * 1.2, -0.16, 0.12), (0.22, 0.32, 0.12), deep, line=0.065)
    with s.part("tail", (0, 0.3, 0.8)):
        s.tube([(0, 0.3, 0.8), (-0.36, 0.5, 0.7), (-0.72, 0.5, 0.96)], [0.27, 0.18, 0.09], hide)
        s.plate([(0, 0), (0.24, 0.12), (0.16, 0.36), (-0.12, 0.66), (-0.08, 0.26), (-0.42, 0.06), (-0.4, -0.12)], 0.1, deep, (-0.74, 0.46, 0.94), line=0.06)
    with s.part("body", (0, 0, 0.7)):
        s.ball((0, 0, 1.0), (0.5, 0.46, 0.56), hide, line=0.085)
        s.ball((0, -0.17, 0.95), (0.36, 0.34, 0.46), belly, line=0)
        s.tube([(-0.48, -0.1, 1.3), (0, -0.52, 1.1), (0.44, -0.24, 0.78)], [0.055, 0.06, 0.05], gold, line=0.045)
        s.plate([(-0.02, 0), (0.42, 0), (0.12, 0.3), (-0.22, 0.6)], 0.12, deep, (0.1, 0.42, 1.2), (0, 0, 60), line=0.06)
    with s.part("jaw", (0, -0.3, 1.5)):
        s.ball((0, -0.34, 1.46), (0.42, 0.42, 0.2), belly, line=0.075)
        s.ball((0, -0.42, 1.55), (0.34, 0.36, 0.13), gum, line=0)
        for i in range(7):
            a = math.radians(-66 + 22 * i)
            s.lathe([(0.055, 0), (0.004, 0.17)], tooth, (0.36 * math.sin(a), -0.38 - 0.35 * math.cos(a), 1.54), seg=6, line=0.025)
    with s.part("head", (0, -0.1, 1.6)):
        c, r = (0, -0.14, 1.88), (0.52, 0.58, 0.42)
        s.ball(c, r, hide, shape=lambda v: (v.x * (1 - 0.25 * max(0, -v.y)), v.y, v.z + 0.16 * max(0, -v.y) if v.z < 0 else v.z), line=0.09)
        s.plate([(-0.24, 0), (0.24, 0), (0.12, 0.34), (-0.16, 0.66)], 0.14, deep, (-0.02, 0.1, 2.16), (0, 0, 28), line=0.065)
        for x in (-1, 1):
            s.on(c, r, x * 38, 14, (0.14, 0.1, 0.05), eye, roll=x * -18, line=0.04)
            s.on(c, r, x * 35, 13, (0.05, 0.085, 0.04), ink, out=0.045, line=0)
            s.on(c, r, x * 40, 33, (0.22, 0.06, 0.07), deep, out=0.03, roll=x * -26, line=0.035)
            s.on(c, r, x * 12, 2, (0.03, 0.045, 0.03), ink, out=0.01, line=0)
        for i in range(7):
            a = math.radians(-60 + 20 * i)
            s.lathe([(0.055, 0), (0.004, 0.18)], tooth, (0.4 * math.sin(a), -0.24 - 0.42 * math.cos(a), 1.76), (180, 0, 0), seg=6, line=0.025)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.46, 0, 1.24)):
            s.ball((k * 0.5, 0, 1.22), (0.17, 0.17, 0.17), hide, line=0.06)
            s.leaf((k * 0.5, -0.04, 1.26), 0.8, 0.22, deep, (14, k * 158, 0), line=0.06)


def _suckers(s, points, mat, r):
    for i, p in enumerate(points):
        k = r * (1 - 0.55 * i / len(points))
        s.ball(p, (k, k * 0.6, k), mat, line=0.025)


def kraken(s, star=1):
    """Has dragged every lantern of the coast into the deep, because it is dark down there."""
    skin, deep = s.mat("#c2406c", 0.4), s.mat("#8f2756", 0.45)
    pale, spot = s.mat("#ffc2b5", 0.55), s.mat("#ff7f8f", 0.45)
    gold, lamp = s.mat("#e8b440", 0.28, 0.65), s.mat("#ffcf4a", 0.15, 0, 0.9)
    eye, ink = s.mat("#ffe95c", 0.15, 0, 1.6), s.mat("#260a20", 0.4)
    with s.part("tail", (0, 0.3, 0.7)):
        for x in (-1, 1):
            s.tube([(x * 0.3, 0.35, 0.7), (x * 1.0, 0.5, 0.42), (x * 1.42, 0.46, 0.86), (x * 1.24, 0.4, 1.3)], [0.24, 0.2, 0.14, 0.03], deep, line=0.08)
    for name, k in (("legB", -1), ("legF", 1)):
        with s.part(name, (k * 0.35, 0, 0.7)):
            s.tube([(k * 0.36, -0.1, 0.72), (k * 0.84, -0.3, 0.26), (k * 1.24, -0.34, 0.2), (k * 1.36, -0.34, 0.52)], [0.27, 0.23, 0.15, 0.03], skin, line=0.085)
            _suckers(s, [(k * (0.74 + 0.15 * i), -0.5 + 0.02 * i, 0.3 - 0.03 * i) for i in range(4)], pale, 0.09)
            s.tube([(k * 0.16, -0.3, 0.7), (k * 0.36, -0.6, 0.24), (k * 0.62, -0.74, 0.14), (k * 0.78, -0.7, 0.34)], [0.25, 0.2, 0.13, 0.03], skin, line=0.08)
            _suckers(s, [(k * (0.3 + 0.12 * i), -0.79 - 0.03 * i, 0.27 - 0.05 * i) for i in range(3)], pale, 0.08)
    with s.part("body", (0, 0, 0.8)):
        s.ball((0, 0, 0.98), (0.68, 0.58, 0.46), skin, line=0.09)
        s.lathe([(0.56, 0), (0.62, 0.05), (0.6, 0.15), (0.54, 0.2)], gold, (0, 0, 1.2), squash=0.88, line=0.055)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, 0.02, 2.0), (0.86, 0.74, 0.82)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 + 0.1 * v.z), v.y, v.z * (1.12 if v.z > 0 else 0.9)), line=0.1)
        for az, el, k in ((-38, 48, 0.17), (12, 62, 0.21), (46, 40, 0.13), (-8, 38, 0.1), (62, 12, 0.1), (-64, 18, 0.12)):
            s.on(c, r, az, el, (k, k, 0.05), spot, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 26, -6, (0.23, 0.2, 0.09), eye, roll=x * -10, line=0.055)
            s.on(c, r, x * 24, -7, (0.14, 0.05, 0.05), ink, out=0.09, line=0)
            s.on(c, r, x * 27, 14, (0.32, 0.1, 0.13), deep, out=0.05, roll=x * -22, line=0.05)
        s.tube([(-0.2, -0.7, 1.5), (0, -0.74, 1.44), (0.2, -0.7, 1.5)], [0.02, 0.045, 0.02], ink, line=0)
        s.lathe([(0.42, 0), (0.46, 0.05), (0.44, 0.17), (0.4, 0.2)], gold, (0, 0, 2.76), squash=0.9, line=0.055)
        for i in range(5):
            a = math.radians(-72 + 36 * i)
            s.lathe([(0.09, 0), (0.06, 0.16), (0.004, 0.42 - 0.08 * abs(i - 2))], gold if i % 2 else lamp, (0.42 * math.sin(a), -0.38 * math.cos(a), 2.88), aim((math.sin(a) * 0.4, -0.1, 1)), seg=8, line=0.045)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.55, -0.1, 1.2)):
            high = 2.25 if k > 0 else 1.7
            s.tube([(k * 0.5, -0.12, 1.12), (k * 1.04, -0.4, 1.0), (k * 1.36, -0.46, (1 + high) / 2), (k * 1.2, -0.48, high)], [0.26, 0.21, 0.16, 0.07], skin, line=0.085)
            _suckers(s, [(k * (0.86 + 0.13 * i), -0.6 - 0.01 * i, 0.98 + 0.07 * i * i) for i in range(4)], pale, 0.085)
            # A stolen lantern in each arm.
            x, z = k * 1.2, high - 0.5
            s.tube([(k * 1.2, -0.5, high), (x, -0.62, high - 0.12), (x, -0.62, z + 0.28)], [0.03, 0.03, 0.03], gold, line=0.03)
            s.ball((x, -0.62, z), (0.17, 0.17, 0.21), lamp, line=0.045)
            s.lathe([(0.17, 0), (0.11, 0.1), (0.01, 0.17)], gold, (x, -0.62, z + 0.14), seg=12, line=0.04)
            s.lathe([(0.1, 0), (0.17, 0.08)], gold, (x, -0.62, z - 0.24), seg=12, line=0.04)


def moon_jelly(s, star=1):
    """The moon's reflection, which stayed in the water and grew up there."""
    bell, rim = s.mat("#8b7cff", 0.2, 0, 0.45), s.mat("#c9bcff", 0.25, 0, 0.6)
    glow, pearl = s.mat("#f7f0ff", 0.1, 0, 2.0), s.mat("#fff6e0", 0.12, 0.1, 1.2)
    silk, thin = s.mat("#ff9fdc", 0.35, 0, 0.5), s.mat("#7fe9ff", 0.2, 0, 0.9)
    ink, gold = s.mat("#231a55", 0.4), s.mat("#ffd76a", 0.25, 0.6)
    with s.part("tail", (0, 0.15, 1.3)):
        for i in range(5):
            x = (i - 2) * 0.3
            s.tube([(x, 0.2, 1.4), (x * 1.3 + 0.1, 0.25, 0.95), (x * 1.2 - 0.12, 0.2, 0.5), (x * 1.5 + 0.05, 0.2, 0.08 + 0.1 * (i % 2))], [0.07, 0.06, 0.05, 0.015], thin, line=0.045)
    with s.part("body", (0, 0, 1.3)):
        for i in range(4):
            x = (i - 1.5) * 0.26
            s.tube([(x, -0.1, 1.45), (x * 1.2 - 0.12, -0.2, 1.1), (x * 1.1 + 0.14, -0.2, 0.75), (x * 1.3, -0.16, 0.36)], [0.17, 0.15, 0.11, 0.02], silk, line=0.06)
    with s.part("head", (0, 0, 1.6)):
        c, r = (0, 0, 1.92), (0.98, 0.84, 0.88)
        s.ball(c, r, bell, shape=lambda v: (v.x, v.y, v.z if v.z > -0.25 else -0.25), line=0.1)
        s.lathe([(0.86, -0.06), (1.0, 0.02), (1.0, 0.16), (0.92, 0.24)], rim, (0, 0, 1.66), squash=0.86, wave=lambda a, i: (1 + 0.035 * math.cos(a * 12), 0.05 * math.cos(a * 12) if i < 2 else 0), seg=72, line=0.075)
        for az, el, k in ((-46, 40, 0.13), (48, 46, 0.16), (-14, 66, 0.12), (22, 74, 0.09)):
            s.on(c, r, az, el, (k, k, 0.05), rim, line=0)
        # The moon on its brow.
        moon = [(0.3 * math.cos(math.radians(t)), 0.3 * math.sin(math.radians(t))) for t in range(-140, 141, 20)] + [(0.13 + 0.24 * math.cos(math.radians(t)), 0.24 * math.sin(math.radians(t))) for t in range(120, -121, -20)]
        s.plate([(x, z) for x, z in moon], 0.08, glow, (0, -0.72, 2.42), (-36, -70, 0), line=0.045)
        for x in (-1, 1):
            s.on(c, r, x * 21, 4, (0.13, 0.17, 0.06), ink, line=0.03)
            s.on(c, r, x * 21 - 3, 8, (0.05, 0.06, 0.03), glow, out=0.055, line=0)
            s.on(c, r, x * 40, -4, (0.11, 0.06, 0.03), silk, line=0)
        s.tube([(-0.09, -0.86, 1.86), (0, -0.88, 1.82), (0.09, -0.86, 1.86)], [0.015, 0.03, 0.015], ink, line=0)
        for i in range(7):
            a = math.radians(-72 + 24 * i)
            s.ball((0.95 * math.sin(a), -0.82 * math.cos(a), 1.62), 0.085, pearl, line=0.035)
        s.lathe([(0.02, 0), (0.16, 0.1), (0.1, 0.3), (0.004, 0.5)], gold, (0, 0, 2.76), seg=6, smooth=False, line=0.05)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.7, -0.1, 1.6)):
            up = 0.5 if k > 0 else 0.1
            s.tube([(k * 0.66, -0.2, 1.55), (k * 1.06, -0.36, 1.2), (k * 1.32, -0.42, 1.4 + up / 2), (k * 1.24, -0.44, 1.66 + up)], [0.12, 0.11, 0.08, 0.04], silk, line=0.06)
            s.ball((k * 1.24, -0.46, 1.8 + up), 0.15, pearl, line=0.045)


# ---- props -------------------------------------------------------------------
def _coral(s, rng):
    red, tip = s.mat("#e2566d", 0.75), s.mat("#ff9c8f", 0.7)
    s.rock((0, 0.1, 0.14), (0.7, 0.55, 0.26), s.mat("#7d8b8f", 0.95), seed=3, detail=2)
    for x, lean, h in ((0, 0.05, 2.5), (-0.34, -0.5, 1.9), (0.36, 0.5, 2.0)):
        top = Vector((x + lean, 0, h))
        s.tube([(x * 0.5, 0, 0.2), (x + lean * 0.2, 0, h * 0.45), top], [0.23, 0.18, 0.1], red)
        s.ball(top, 0.14, tip)
        for k in (-1, 1):
            at = Vector((x + lean * 0.35, 0, h * (0.5 + 0.1 * k)))
            end = at + Vector((k * 0.42, -0.1, 0.5))
            s.tube([at, at + Vector((k * 0.3, -0.05, 0.12)), end], [0.13, 0.11, 0.08], red)
            s.ball(end, 0.11, tip)


def _fan(s, rng):
    violet, vein = s.mat("#8a63c9", 0.8), s.mat("#c79cf0", 0.7)
    s.rock((0, 0.1, 0.1), (0.5, 0.42, 0.2), s.mat("#7d8b8f", 0.95), seed=8, detail=2)
    pts = [(0.12, 0.1)] + [((1.02 + 0.07 * (i % 2)) * math.sin(math.radians(a)), 0.55 + (1.35 + 0.1 * (i % 2)) * math.cos(math.radians(a))) for i, a in enumerate(range(105, -106, -15))] + [(-0.12, 0.1)]
    s.plate(pts, 0.14, violet, (0, 0, 0.1))
    for i in range(7):
        a = math.radians(-78 + 26 * i)
        s.tube([(0, -0.1, 0.25), (0.45 * math.sin(a), -0.13, 0.65 + 0.4 * math.cos(a)), (0.88 * math.sin(a), -0.12, 0.65 + 1.12 * math.cos(a))], [0.07, 0.05, 0.03], vein, line=0)


def _kelp(s, rng):
    for i in range(7):
        x = (i - 3) * 0.2
        h = 1.5 + 1.1 * math.sin(math.pi * (i + 0.7) / 7) + 0.14 * (i % 2)
        w = 0.24 * (-1) ** i
        s.tube([(x * 0.7, 0.08 * (i % 3), 0), (x + w, 0, h * 0.35), (x - w * 0.8, 0, h * 0.7), (x + w * 0.6, 0, h)], [0.08, 0.11, 0.09, 0.02], s.mat(["#2f8f6a", "#43ab78", "#267a5f"][i % 3], 0.8), line=0.05)


def _clam(s, rng):
    shell, inner = s.mat("#e9d2dc", 0.5), s.mat("#c98aa8", 0.6)
    ribs = lambda a, i: (1 + 0.05 * math.cos(a * 14), 0)
    s.lathe([(0.02, 0), (0.7, 0.12), (0.98, 0.42)], shell, (0, -0.1, 0), squash=0.8, wave=ribs, seg=90)
    s.ball((0, -0.12, 0.38), (0.84, 0.64, 0.14), inner, line=0)
    s.lathe([(0.98, 0), (0.72, 0.34), (0.02, 0.5)], shell, (0, 0.62, 0.86), (-62, 0, 0), squash=0.8, wave=ribs, seg=90)
    s.ball((0, -0.24, 0.6), 0.27, s.mat("#fff8ea", 0.1, 0.1, 1.5))


def _anchor(s, rng):
    iron, rust = s.mat("#5f7280", 0.6, 0.4), s.mat("#8f6a55", 0.85)
    s.ball((0, 0.1, 0.06), (0.95, 0.5, 0.16), s.mat("#d9c391", 0.95))
    with_tilt = (0, 16, 0)
    s.lathe([(0.12, 0), (0.1, 1.9)], iron, (-0.1, 0, 0.2), with_tilt)
    s.limb((-0.02, 0, 1.78), (0.84, 0, 1.54), 0.09, 0.09, rust)
    s.limb((0.4, 0, 1.66), (-0.12, 0, 1.82), 0.09, 0.09, rust)
    s.tube([(0.47 + 0.2 * math.cos(t), 0, 2.24 + 0.2 * math.sin(t)) for t in [math.tau * i / 10 for i in range(11)]], [0.06] * 11, iron, steps=2)
    s.tube([(-0.95, 0, 0.86), (-0.66, 0, 0.34), (-0.1, 0, 0.2), (0.44, 0, 0.12), (0.8, 0, 0.42)], [0.05, 0.13, 0.15, 0.13, 0.05], iron)


def _wreck(s, rng):
    """The ribs of a boat that did not mind the tide."""
    wood, dark = s.mat("#8a6547", 0.9), s.mat("#64472f", 0.95)
    s.ball((0, 0.2, 0.04), (1.3, 0.6, 0.18), s.mat("#d9c391", 0.95))
    s.tube([(-1.15, 0.2, 0.9), (-0.8, 0.2, 0.24), (0, 0.2, 0.12), (0.8, 0.2, 0.24), (1.2, 0.2, 1.3)], [0.09, 0.13, 0.14, 0.13, 0.08], dark)
    for i in range(5):
        x = -0.7 + 0.36 * i
        s.tube([(x, 0.2, 0.2), (x - 0.02, -0.34, 0.5), (x, -0.3, 1.05 + 0.12 * (i % 2))], [0.09, 0.08, 0.05], wood)
        s.tube([(x, 0.2, 0.2), (x + 0.02, 0.72, 0.6), (x, 0.7, 1.25 - 0.12 * (i % 2))], [0.09, 0.08, 0.05], dark)
    s.box((-0.1, -0.44, 0.62), (1.35, 0.08, 0.2), wood, (0, 3, 0), bevel=0.03)


def _rock(s, rng):
    for i, (x, y, z, r) in enumerate([(-0.3, 0, 0.42, 0.62), (0.5, 0.1, 0.3, 0.44), (0.16, -0.5, 0.18, 0.28)]):
        s.rock((x, y, z), (r, r * 0.9, r * 0.8), s.mat(["#7f9095", "#6d7e85", "#8fa0a3"][i], 0.85), seed=i + 40, rough=0.3, detail=2)
    s.ball((-0.36, -0.2, 0.86), (0.36, 0.28, 0.12), s.mat("#4fae8e", 0.9))
    for x, z in ((0.5, 0.62), (0.32, 0.56), (0.62, 0.46)):
        s.lathe([(0.1, 0), (0.05, 0.12)], s.mat("#f2ead8", 0.8), (x, -0.24, z), aim((0.2, -0.7, 0.8)), seg=10, line=0.03)


def _grass(s, rng):
    for i in range(9):
        x = (i - 4) * 0.19
        s.leaf((x * 0.6, rng.uniform(-0.2, 0.2), 0), rng.uniform(0.6, 1.2), 0.1, s.mat(rng.choice(["#3c9b7d", "#52b48f", "#2f866f"]), 0.9), (0, x * 32, 0))


def _starfish(s, rng):
    pts = []
    for i in range(10):
        a, r = math.tau * i / 10, 0.95 if i % 2 == 0 else 0.4
        pts.append((r * math.sin(-a), r * math.cos(a)))
    s.plate(pts, 0.2, s.mat("#ff9a4d", 0.8), (0, 0, 0.9), (-28, 12, 0), bevel=0.1, dome=0.12)
    for i in range(5):
        a = math.tau * i / 5
        s.ball((0.42 * math.sin(a), -0.22, 0.9 + 0.38 * math.cos(a)), 0.07, s.mat("#ffd9a8", 0.7), line=0)


PROPS = {
    "prop_sea_coral": picture(_coral),
    "prop_sea_fan": picture(_fan),
    "prop_sea_kelp": picture(_kelp),
    "prop_sea_wreck": picture(_wreck),
    "prop_sea_anchor": picture(_anchor, 192),
    "prop_sea_clam": picture(_clam, 192),
    "prop_sea_rock": picture(_rock, 192),
    "prop_sea_grass": picture(_grass, 128),
    "prop_sea_starfish": picture(_starfish, 128),
}


# ---- ground ------------------------------------------------------------------
def _sand(s, rng):
    z = _soil(s, s.mat("#cdb98a", 0.95), 0.1)
    for i in range(46):
        x, y = _spot(rng)
        r = rng.uniform(0.2, 0.6)
        for px, py in _wrap(x, y, 0.8):
            s.ball((px, py, z(px, py) - 0.05), (r, r * 0.5, 0.09), s.mat(rng.choice(["#d6c497", "#c3ae7e"]), 0.95), (0, 0, i * 7), line=0)
    for i in range(60):
        x, y = _spot(rng)
        for px, py in _wrap(x, y, 0.2):
            s.ball((px, py, z(px, py) + 0.02), (0.05, 0.04, 0.03), s.mat(["#f7ecd8", "#e8a58f", "#9fb7b2", "#b59b6c"][i % 4], 0.8), line=0)


def _shell_path(s, rng):
    z = _soil(s, s.mat("#9c8a66", 0.95), 0.05)
    for i in range(170):
        x, y = _spot(rng)
        r = rng.uniform(0.1, 0.24)
        for px, py in _wrap(x, y, 0.4):
            s.ball((px, py, z(px, py)), (r, r * 0.8, 0.08), s.mat(["#e9dcc0", "#d3c19a", "#c9ab94", "#bcb9a6"][i % 4], 0.85), (0, 0, i * 37), line=0)


def _sea_bed(s, rng):
    """Wet sand with ripples, and puddles the tide forgot."""
    k = math.tau / 8
    size = 10

    def surface(u, v):
        x, y = (u - 0.5) * size, (v - 0.5) * size
        return x, y, 0.045 * math.sin(k * 7 * y + 1.1 * math.sin(k * x) + 0.6 * math.sin(k * 2 * x))

    s.cloth(surface, s.mat("#8c8768", 0.5), nu=150, nv=150, thick=0, line=0)
    for i in range(13):
        x, y = _spot(rng)
        r = rng.uniform(0.3, 0.75)
        for px, py in _wrap(x, y, 1.0):
            s.ball((px, py, 0.02), (r, r * 0.55, 0.05), s.mat("#6fa8a6", 0.08, 0.1, 0.05), (0, 0, i * 17), line=0)
    for i in range(24):
        x, y = _spot(rng)
        for px, py in _wrap(x, y, 0.2):
            s.ball((px, py, 0.05), (0.07, 0.05, 0.05), s.mat(["#e3b7a0", "#3f8f78", "#d9d2ba"][i % 3], 0.8), line=0)


def _water(s, rng):
    _soil(s, s.mat("#1f8fa6", 0.15, 0, 0.12), 0.06)
    for i in range(46):
        x, y = _spot(rng)
        w, bend = rng.uniform(0.35, 0.8), rng.uniform(0.05, 0.16)
        pts = [(x + w * t, y + bend * math.cos(t * math.pi * 0.9)) for t in (-1, -0.5, 0, 0.5, 1)]
        for dx in (-8, 0, 8):
            for dy in (-8, 0, 8):
                s.tube([(px + dx, py + dy, 0.09) for px, py in pts], [0.005, 0.028, 0.04, 0.028, 0.005], s.mat(["#7fd9e0", "#4db9c9"][i % 2], 0.3, 0, 0.35), steps=2, line=0)


GROUND = {"ground_sea": tile(_sand), "ground_sea_path": tile(_shell_path), "ground_sea_bed": tile(_sea_bed), "ground_water": tile(_water)}


# ---- the prize of the hidden boss ---------------------------------------------
def _pearl(s):
    shell, inner = s.mat("#8b7cff", 0.35), s.mat("#ffd3ec", 0.5)
    ribs = lambda a, i: (1 + 0.05 * math.cos(a * 12), 0)
    s.lathe([(0.02, -0.12), (0.7, -0.02), (0.98, 0.24)], shell, (0, 0.1, -0.1), (70, 0, 0), wave=ribs, seg=90, line=0.09)
    s.lathe([(0.02, 0), (0.6, 0.06), (0.84, 0.2)], inner, (0, 0.0, -0.1), (70, 0, 0), wave=ribs, seg=90, line=0)
    s.ball((0, -0.34, -0.06), 0.47, s.mat("#f3e6f5", 0.08, 0.1, 0.12), line=0.08)
    s.ball((-0.16, -0.74, 0.14), (0.11, 0.05, 0.08), s.mat("#ffffff", 0.1, 0, 2), line=0)


ITEMS = {"item_moon_pearl": thing(_pearl, 128, 2.75)}
