"""The mirror castle: servants of glass, the queen who only knows reflections, and a rabbit who is late."""

import math

from mathutils import Vector

from bastion import _spot
from effects import thing
from kit import aim
from scenery import _soil, _wrap, picture, tile


def _oval(w, h, n=28):
    return [(w * math.cos(math.tau * i / n), h * math.sin(math.tau * i / n)) for i in range(n)]


def _shard(s, at, w, h, mat, lean=0, thick=0.1, line=0.05):
    s.plate([(-w * 0.5, 0), (w * 0.35, 0), (w * 0.5, h * 0.55), (0.06 * w, h), (-w * 0.42, h * 0.5)], thick, mat, at, (0, lean, 0), line=line)


def _glass(s):
    return s.mat("#a9ecff", 0.08, 0.15, 0.45), s.mat("#f2fdff", 0.05, 0.1, 1.0)


def mirror_guard(s, star=1):
    """An empty suit of armour that polishes its own shield."""
    steel, dark = s.mat("#aebbe0", 0.3, 0.55), s.mat("#5b6499", 0.4, 0.4)
    gold, rose = s.mat("#eec25a", 0.28, 0.65), s.mat("#d65a9c", 0.6)
    glass, shine = _glass(s)
    void, eye = s.mat("#1b1838", 0.7), s.mat("#8ff3ff", 0.1, 0, 2.2)
    for name, x in (("legB", -0.27), ("legF", 0.27)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.66), (x * 1.1, -0.02, 0.24), 0.18, 0.16, dark)
            s.ball((x * 1.1, -0.12, 0.13), (0.21, 0.3, 0.14), steel, line=0.065)
            s.ball((x * 1.06, -0.14, 0.46), (0.14, 0.12, 0.14), gold, line=0.045)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.34, 0), (0.44, 0.1), (0.56, 0.46), (0.5, 0.7), (0.26, 0.84)], steel, (0, 0, 0.62), squash=0.82, line=0.085)
        s.lathe([(0.45, 0), (0.5, 0.05), (0.45, 0.14)], gold, (0, 0, 0.68), squash=0.84, line=0.05)
        s.plate([(0, -0.24), (0.2, 0), (0, 0.24), (-0.2, 0)], 0.08, glass, (0, -0.47, 1.16), (-6, 0, 0), line=0.045)
    with s.part("head", (0, 0, 1.5)):
        s.lathe([(0.36, 0), (0.45, 0.12), (0.46, 0.42), (0.34, 0.66), (0.03, 0.8)], steel, (0, 0, 1.46), squash=0.92, line=0.085)
        s.box((0, -0.37, 1.76), (0.56, 0.16, 0.2), void, bevel=0.05)
        for x in (-1, 1):
            s.ball((x * 0.14, -0.46, 1.76), (0.075, 0.04, 0.085), eye, line=0)
        s.box((0, -0.45, 1.62), (0.07, 0.06, 0.34), gold, bevel=0.02)
        s.tube([(0, 0.02, 2.22), (-0.08, 0.16, 2.6), (-0.42, 0.3, 2.62), (-0.66, 0.34, 2.28)], [0.09, 0.17, 0.16, 0.03], rose, line=0.065)
    with s.part("armB", (-0.55, 0, 1.3)):
        s.ball((-0.56, 0, 1.32), (0.22, 0.22, 0.2), steel, line=0.065)
        s.limb((-0.6, -0.04, 1.26), (-0.8, -0.3, 0.98), 0.13, 0.12, dark)
        s.plate(_oval(0.5, 0.68), 0.13, gold, (-0.84, -0.48, 1.06), (0, 0, -14), line=0.075)
        s.plate(_oval(0.38, 0.55), 0.1, glass, (-0.86, -0.57, 1.06), (0, 0, -14), line=0.03)
        s.plate([(-0.2, -0.28), (-0.07, -0.34), (0.2, 0.24), (0.08, 0.34)], 0.05, shine, (-0.88, -0.63, 1.08), (0, 0, -14), line=0)
    with s.part("armF", (0.55, 0, 1.3)):
        s.ball((0.56, 0, 1.32), (0.22, 0.22, 0.2), steel, line=0.065)
        s.limb((0.6, -0.04, 1.26), (0.82, -0.32, 1.02), 0.13, 0.12, dark)
        s.limb((0.92, -0.42, 0.24), (0.8, -0.36, 2.0), 0.05, 0.05, gold, line=0.05)
        s.ball((0.86, -0.4, 1.02), 0.15, steel, line=0.055)
        _shard(s, (0.79, -0.37, 1.94), 0.34, 0.66, glass, -4)


def glass_sprite(s, star=1):
    """Lives in the corner of the mirror where nobody looks."""
    glass, shine = _glass(s)
    skin, hair = s.mat("#ffe3ef", 0.6), s.mat("#7a8cff", 0.4, 0, 0.25)
    dress, gem = s.mat("#ff8fc8", 0.45), s.mat("#fff2a8", 0.1, 0, 1.8)
    ink = s.mat("#2a1d4c", 0.4)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.2, 0.2, 1.3)):
            _shard(s, (k * 0.26, 0.24, 1.2), 0.46, 1.25, glass, k * 48)
            _shard(s, (k * 0.24, 0.24, 1.08), 0.34, 0.8, shine, k * 104, line=0.045)
    with s.part("body", (0, 0, 0.8)):
        s.lathe([(0.02, 0), (0.2, 0.18), (0.5, 0.52), (0.3, 0.74), (0.2, 0.98)], dress, (0, 0, 0.34), wave=lambda a, i: (1 + (0.1 * math.cos(a * 7) if i == 2 else 0), 0), seg=70, line=0.075)
        for i in range(5):
            a = math.radians(-60 + 30 * i)
            _shard(s, (0.34 * math.sin(a), -0.34 * math.cos(a), 0.86), 0.2, 0.4, glass, 180 + 30 * math.sin(a), line=0.035)
    with s.part("head", (0, 0, 1.3)):
        c, r = (0, -0.02, 1.72), (0.5, 0.45, 0.46)
        s.ball(c, r, skin, line=0.08)
        s.ball((0, 0.09, 1.84), (0.55, 0.47, 0.42), hair, line=0.07)
        for x in (-1, 1):
            s.tube([(x * 0.42, -0.1, 1.86), (x * 0.68, -0.02, 1.62), (x * 0.6, -0.05, 1.28)], [0.14, 0.13, 0.02], hair, line=0.055)
            s.on(c, r, x * 21, -5, (0.085, 0.13, 0.05), ink, line=0)
            s.on(c, r, x * 21 - 3, 1, (0.035, 0.045, 0.03), shine, out=0.04, line=0)
            s.on(c, r, x * 38, -20, (0.085, 0.045, 0.03), dress, line=0)
        s.tube([(-0.07, -0.47, 1.55), (0, -0.485, 1.52), (0.07, -0.47, 1.55)], [0.012, 0.022, 0.012], ink, line=0)
        for x, h in ((-0.2, 0.28), (0, 0.42), (0.2, 0.28)):
            _shard(s, (x, -0.2, 2.16), 0.16, h, gem, x * 60, line=0.035)
    with s.part("armB", (-0.24, -0.05, 1.18)):
        s.limb((-0.22, -0.08, 1.18), (-0.5, -0.32, 1.02), 0.07, 0.07, skin, line=0.05)
    with s.part("armF", (0.24, -0.05, 1.18)):
        s.limb((0.22, -0.08, 1.18), (0.56, -0.36, 1.22), 0.07, 0.07, skin, line=0.05)
        s.limb((0.58, -0.4, 0.96), (0.64, -0.42, 1.62), 0.03, 0.03, gem, line=0.04)
        s.plate([(0, -0.26), (0.17, 0), (0, 0.26), (-0.17, 0)], 0.12, glass, (0.66, -0.42, 1.84), line=0.05)


def mirror_queen(s, star=1):
    """Has worn so many faces that she has forgotten which one was hers."""
    gown, deep = s.mat("#6a5bd6", 0.4), s.mat("#3b2f95", 0.5)
    silver, gold = s.mat("#dfe6ff", 0.2, 0.6), s.mat("#f0c65c", 0.25, 0.65)
    glass, shine = _glass(s)
    skin, hair = s.mat("#e9e2ff", 0.5), s.mat("#f6f3ff", 0.35, 0, 0.15)
    ink, eye, rose = s.mat("#21154a", 0.4), s.mat("#7ff0ff", 0.1, 0, 1.9), s.mat("#ef6bb3", 0.5)
    with s.part("cloak", (0, 0.4, 1.4)):
        # The great mirror she stepped out of, still on her back.
        s.plate(_oval(1.12, 1.4, 40), 0.16, gold, (0, 0.62, 1.86), line=0.09)
        s.plate(_oval(0.95, 1.22, 40), 0.12, glass, (0, 0.52, 1.86), line=0.03)
        for x, z, h in ((-0.62, 2.2, 0.7), (0.66, 1.7, 0.9)):
            s.plate([(-0.08, 0), (0.08, 0.04), (0.3, h), (0.12, h)], 0.05, shine, (x, 0.42, z - h / 2), line=0)
        for i in range(7):
            a = math.radians(-81 + 27 * i)
            _shard(s, (1.12 * math.sin(a), 0.62, 1.86 + 1.4 * math.cos(a)), 0.3, 0.55 - 0.05 * abs(i - 3), silver, math.degrees(a), line=0.055)
    with s.part("body", (0, 0, 0.9)):
        s.lathe([(1.0, 0), (0.94, 0.16), (0.62, 0.62), (0.34, 1.02), (0.4, 1.32), (0.2, 1.5)], gown, (0, 0, 0.04), squash=0.86, wave=lambda a, i: (1 + (0.07 * math.cos(a * 9) if i < 2 else 0), 0), seg=90, line=0.095)
        for i in range(7):
            a = math.radians(-78 + 26 * i)
            _shard(s, (0.8 * math.sin(a), -0.7 * math.cos(a), 0.6), 0.32, 0.56, glass if i % 2 else silver, 180 + 14 * math.sin(a), line=0.045)
        s.lathe([(0.37, 0), (0.42, 0.05), (0.37, 0.13)], gold, (0, 0, 1.02), squash=0.88, line=0.05)
        s.plate([(0, -0.17), (0.14, 0), (0, 0.17), (-0.14, 0)], 0.09, eye, (0, -0.4, 1.28), line=0.045)
        for x in (-1, 1):
            _shard(s, (x * 0.3, 0.06, 1.42), 0.3, 0.62, deep, x * 38, line=0.055)
    with s.part("head", (0, 0, 1.6)):
        c, r = (0, -0.06, 2.0), (0.5, 0.45, 0.5)
        s.ball((0, 0.12, 2.06), (0.58, 0.46, 0.56), hair, line=0.08)
        for x in (-1, 1):
            s.tube([(x * 0.44, 0.02, 2.1), (x * 0.66, 0.06, 1.72), (x * 0.52, 0.04, 1.3), (x * 0.68, 0.04, 1.02)], [0.2, 0.18, 0.13, 0.02], hair, line=0.065)
        s.ball(c, r, skin, line=0.07)
        # One half of the face is a mask of glass.
        s.on(c, r, 27, 3, (0.25, 0.34, 0.08), glass, roll=-8, line=0.045)
        for x in (-1, 1):
            s.on(c, r, x * 22, -1, (0.12, 0.085, 0.05), ink if x < 0 else shine, out=0.0 if x < 0 else 0.09, roll=x * -12, line=0.03)
            s.on(c, r, x * 22, -1, (0.055, 0.07, 0.04), eye if x < 0 else ink, out=0.05 if x < 0 else 0.14, line=0)
            s.on(c, r, x * 23, 17, (0.14, 0.03, 0.04), ink, out=0.03 if x < 0 else 0.09, roll=x * -20, line=0)
        s.tube([(-0.1, -0.49, 1.76), (0, -0.51, 1.74), (0.1, -0.49, 1.77)], [0.02, 0.04, 0.02], rose, line=0)
        s.lathe([(0.42, 0), (0.46, 0.05), (0.43, 0.15)], gold, (0, 0.02, 2.4), squash=0.9, line=0.05)
        for i in range(5):
            a = math.radians(-72 + 36 * i)
            _shard(s, (0.42 * math.sin(a), 0.02 - 0.36 * math.cos(a), 2.5), 0.2, 0.62 - 0.12 * abs(i - 2), glass if i % 2 else shine, math.degrees(a) * 0.35, line=0.045)
    with s.part("armB", (-0.4, 0, 1.45)):
        s.tube([(-0.38, -0.04, 1.42), (-0.78, -0.26, 1.22), (-1.02, -0.5, 1.46)], [0.15, 0.13, 0.1], gown, line=0.07)
        s.ball((-1.06, -0.54, 1.54), 0.12, skin, line=0.05)
        for i, (dx, dz) in enumerate(((-0.3, 0.44), (0.02, 0.6), (0.3, 0.4))):
            _shard(s, (-1.06 + dx, -0.6, 1.5 + dz), 0.18, 0.34, eye if i == 1 else glass, dx * 50, line=0.04)
    with s.part("armF", (0.4, 0, 1.45)):
        s.tube([(0.38, -0.04, 1.42), (0.8, -0.28, 1.24), (1.0, -0.5, 1.34)], [0.15, 0.13, 0.1], gown, line=0.07)
        s.limb((1.02, -0.56, 1.1), (1.1, -0.58, 1.76), 0.055, 0.055, gold, line=0.05)
        s.ball((1.04, -0.56, 1.36), 0.12, skin, line=0.05)
        s.plate(_oval(0.36, 0.45), 0.12, gold, (1.16, -0.6, 2.16), (0, 8, 0), line=0.065)
        s.plate(_oval(0.27, 0.36), 0.1, shine, (1.16, -0.69, 2.16), (0, 8, 0), line=0.02)


def clock_rabbit(s, star=1):
    """Late since the day the castle froze. It has been the same day ever since."""
    fur, pink = s.mat("#fbf7f2", 0.7), s.mat("#ffb3c4", 0.6)
    coat, trim = s.mat("#c8374f", 0.6), s.mat("#f0c65c", 0.28, 0.6)
    face, ink = s.mat("#fffbe8", 0.3, 0, 0.35), s.mat("#2b1c3f", 0.4)
    hat, eye = s.mat("#38306b", 0.6), s.mat("#e8405e", 0.2, 0, 0.6)
    for name, x in (("legB", -0.32), ("legF", 0.32)):
        with s.part(name, (x, 0, 0.45)):
            s.ball((x, 0.02, 0.42), (0.26, 0.28, 0.28), fur, line=0.07)
            s.ball((x * 1.1, -0.24, 0.13), (0.21, 0.42, 0.14), fur, line=0.07)
    with s.part("tail", (0, 0.4, 0.7)):
        s.ball((-0.3, 0.5, 0.72), 0.24, fur, line=0.065)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, 0, 0.92), (0.58, 0.5, 0.56), coat, line=0.085)
        s.ball((0, -0.16, 0.96), (0.33, 0.38, 0.44), fur, line=0.05)
        for z in (0.78, 1.0):
            s.ball((0.04, -0.54, z), 0.055, trim, line=0.03)
        s.plate([(0, 0), (0.24, 0.14), (0.24, -0.14)], 0.1, hat, (0, -0.5, 1.32), line=0.045)
        s.plate([(0, 0), (-0.24, 0.14), (-0.24, -0.14)], 0.1, hat, (0, -0.5, 1.32), line=0.045)
    with s.part("head", (0, 0, 1.4)):
        for x, bend in ((-1, 0.0), (1, 0.45)):
            s.tube([(x * 0.22, 0.06, 2.06), (x * 0.34, 0.08, 2.5), (x * (0.4 + bend), 0.02, 2.86 - bend * 0.5)], [0.16, 0.19, 0.07], fur, line=0.07)
            s.tube([(x * 0.23, -0.1, 2.14), (x * 0.35, -0.11, 2.5), (x * (0.39 + bend * 0.8), -0.1, 2.72 - bend * 0.4)], [0.07, 0.09, 0.02], pink, line=0)
        c, r = (0, -0.04, 1.74), (0.56, 0.5, 0.47)
        s.ball(c, r, fur, line=0.085)
        for x in (-1, 1):
            s.on(c, r, x * 24, 6, (0.12, 0.16, 0.06), eye, line=0.045)
            s.on(c, r, x * 22, 7, (0.05, 0.09, 0.04), ink, out=0.055, line=0)
            s.on(c, r, x * 25, 27, (0.14, 0.035, 0.05), ink, out=0.02, roll=x * 16, line=0)
            s.ball((x * 0.13, -0.5, 1.58), (0.17, 0.14, 0.13), fur, line=0.045)
            for k in (-1, 1):
                s.tube([(x * 0.24, -0.56, 1.6 + 0.03 * k), (x * 0.6, -0.56, 1.62 + 0.1 * k)], [0.012, 0.006], ink, line=0)
        s.ball((0, -0.62, 1.69), (0.08, 0.05, 0.06), pink, line=0.03)
        s.box((0, -0.55, 1.42), (0.15, 0.06, 0.14), face, bevel=0.02)
        s.lathe([(0.34, 0), (0.34, 0.05), (0.2, 0.07), (0.23, 0.4), (0.02, 0.42)], hat, (-0.02, -0.02, 2.12), (4, -12, 0), line=0.06)
        s.lathe([(0.21, 0), (0.22, 0.1)], coat, (-0.03, -0.02, 2.2), (4, -12, 0), line=0.03)
    with s.part("armB", (-0.5, 0, 1.15)):
        s.limb((-0.46, -0.04, 1.16), (-0.82, -0.3, 1.3), 0.15, 0.13, coat, line=0.065)
        s.ball((-0.9, -0.36, 1.38), 0.15, fur, line=0.055)
    with s.part("armF", (0.5, 0, 1.15)):
        s.limb((0.46, -0.04, 1.16), (0.84, -0.34, 0.98), 0.15, 0.13, coat, line=0.065)
        s.ball((0.92, -0.42, 0.96), 0.15, fur, line=0.055)
        at = Vector((1.1, -0.56, 0.86))
        s.lathe([(0.02, -0.1), (0.5, -0.1), (0.56, 0), (0.5, 0.1), (0.02, 0.1)], trim, at, (90, 0, 0), line=0.075)
        s.lathe([(0.02, 0), (0.44, 0), (0.44, 0.04), (0.02, 0.05)], face, at + Vector((0, -0.09, 0)), (90, 0, 0), line=0.02)
        for i in range(12):
            a = math.tau * i / 12
            s.ball(at + Vector((0.35 * math.sin(a), -0.16, 0.35 * math.cos(a))), 0.04 if i % 3 == 0 else 0.022, ink, line=0)
        s.limb(at + Vector((0, -0.17, 0)), at + Vector((0.02, -0.17, 0.28)), 0.03, 0.02, ink, line=0)
        s.limb(at + Vector((0, -0.17, 0)), at + Vector((-0.18, -0.17, 0.1)), 0.035, 0.025, coat, line=0)
        s.lathe([(0.09, 0), (0.09, 0.12), (0.02, 0.14)], trim, at + Vector((0, 0, 0.54)), line=0.045)


# ---- props -------------------------------------------------------------------
def _tall_mirror(s, rng):
    gold, dark = s.mat("#e3b752", 0.3, 0.6), s.mat("#5c4a86", 0.7)
    glass, shine = _glass(s)
    s.box((0, 0.1, 0.12), (1.3, 0.6, 0.24), dark, bevel=0.06)
    s.plate(_oval(0.78, 1.2, 40), 0.18, gold, (0, 0.05, 1.42))
    s.plate(_oval(0.62, 1.03, 40), 0.12, glass, (0, -0.06, 1.42), line=0.03)
    s.plate([(-0.3, -0.5), (-0.14, -0.62), (0.3, 0.48), (0.12, 0.62)], 0.05, shine, (0, -0.14, 1.46), line=0)
    s.ball((0, 0, 2.68), 0.17, s.mat("#ff7fbd", 0.2, 0, 0.8))


def _broken_mirror(s, rng):
    gold = s.mat("#b8924a", 0.45, 0.5)
    glass, shine = _glass(s)
    s.plate([(-0.7, 0), (0.7, 0), (0.72, 1.5), (0.45, 1.3), (0.2, 1.75), (-0.2, 1.2), (-0.72, 1.62)], 0.16, gold, (0, 0.1, 0.05), (-6, -8, 0))
    s.plate([(-0.52, 0.14), (0.52, 0.14), (0.54, 1.16), (0.3, 0.9), (0.1, 1.36), (-0.22, 0.86), (-0.54, 1.2)], 0.12, glass, (0, 0, 0.05), (-6, -8, 0), line=0.03)
    for x, y, h, lean in ((-0.9, -0.3, 0.5, -30), (0.85, -0.4, 0.6, 34), (0.3, -0.6, 0.36, 60)):
        _shard(s, (x, y, 0.04), 0.3, h, shine, lean)


def _crystal(s, rng):
    glass, shine = _glass(s)
    violet = s.mat("#a58bff", 0.12, 0, 0.5)
    for i, (x, y, h, lean) in enumerate(((0, 0, 1.9, 2), (-0.4, 0.1, 1.3, -20), (0.42, 0.05, 1.4, 22), (-0.18, -0.34, 0.8, -8), (0.24, -0.36, 0.7, 14))):
        s.lathe([(0.2, 0), (0.27, h * 0.62), (0.01, h)], [violet, glass, shine][i % 3], (x, y, 0), (0, lean, 0), seg=6, smooth=False)


def _pillar(s, rng):
    stone, gold = s.mat("#d9d4f2", 0.6), s.mat("#e3b752", 0.3, 0.6)
    s.box((0, 0, 0.14), (1.1, 1.0, 0.28), stone, bevel=0.06)
    s.lathe([(0.42, 0), (0.36, 0.2), (0.34, 2.0), (0.42, 2.14)], stone, (0, 0, 0.26), wave=lambda a, i: (1 + 0.045 * math.cos(a * 10), 0), seg=80)
    s.lathe([(0.44, 0), (0.48, 0.07), (0.42, 0.16)], gold, (0, 0, 0.42))
    s.box((0, 0, 2.52), (1.05, 0.95, 0.24), stone, bevel=0.06)


def _candles(s, rng):
    gold, wax, fire = s.mat("#e3b752", 0.3, 0.6), s.mat("#fff6e4", 0.7), s.mat("#9fe9ff", 0.1, 0, 3)
    s.lathe([(0.42, 0), (0.36, 0.08), (0.08, 0.18), (0.07, 1.5)], gold, (0, 0, 0))
    s.tube([(-0.62, 0, 1.6), (-0.4, 0, 1.26), (0, 0, 1.2), (0.4, 0, 1.26), (0.62, 0, 1.6)], [0.05] * 5, gold)
    for x, z in ((-0.62, 1.6), (0, 1.5), (0.62, 1.6)):
        s.lathe([(0.15, 0), (0.17, 0.06)], gold, (x, 0, z), seg=16)
        s.lathe([(0.085, 0), (0.08, 0.36), (0.02, 0.38)], wax, (x, 0, z + 0.05), seg=14, line=0.04)
        s.lathe([(0.02, 0), (0.09, 0.1), (0.005, 0.34)], fire, (x, 0, z + 0.44), seg=10, line=0.03)


def _rose_bush(s, rng):
    for i, (x, y, z, r) in enumerate(((0, 0.1, 0.6, 0.62), (-0.52, 0, 0.42, 0.42), (0.52, 0, 0.44, 0.44))):
        s.rock((x, y, z), (r, r * 0.85, r * 0.9), s.mat(["#3c7f83", "#33706f", "#4a9193"][i], 0.9), seed=i + 70, rough=0.18, detail=3)
    for x, z in ((-0.6, 0.62), (-0.2, 0.95), (0.25, 0.7), (0.62, 0.7), (0.1, 0.36), (-0.36, 0.3), (0.46, 1.0)):
        s.ball((x, -0.52, z), 0.13, s.mat("#ff6fae", 0.5), line=0.045)
        s.ball((x, -0.63, z + 0.01), 0.06, s.mat("#ffd0e6", 0.5), line=0)


def _chess_piece(s, rng):
    ivory, gold = s.mat("#f2ecff", 0.35), s.mat("#e3b752", 0.3, 0.6)
    s.lathe([(0.6, 0), (0.58, 0.16), (0.4, 0.28), (0.26, 0.9), (0.24, 1.3), (0.42, 1.42), (0.3, 1.52)], ivory, (0, 0, 0))
    s.ball((0, 0, 1.78), 0.36, ivory)
    s.lathe([(0.6, 0), (0.62, 0.06), (0.58, 0.12)], gold, (0, 0, 0.06), line=0.04)


def _tiny_shards(s, rng):
    glass, shine = _glass(s)
    for i in range(6):
        _shard(s, ((i - 2.5) * 0.32, rng.uniform(-0.3, 0.3), 0), 0.24, rng.uniform(0.3, 0.7), glass if i % 2 else shine, rng.uniform(-40, 40))


def _petals(s, rng):
    for i in range(7):
        a = rng.uniform(0, math.tau)
        s.ball((rng.uniform(-0.8, 0.8), rng.uniform(-0.5, 0.5), 0.05), (0.2, 0.12, 0.05), s.mat(["#ff8fc2", "#ffc4df"][i % 2], 0.7), (0, 0, math.degrees(a)), line=0.03)


PROPS = {
    "prop_mirror_tall": picture(_tall_mirror),
    "prop_mirror_broken": picture(_broken_mirror),
    "prop_mirror_crystal": picture(_crystal),
    "prop_mirror_pillar": picture(_pillar),
    "prop_mirror_candles": picture(_candles, 192),
    "prop_mirror_roses": picture(_rose_bush, 192),
    "prop_mirror_pawn": picture(_chess_piece, 192),
    "prop_mirror_shards": picture(_tiny_shards, 128),
    "prop_mirror_petals": picture(_petals, 128),
}


# ---- ground ------------------------------------------------------------------
def _marble(s, rng):
    """Polished squares, each with a slightly different idea of violet."""
    for i in range(-5, 6):
        for j in range(-5, 6):
            k = ((i % 4) * 3 + (j % 4) * 5) % 4
            light = (i + j) % 2 == 0
            s.box((i * 2 + 1, j * 2 + 1, -0.1), (1.95, 1.95, 0.2), s.mat((["#6f69a8", "#7671b0", "#6a64a2", "#736dab"] if light else ["#514b86", "#57518d", "#4c4680", "#544e89"])[k], 0.35, 0.05), bevel=0.03)
    for i in range(26):
        x, y = _spot(rng)
        for px, py in _wrap(x, y, 0.3):
            s.ball((px, py, 0.01), (0.05, 0.05, 0.02), s.mat("#c9d8ff", 0.2, 0, 0.7), line=0)


def _carpet(s, rng):
    _soil(s, s.mat("#8d2f63", 0.95), 0.03)
    for i in range(-3, 4):
        for j in range(-3, 4):
            x, y = i * 2.0 + (1.0 if j % 2 else 0), j * 2.0
            s.box((x, y, 0.04), (0.62, 0.62, 0.05), s.mat("#b5497f", 0.9), (0, 0, 45), bevel=0.02)
            s.box((x, y, 0.07), (0.26, 0.26, 0.05), s.mat("#e3b752", 0.6, 0.2), (0, 0, 45), bevel=0.02)


GROUND = {"ground_mirror": tile(_marble), "ground_mirror_path": tile(_carpet)}


# ---- the prize of the hidden boss ---------------------------------------------
def _watch(s):
    gold, face = s.mat("#f0c65c", 0.25, 0.65), s.mat("#fffbe8", 0.3, 0, 0.3)
    ink, red = s.mat("#2b1c3f", 0.4), s.mat("#c8374f", 0.5)
    s.lathe([(0.02, -0.12), (0.8, -0.12), (0.92, 0), (0.8, 0.14), (0.02, 0.14)], gold, (0, 0, -0.16), (90, 0, 0), line=0.09)
    s.lathe([(0.02, 0), (0.7, 0), (0.7, 0.05), (0.02, 0.06)], face, (0, -0.13, -0.16), (90, 0, 0), line=0.03)
    for i in range(12):
        a = math.tau * i / 12
        s.ball((0.56 * math.sin(a), -0.22, -0.16 + 0.56 * math.cos(a)), 0.065 if i % 3 == 0 else 0.035, ink, line=0)
    s.limb((0, -0.24, -0.16), (0.03, -0.24, 0.28), 0.05, 0.03, ink, line=0)
    s.limb((0, -0.24, -0.16), (-0.27, -0.24, 0.0), 0.055, 0.04, red, line=0)
    s.lathe([(0.15, 0), (0.15, 0.17), (0.03, 0.2)], gold, (0, 0, 0.74), line=0.06)
    s.tube([(0.2 * math.cos(t), 0, 1.06 + 0.2 * math.sin(t)) for t in [math.tau * i / 10 for i in range(11)]], [0.05] * 11, gold, steps=2, line=0.05)


ITEMS = {"item_stopped_watch": thing(_watch, 128, 2.75)}
