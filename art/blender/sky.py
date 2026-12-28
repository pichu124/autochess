"""The city above the clouds: its creatures, its king and what grows on the islands."""

import math

from mathutils import Vector

from bastion import _spot
from effects import thing
from kit import aim
from recruits import _cheeks
from scenery import _slab, _soil, _wrap, picture, tile
from squad import _crystal, _eyes


def cloud_ram(s, star=1):
    """A stubborn ram that carries a cloud for wool."""
    wool, shade = s.mat("#f4f8ff", 0.95), s.mat("#c4d6f2", 0.95)
    face, hoof = s.mat("#7a6a8f", 0.7), s.mat("#4a3e63", 0.6)
    horn, gold = s.mat("#f0c768", 0.35, 0.35), s.mat("#ffd24a", 0.25, 0.5, 0.3)
    for name, x, y in (("legB", -0.42, 0.15), ("legF", 0.42, 0.15)):
        with s.part(name, (x, y, 0.6)):
            s.limb((x, y, 0.66), (x, y - 0.03, 0.26), 0.15, 0.13, face)
            s.lathe([(0.17, 0), (0.18, 0.05), (0.14, 0.2)], hoof, (x, y - 0.05, 0.03))
    with s.part("body", (0, 0, 0.6)):
        puffs = [(0, 0.1, 1.05, 0.66), (-0.52, 0.08, 1.0, 0.42), (0.52, 0.08, 1.0, 0.42), (-0.34, 0.1, 1.5, 0.4), (0.36, 0.1, 1.5, 0.4), (0, 0.12, 1.68, 0.42), (-0.4, -0.22, 0.76, 0.3), (0.4, -0.22, 0.76, 0.3), (0, -0.32, 0.72, 0.32)]
        for i, (x, y, z, r) in enumerate(puffs):
            s.ball((x, y, z), (r, r * 0.86, r * 0.9), shade if i in (6, 7, 8) else wool, line=0.085)
        s.tube([(-0.36, -0.52, 1.0), (0, -0.66, 0.82), (0.36, -0.52, 1.0)], [0.05, 0.055, 0.05], hoof, line=0.045)
        s.lathe([(0.02, -0.16), (0.15, -0.1), (0.12, 0.08), (0.05, 0.13)], gold, (0, -0.72, 0.76), line=0.045)
    with s.part("head", (0, -0.2, 1.3)):
        c, r = (0, -0.48, 1.42), (0.4, 0.38, 0.42)
        s.ball(c, r, face, shape=lambda v: (v.x * (1 - 0.18 * max(0, -v.z)), v.y, v.z), line=0.085)
        for x in (-1, 1):
            curl = [(x * (0.3 + 0.3 * math.sin(t * 4.4) * (1 - 0.25 * t) + 0.16 * t), -0.36 - 0.18 * t, 1.6 + 0.34 * math.cos(t * 4.4) * (1 - 0.35 * t) - 0.12) for t in [i / 9 for i in range(10)]]
            s.tube(curl, [0.17 - 0.0155 * i for i in range(10)], horn, line=0.065)
            s.leaf((x * 0.36, -0.42, 1.44), 0.34, 0.16, face, (0, x * 112, 0), line=0.05)
            s.on(c, r, x * 24, 6, (0.11, 0.13, 0.05), wool, roll=x * -8, line=0.035)
            s.on(c, r, x * 22, 5, (0.055, 0.08, 0.04), hoof, out=0.045, line=0)
            s.on(c, r, x * 24, 24, (0.16, 0.05, 0.06), hoof, out=0.02, roll=x * -24, line=0)
            s.on(c, r, x * 9, -27, (0.03, 0.04, 0.03), hoof, out=0.02, line=0)
        for x, z, k in ((0, 1.86, 0.25), (-0.2, 1.78, 0.18), (0.2, 1.78, 0.18)):
            s.ball((x, -0.5, z), (k, k * 0.9, k * 0.85), wool, line=0.06)


def wind_hawk(s, star=1):
    """Rides the gusts and throws feathers as sharp as knives."""
    down, wing = s.mat("#2f9fc4", 0.75), s.mat("#1c6f97", 0.75)
    belly, tip = s.mat("#eafcff", 0.8), s.mat("#ffd24a", 0.5)
    beak, ink = s.mat("#ff9d2e", 0.4), s.mat("#0f2233", 0.35)
    eye, air = s.mat("#fff1a8", 0.2, 0, 0.7), s.mat("#a8f4ff", 0.1, 0, 0.9)
    for name, x in (("legB", -0.17), ("legF", 0.17)):
        with s.part(name, (x, 0, 0.72)):
            s.limb((x, 0, 0.76), (x, -0.06, 0.5), 0.1, 0.05, down)
            for i in (-1, 0, 1):
                s.lathe([(0.05, 0), (0.045, 0.1), (0.004, 0.24)], beak, (x + i * 0.05, -0.08, 0.48), aim((i * 0.5, -0.6, -0.6)), seg=8, line=0.035)
    with s.part("tail", (0, 0.3, 0.9)):
        for i in range(3):
            s.leaf((0, 0.3, 0.98), 0.92, 0.24, (wing, tip, wing)[i], (150, (i - 1) * 26 - 20, 0), line=0.055)
    with s.part("body", (0, 0, 0.8)):
        s.ball((0, 0, 1.12), (0.44, 0.42, 0.5), down, line=0.08)
        s.ball((0, -0.16, 1.05), (0.32, 0.3, 0.4), belly, line=0)
        s.lathe([(0.3, 0), (0.38, 0.05), (0.36, 0.14), (0.28, 0.2)], tip, (0, -0.02, 1.44), squash=0.92, wave=lambda a, i: (1 + 0.08 * math.sin(a * 9), 0), seg=60, line=0.045)
    with s.part("head", (0, 0, 1.55)):
        c, r = (0, -0.06, 1.94), (0.52, 0.48, 0.45)
        s.ball(c, r, down, line=0.085)
        s.ball((0, -0.24, 1.83), (0.38, 0.32, 0.29), belly, line=0)
        for x in (-1, 1):
            s.on(c, r, x * 28, 6, (0.17, 0.18, 0.07), eye, line=0.045)
            s.on(c, r, x * 25, 5, (0.075, 0.1, 0.05), ink, out=0.06, line=0)
            s.on(c, r, x * 30, 27, (0.22, 0.065, 0.08), wing, out=0.05, roll=x * -28, line=0.04)
        s.lathe([(0.15, 0), (0.13, 0.15), (0.05, 0.32), (0.004, 0.36)], beak, (0, -0.5, 1.86), aim((0, -1, -0.55)), seg=12, line=0.05)
        for i in range(4):
            s.leaf((0, 0.0 + 0.1 * i, 2.26 - 0.03 * i), 0.62 - 0.1 * i, 0.19, (tip, down, wing, tip)[i], (-38 - 16 * i, 8, 0), line=0.05)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.36, 0.08, 1.34)):
            s.ball((k * 0.42, 0.08, 1.34), (0.2, 0.2, 0.2), down, line=0.06)
            for i in range(5):
                angle = 52 + 23 * i
                s.leaf((k * (0.42 + 0.05 * i), 0.14 + 0.02 * i, 1.4 - 0.05 * i), 1.24 - 0.14 * i, 0.3, (wing, down, wing, down, tip)[i], (0, k * angle, 0), line=0.06)
            for i in range(3):
                s.leaf((k * 0.44, -0.02, 1.42 - 0.05 * i), 0.5, 0.2, down if i % 2 else tip, (0, k * (60 + 30 * i), 0), line=0.045)
    with s.part("orb", (0.4, -0.5, 1.1)):
        swirl = [((0.08 + 0.2 * t) * math.cos(t * 9) + 0.46, -0.52, (0.08 + 0.2 * t) * math.sin(t * 9) + 0.98) for t in [i / 14 for i in range(15)]]
        s.tube(swirl, [0.03 + 0.045 * math.sin(math.pi * i / 14) for i in range(15)], air, steps=3, line=0.04)


def storm_lord(s, star=1):
    """The king of the city: half giant, half thundercloud."""
    skin, deep = s.mat("#4f62c9", 0.6), s.mat("#323f94", 0.65)
    cloud, dark = s.mat("#e6ecff", 0.95), s.mat("#8f9fd6", 0.95)
    night, gold = s.mat("#46518f", 0.95), s.mat("#ffc83d", 0.25, 0.65)
    bolt, eye = s.mat("#fff27a", 0.15, 0, 2.0), s.mat("#fffbd0", 0.2, 0, 2.6)
    ink = s.mat("#141a3d", 0.5)
    with s.part("tail", (0, 0.05, 0.9)):
        puffs = [(0, 0.05, 0.62, 0.6, dark), (-0.5, 0.05, 0.7, 0.42, cloud), (0.52, 0.05, 0.68, 0.44, cloud), (-0.26, -0.3, 0.52, 0.36, cloud), (0.3, -0.32, 0.5, 0.36, cloud), (-0.72, 0.1, 0.42, 0.28, dark), (0.74, 0.1, 0.4, 0.3, dark), (0.02, -0.34, 0.26, 0.3, dark), (-0.36, -0.1, 0.22, 0.24, night), (0.4, -0.1, 0.2, 0.25, night)]
        for x, y, z, r, m in puffs:
            s.ball((x, y, z), (r, r * 0.85, r * 0.8), m, line=0.09)
        for x, z in ((-0.4, 0.1), (0.24, 0.0)):
            pts = [(x, z), (x + 0.16, z), (x + 0.08, z - 0.16), (x + 0.2, z - 0.16), (x - 0.06, z - 0.5), (x + 0.0, z - 0.24), (x - 0.1, z - 0.24)]
            s.plate([(a, b + 0.12) for a, b in pts][::-1], 0.08, bolt, (0, -0.36, 0), line=0.045)
    with s.part("body", (0, 0, 0.95)):
        s.ball((0, 0.02, 1.42), (0.84, 0.6, 0.68), skin, line=0.1)
        for x in (-1, 1):
            s.ball((x * 0.32, -0.42, 1.6), (0.34, 0.2, 0.25), skin, line=0.055)
        s.ball((0, -0.46, 1.22), (0.36, 0.16, 0.28), s.mat("#6b7de0", 0.6), line=0)
        s.lathe([(0.6, 0), (0.66, 0.05), (0.65, 0.17), (0.58, 0.22)], gold, (0, 0.02, 0.88), squash=0.8, line=0.06)
        s.lathe([(0.004, -0.2), (0.17, -0.05), (0.14, 0.12), (0.004, 0.22)], bolt, (0, -0.56, 0.99), seg=6, smooth=False, line=0.05)
        s.tube([(-0.62, -0.36, 1.86), (0, -0.66, 1.54), (0.62, -0.36, 1.86)], [0.06, 0.07, 0.06], gold, line=0.05)
        for i in range(7):
            a = math.radians(-100 + 200 * i / 6)
            s.ball((0.72 * math.sin(a), -0.24 * math.cos(a) + 0.1, 2.0 - 0.05 * math.cos(a)), (0.3, 0.26, 0.24), cloud if i % 2 else dark, line=0.07)
    with s.part("jaw", (0, -0.2, 2.1)):
        for i in range(7):
            a = (i - 3) / 3
            s.ball((a * 0.4, -0.42 + 0.1 * abs(a), 2.02 - 0.24 * (1 - abs(a))), (0.19, 0.17, 0.2), cloud if i % 2 else dark, line=0.055)
        s.tube([(0, -0.5, 1.8), (0.05, -0.56, 1.56), (-0.04, -0.52, 1.36)], [0.18, 0.14, 0.012], cloud, line=0.055)
    with s.part("head", (0, -0.05, 2.1)):
        c, r = (0, -0.1, 2.34), (0.48, 0.44, 0.44)
        s.ball(c, r, skin, line=0.09)
        for x in (-1, 1):
            s.on(c, r, x * 24, 6, (0.14, 0.075, 0.05), eye, roll=x * -16, line=0.04)
            s.on(c, r, x * 26, 23, (0.25, 0.1, 0.12), cloud, out=0.03, roll=x * -28, line=0.045)
            s.lathe([(0.12, 0), (0.08, 0.16), (0.004, 0.38)], skin, (x * 0.44, -0.04, 2.34), aim((x, 0.2, 0.35)), seg=10, squash=0.5, line=0.055)
            s.tube([(x * 0.04, -0.58, 2.18), (x * 0.24, -0.58, 2.14), (x * 0.46, -0.44, 2.28)], [0.09, 0.09, 0.01], cloud, line=0.05)
        s.ball((0, -0.56, 2.28), (0.11, 0.13, 0.1), deep, line=0.045)
        s.lathe([(0.46, 0), (0.49, 0.04), (0.48, 0.15), (0.45, 0.18)], gold, (0, -0.08, 2.54), squash=0.92, line=0.06)
        for i in range(5):
            a = math.radians(-70 + 35 * i)
            h = 0.62 - 0.26 * abs(math.sin(a))
            x, y = 0.44 * math.sin(a), -0.08 - 0.4 * math.cos(a)
            pts = [(-0.08, 0), (0.09, 0), (0.03, h * 0.4), (0.12, h * 0.4), (-0.03, h), (0.0, h * 0.52), (-0.09, h * 0.52)]
            s.plate(pts[::-1], 0.08, bolt if i % 2 == 0 else gold, (x, y, 2.66), (0, math.degrees(a) * 0.35, 0), line=0.05)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.8, 0, 1.8)):
            s.ball((k * 0.88, 0, 1.76), (0.33, 0.31, 0.32), skin)
            hand = Vector((k * 1.16, -0.44, 1.2 if k < 0 else 1.5))
            s.limb((k * 0.98, -0.04, 1.64), hand, 0.22, 0.2, skin)
            s.lathe([(0.25, 0), (0.28, 0.05), (0.27, 0.24), (0.24, 0.28)], gold, hand + Vector((k * -0.06, 0.1, 0.05)), aim((k * -0.3, 0.7, 0.7 if k < 0 else 0.1)), line=0.06)
            if k > 0:
                x, y, z = hand
                rod = [(-0.12, 0.98), (0.2, 0.98), (0.08, 0.34), (0.3, 0.34), (-0.02, -0.22), (0.16, -0.22), (-0.2, -1.06), (-0.06, -0.42), (-0.26, -0.42), (-0.1, 0.12), (-0.28, 0.12)]
                s.plate(rod[::-1], 0.16, bolt, (x, y - 0.02, z), (0, 14, 0), line=0.075)
            else:
                for i, (dx, dz, r) in enumerate(((0, 0.26, 0.22), (-0.18, 0.18, 0.15), (0.18, 0.2, 0.15))):
                    s.ball(hand + Vector((dx, -0.05, dz)), (r, r * 0.9, r * 0.8), night if i else dark, line=0.055)
            s.ball(hand, (0.23, 0.23, 0.21), skin)
            for i in (-1, 0, 1):
                s.ball(hand + Vector((i * 0.12, -0.18, -0.02)), (0.075, 0.09, 0.11), deep, line=0.035)


def sun_lion(s, star=1):
    """Sleeps behind the sun, and wakes for whoever takes every dangerous way."""
    coat, light = s.mat("#f0982b", 0.75), s.mat("#ffe2a6", 0.8)
    flame, hot = s.mat("#ff6a2b", 0.35, 0, 0.7), s.mat("#ffd54a", 0.2, 0, 1.3)
    gold, ink = s.mat("#ffcb45", 0.25, 0.65), s.mat("#3a1408", 0.5)
    eye, armor = s.mat("#fff7c8", 0.2, 0, 1.8), s.mat("#a5281c", 0.5, 0.2)
    with s.part("tail", (0, 0.4, 0.8)):
        s.tube([(0, 0.45, 0.82), (-0.62, 0.62, 0.7), (-1.08, 0.5, 1.02), (-1.12, 0.42, 1.5)], [0.14, 0.12, 0.1, 0.08], coat)
        s.lathe([(0.02, -0.12), (0.26, 0.06), (0.2, 0.3), (0.004, 0.72)], flame, (-1.12, 0.4, 1.48), (0, -8, 0), line=0.07)
        s.lathe([(0.02, 0), (0.12, 0.08), (0.004, 0.36)], hot, (-1.12, 0.2, 1.5), (0, -8, 0), line=0)
    for name, x in (("legB", -0.4), ("legF", 0.4)):
        with s.part(name, (x, 0, 0.72)):
            s.limb((x, 0, 0.76), (x * 1.08, -0.02, 0.3), 0.27, 0.22, coat)
            s.lathe([(0.25, 0), (0.29, 0.05), (0.25, 0.14)], gold, (x * 1.08, 0, 0.3), line=0.055)
            s.ball((x * 1.12, -0.16, 0.16), (0.29, 0.38, 0.18), light)
            for i in (-1, 0, 1):
                s.lathe([(0.05, 0), (0.004, 0.16)], ink, (x * 1.12 + i * 0.13, -0.48, 0.13), aim((0, -1, -0.2)), seg=8, line=0.025)
    with s.part("body", (0, 0, 0.75)):
        s.ball((0, 0.02, 1.2), (0.72, 0.58, 0.68), coat, line=0.1)
        s.ball((0, -0.32, 1.1), (0.46, 0.32, 0.5), light, line=0)
        s.lathe([(0.58, 0), (0.66, 0.05), (0.64, 0.2), (0.56, 0.25)], armor, (0, 0, 0.74), squash=0.84, line=0.06)
        s.on((0, 0, 0.86), (0.65, 0.55, 1), 0, 0, (0.2, 0.2, 0.08), gold, line=0.055)
        s.on((0, 0, 0.86), (0.65, 0.55, 1), 0, 0, (0.1, 0.1, 0.08), hot, out=0.06, line=0)
    with s.part("cloak", (0, 0.1, 2.05)):
        # The mane is a sun: two rings of flames.
        for ring, (n, reach, r0, m) in enumerate(((13, 0.72, 0.56, flame), (13, 0.52, 0.5, hot))):
            for i in range(n):
                a = math.tau * (i + 0.5 * ring) / n
                d = (math.sin(a), math.cos(a))
                s.lathe([(0.02, -0.06), (0.21, 0.1), (0.14, reach * 0.55), (0.004, reach)], m, (d[0] * r0, 0.1 - 0.14 * ring, 2.06 + d[1] * r0), aim((d[0], 0.12, d[1])), seg=12, squash=0.6, line=0.07)
        s.ball((0, 0.08, 2.06), (0.7, 0.4, 0.68), flame, line=0)
    with s.part("head", (0, -0.1, 1.95)):
        c, r = (0, -0.22, 2.06), (0.52, 0.46, 0.48)
        s.ball(c, r, coat, line=0.09)
        for x in (-1, 1):
            s.ball((x * 0.36, -0.2, 2.47), (0.17, 0.1, 0.18), coat, line=0.06)
            s.ball((x * 0.36, -0.28, 2.46), (0.09, 0.06, 0.1), light, line=0)
            s.on(c, r, x * 25, 10, (0.14, 0.09, 0.05), eye, roll=x * -16, line=0.045)
            s.on(c, r, x * 22, 9, (0.045, 0.075, 0.04), ink, out=0.045, line=0)
            s.on(c, r, x * 27, 27, (0.24, 0.08, 0.1), flame, out=0.03, roll=x * -28, line=0.045)
            s.ball((x * 0.13, -0.64, 1.88), (0.19, 0.16, 0.14), light, line=0.05)
            s.lathe([(0.05, 0), (0.004, 0.2)], light, (x * 0.15, -0.68, 1.78), (180, 0, 0), seg=8, line=0.03)
        s.ball((0, -0.72, 2.0), (0.11, 0.08, 0.075), ink, line=0.03)
        s.lathe([(0.3, 0), (0.33, 0.04), (0.31, 0.12)], gold, (0, -0.24, 2.44), squash=0.86, line=0.05)
        for i in range(5):
            a = math.radians(-56 + 28 * i)
            s.lathe([(0.07, 0), (0.05, 0.12), (0.004, 0.4 - 0.12 * abs(i - 2))], gold if i % 2 else hot, (0.3 * math.sin(a), -0.24 - 0.26 * math.cos(a), 2.54), aim((math.sin(a) * 0.5, -0.1, 1)), seg=8, line=0.045)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.66, 0, 1.5)):
            s.ball((k * 0.74, 0, 1.5), (0.3, 0.3, 0.29), armor)
            s.lathe([(0.27, 0), (0.3, 0.04), (0.27, 0.1)], gold, (k * 0.76, 0, 1.36), line=0.05)
            hand = Vector((k * 1.02, -0.42, 1.0 if k < 0 else 1.2))
            s.limb((k * 0.8, -0.02, 1.4), hand, 0.2, 0.2, coat)
            s.ball(hand, (0.26, 0.26, 0.23), light)
            for i in (-1, 0, 1):
                s.lathe([(0.055, 0), (0.05, 0.08), (0.004, 0.32)], gold, hand + Vector((i * 0.13, -0.18, 0.0)), aim((i * 0.2, -0.8, -0.5 if k < 0 else 0.5)), seg=8, line=0.035)


# ---- props -------------------------------------------------------------------
def _column(s, rng):
    stone, shade = s.mat("#e9edf7", 0.6), s.mat("#c3cde4", 0.7)
    gold = s.mat("#f2bf45", 0.3, 0.6)
    s.box((0, 0, 0.14), (1.1, 1.1, 0.28), shade, bevel=0.07)
    s.lathe([(0.44, 0), (0.44, 0.1), (0.36, 0.2)], gold, (0, 0, 0.28))
    s.lathe([(0.35, 0), (0.33, 1.0), (0.31, 1.95)], stone, (0, 0, 0.44), wave=lambda a, i: (1 + 0.05 * math.cos(a * 10), 0), seg=80)
    s.lathe([(0.32, 0), (0.44, 0.12), (0.46, 0.22)], gold, (0, 0, 2.36))
    s.box((0, 0, 2.68), (1.02, 1.02, 0.2), stone, bevel=0.06)
    for i, (x, y, z, r) in enumerate([(-0.4, -0.45, 0.36, 0.16), (-0.26, -0.5, 0.5, 0.12), (0.44, -0.42, 0.34, 0.14)]):
        s.rock((x, y, z), (r, r, r * 0.8), s.mat(["#3f9a72", "#51b385", "#3f9a72"][i], 0.95), seed=i, detail=2, bevel=0)


def _blossom(s, rng):
    bark = s.mat("#8a6a72", 0.9)
    s.tube([(0, 0, 0), (0.1, 0, 0.5), (-0.06, 0, 1.0), (0.06, 0, 1.4)], [0.28, 0.18, 0.16, 0.12], bark)
    for x in (-1, 1):
        s.tube([(0, 0, 0.85), (x * 0.36, 0, 1.2), (x * 0.56, 0, 1.5)], [0.11, 0.09, 0.05], bark)
    pinks = ["#e27fae", "#ea8db9", "#e27fae", "#f3a5c8", "#f7b4d2", "#fcc9df", "#f3a5c8"]
    for i, (x, y, z, r) in enumerate([(-0.66, 0.1, 1.5, 0.5), (0.66, 0.1, 1.52, 0.52), (0, 0.2, 1.64, 0.7), (-0.38, 0, 2.04, 0.52), (0.38, 0, 2.06, 0.54), (0, -0.05, 2.42, 0.45), (0.02, -0.35, 1.62, 0.5)]):
        s.rock((x, y, z), (r, r * 0.9, r * 0.84), s.mat(pinks[i], 0.95), seed=i + 9, rough=0.3, detail=3, bevel=0)


def _puff(s, rng):
    for i, (x, y, z, r) in enumerate([(-0.66, 0.1, 0.42, 0.46), (0.66, 0.1, 0.4, 0.44), (0, 0.12, 0.66, 0.66), (0.16, -0.36, 0.36, 0.42), (-0.3, -0.3, 0.32, 0.36)]):
        s.ball((x, y, z), (r, r * 0.9, r * 0.84), s.mat(["#cfdcf5", "#cfdcf5", "#eef4ff", "#dfe9fb", "#dfe9fb"][i], 0.95))


def _lamp(s, rng):
    gold, stone = s.mat("#e8b440", 0.3, 0.6), s.mat("#ccd5ea", 0.7)
    light = s.mat("#ffe79a", 0.1, 0, 1.7)
    s.lathe([(0.42, 0), (0.44, 0.12), (0.26, 0.24), (0.2, 0.34)], stone)
    s.limb((0, 0, 0.3), (0, 0, 1.5), 0.08, 0.07, gold)
    s.tube([(0, 0, 1.46), (0.3, 0, 1.62), (0.34, 0, 1.98)], [0.06, 0.06, 0.02], gold)
    s.tube([(0, 0, 1.46), (-0.3, 0, 1.62), (-0.34, 0, 1.98)], [0.06, 0.06, 0.02], gold)
    s.ball((0, 0, 1.94), (0.27, 0.27, 0.3), light)
    s.lathe([(0.24, 0), (0.17, 0.12), (0.01, 0.34)], gold, (0, 0, 2.18))


def _flowers(s, rng):
    green = s.mat("#4fae7e", 0.95)
    for i in range(9):
        x = (i - 4) * 0.2 + rng.uniform(-0.05, 0.05)
        h = rng.uniform(0.5, 1.0)
        s.leaf((x * 0.6, rng.uniform(-0.2, 0.2), 0), h, 0.11, green, (0, x * 30, 0))
    for i, (x, z, c) in enumerate([(-0.5, 0.86, "#ffd45e"), (0.08, 1.06, "#ff9cc4"), (0.52, 0.8, "#b7a2ff")]):
        for k in range(5):
            a = math.tau * k / 5
            s.ball((x + 0.13 * math.cos(a), -0.24, z + 0.13 * math.sin(a)), (0.1, 0.06, 0.1), s.mat(c, 0.6), line=0.045)
        s.ball((x, -0.3, z), 0.075, s.mat("#fff4cc", 0.5), line=0)


def _rubble(s, rng):
    tones = ["#dbe2f1", "#c3cde4", "#e9edf7"]
    for i, (x, y, z, r) in enumerate([(-0.4, 0, 0.3, 0.46), (0.4, 0.1, 0.24, 0.36), (0.06, -0.42, 0.16, 0.24), (0.7, -0.3, 0.12, 0.16)]):
        s.rock((x, y, z), (r, r * 0.9, r * 0.8), s.mat(tones[i % 3], 0.85), seed=i + 20, rough=0.35, detail=1)
    s.ball((-0.42, -0.2, 0.62), (0.26, 0.2, 0.1), s.mat("#4fae7e", 0.95))


def _islet(s, rng):
    """A crumb of the city, adrift."""
    s.lathe([(0.02, -1.0), (0.3, -0.6), (0.72, -0.2), (0.96, 0.02), (0.9, 0.14)], s.mat("#8a7fb0", 0.9), (0, 0, 1.3), wave=lambda a, i: (1 + 0.08 * math.sin(a * 5 + i * 2), 0.05 * math.sin(a * 7)), seg=60)
    s.ball((0, 0, 1.42), (0.92, 0.8, 0.17), s.mat("#5cbf8f", 0.95))
    s.rock((-0.34, 0, 1.72), (0.34, 0.3, 0.32), s.mat("#eea0c4", 0.95), seed=3, rough=0.3, detail=3, bevel=0)
    s.box((0.36, 0, 1.76), (0.26, 0.26, 0.5), s.mat("#e9edf7", 0.6), bevel=0.04)
    s.lathe([(0.26, 0), (0.01, 0.34)], s.mat("#e8b440", 0.3, 0.6), (0.36, 0, 2.0), seg=4, smooth=False)


PROPS = {
    "prop_sky_column": picture(_column),
    "prop_sky_blossom": picture(_blossom),
    "prop_sky_puff": picture(_puff, 192),
    "prop_sky_lamp": picture(_lamp, 192),
    "prop_sky_flowers": picture(_flowers, 128),
    "prop_sky_rubble": picture(_rubble, 160),
    "prop_sky_islet": picture(_islet),
}


# ---- ground ------------------------------------------------------------------
def _meadow(s, rng):
    z = _soil(s, s.mat("#3f8f77", 0.95), 0.08)
    for i in range(70):
        x, y = _spot(rng)
        r = rng.uniform(0.14, 0.55)
        tone = s.mat(rng.choice(["#469a80", "#3a866f", "#4ea588"]), 0.95)
        for px, py in _wrap(x, y, 0.8):
            s.ball((px, py, z(px, py) - 0.05), (r, r * 0.65, 0.1), tone, (0, 0, i * 41), line=0)
    for i in range(16):
        x, y = _spot(rng)
        _slab(s, x, y, rng.uniform(0.35, 0.7), rng.uniform(0.3, 0.55), rng.uniform(0, 90), rng.choice(["#93a8bd", "#a3b5c8", "#879db3"]), rng, rng.uniform(-0.04, 0.0))
    for i in range(46):
        x, y = _spot(rng)
        color = rng.choice(["#8fd6b4", "#f2b3cf", "#f7e3a0", "#8fd6b4"])
        for px, py in _wrap(x, y, 0.2):
            s.ball((px, py, z(px, py) + 0.03), (0.045, 0.045, 0.03), s.mat(color, 0.9), line=0)


def _marble(s, rng):
    _soil(s, s.mat("#7487a3", 0.95), 0.02)
    side = 4 / 3
    for j in range(6):
        for i in range(6):
            x, y = -4 + side * (i + 0.5), -4 + side * (j + 0.5)
            tone = rng.choice(["#a9b8cf", "#b3c1d6", "#9fb0c9"]) if (i + j) % 2 else rng.choice(["#8ea2c0", "#98abc7"])
            _slab(s, x, y, side - 0.07, side - 0.07, 0, tone, rng)
            if (i + j) % 2:
                for px, py in _wrap(x, y, 0.4):
                    s.box((px, py, 0.13), (0.26, 0.26, 0.04), s.mat("#cfae62", 0.6, 0.3), (0, 0, 45), bevel=0.01, line=0)


GROUND = {"ground_sky": tile(_meadow), "ground_sky_path": tile(_marble)}


# ---- the prize of the hidden boss ---------------------------------------------
def _mane(s):
    gold, red = s.mat("#ffcb45", 0.25, 0.65), s.mat("#a5281c", 0.5, 0.2)
    flame, hot = s.mat("#ff7a2b", 0.3, 0, 0.6), s.mat("#fff0a0", 0.15, 0, 1.6)
    for i in range(12):
        a = math.tau * i / 12
        d = (math.sin(a), math.cos(a))
        s.lathe([(0.02, -0.05), (0.2, 0.1), (0.004, 0.56 if i % 2 else 0.42)], flame if i % 2 else gold, (d[0] * 0.66, 0.1, d[1] * 0.66), aim((d[0], 0, d[1])), seg=12, squash=0.6, line=0.07)
    s.lathe([(0, -0.14), (0.68, -0.12), (0.76, 0), (0.68, 0.12), (0, 0.14)], gold, (0, 0, 0), (90, 0, 0), seg=48, line=0.09)
    s.lathe([(0, -0.1), (0.5, -0.08), (0.52, 0.06), (0, 0.08)], red, (0, -0.12, 0), (90, 0, 0), seg=48, line=0.05)
    s.ball((0, -0.24, 0), (0.28, 0.16, 0.28), hot, line=0.06)


ITEMS = {"item_sun_mane": thing(_mane, 128, 2.75)}
