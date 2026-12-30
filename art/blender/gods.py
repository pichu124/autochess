"""The four 5-gold units, each of whom bends a rule: time, money, tribes and other people's skills."""

import math

from mathutils import Vector

from embers import _flame
from kit import aim
from legends import GOLD, _arc, _legs
from recruits import _cheeks
from squad import _crystal, _eyes


def time_maiden(s, star=1):
    """Stops the clock she wears on her back."""
    gown, deep = s.mat("#2a6f97", 0.6), s.mat("#153a5c", 0.7)
    skin, hair = s.mat("#ffe0c7", 0.6), s.mat("#e4efff", 0.4)
    glow, face = s.mat("#7df3ff", 0.15, 0, 1.6), s.mat("#fbf6e6", 0.4)
    ink, gold = s.mat("#1b2b45", 0.4), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#b9cbe0", 0.35, 0.5)

    with s.part("orb", (0, 0.42, 1.75)):
        c, r = Vector((0, 0.5, 1.78)), 0.92 + 0.05 * star
        s.lathe([(r, -0.05), (r + 0.03, 0), (r, 0.05)], face, c, (90, 0, 0), seg=48)
        ring = [(c.x + r * math.cos(a), c.y - 0.06, c.z + r * math.sin(a)) for a in [math.tau * i / 40 for i in range(41)]]
        s.tube(ring, [0.075] * 41, trim, steps=1, line=0.045)
        for i in range(12):
            a = math.tau * i / 12
            long = i % 3 == 0
            at = c + Vector((math.cos(a) * (r - 0.17), -0.09, math.sin(a) * (r - 0.17)))
            s.box(at, (0.17 if long else 0.1, 0.04, 0.06 if long else 0.04), gold if long else ink, (0, -math.degrees(a), 0), bevel=0.01, line=0)
        for a, length in ((60, 0.66), (152, 0.5)):
            d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
            s.limb(c + Vector((0, -0.12, 0)), c + Vector((0, -0.12, 0)) + d * length, 0.04, 0.018, ink, line=0)
        if star > 2:
            for i in range(6):
                a = math.radians(-15 + 42 * i)
                _crystal(s, c + Vector((math.cos(a) * (r + 0.1), 0, math.sin(a) * (r + 0.1))), (math.cos(a), 0, math.sin(a)), 0.28, 0.07, glow, line=0.035)
    with s.part("cloak", (0, 0.2, 1.8)):
        for x in (-1, 1):
            s.tube([(x * 0.3, 0.18, 2.1), (x * 0.56, 0.3, 1.6), (x * 0.52, 0.3, 1.1), (x * 0.7, 0.24, 0.66)], [0.2, 0.21, 0.16, 0.012], hair, seg=18)
    with s.part("body", (0, 0, 0.4)):

        def hem(a, i):
            return 1 + 0.06 * math.sin(a * 10) * (i < 3), 0.05 * math.sin(a * 10) * (i < 2)

        s.lathe([(0.58, 0.14), (0.6, 0.22), (0.46, 0.6), (0.28, 0.95), (0.33, 1.16), (0.26, 1.3), (0.13, 1.4)], gown, squash=0.86, wave=hem, seg=80)
        s.lathe([(0.585, 0), (0.6, 0.05), (0.565, 0.12)], trim, (0, 0, 0.26), squash=0.88, line=0.035, seg=48)
        s.lathe([(0.28, 0), (0.33, 0.03), (0.33, 0.1), (0.28, 0.13)], trim, (0, 0, 0.9), squash=0.88, line=0.04)
        s.on((0, 0, 0.965), (0.33, 0.29, 1), 0, 0, (0.09, 0.09, 0.05), glow, line=0.035)
        s.plate([(-0.09, 0.0), (0.09, 0.0), (0.17, -0.5), (0, -0.62), (-0.17, -0.5)], 0.05, deep, (0, -0.31, 0.9), (-20, 0, 0), line=0.045)
        for i in range(7):
            a = math.radians(-170 + 26.6 * i)
            s.leaf((0.24 * math.cos(a), 0.2 * math.sin(a), 1.3), 0.32, 0.12, deep if i % 2 else trim, (60, 0, math.degrees(a) + 90), line=0.04)
    with s.part("head", (0, 0, 1.4)):
        c, r = (0, -0.03, 1.85), (0.5, 0.47, 0.46)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 - 0.14 * max(0, -v.z)), v.y, v.z))
        s.ball((0, 0.09, 1.94), (0.57, 0.54, 0.51), hair, shape=lambda v: (v.x, max(v.y, -0.44 + 0.6 * max(0, 0.4 - v.z)), v.z))
        for x0, x1, z1 in [(0.12, -0.5, 1.84), (0.1, 0.5, 1.9)]:
            s.tube([(x0, -0.36, 2.37), ((x0 + x1) / 2, -0.55, 2.23), (x1, -0.36, z1)], [0.1, 0.13, 0.012], hair, line=0.04)
        _eyes(s, c, r, 24, -5, s.mat("#1597c4", 0.2), 1.1, brow=hair)
        _cheeks(s, c, r)
        s.on(c, r, 2, -29, (0.06, 0.025, 0.03), s.mat("#b4526a", 0.4), line=0)
        s.lathe([(0.49, 0), (0.53, 0.025), (0.52, 0.09), (0.48, 0.11)], trim, (0, 0.03, 2.17), squash=0.95, line=0.04)
        _crystal(s, (0, -0.5, 2.2), (0, -0.15, 1), 0.3 + 0.06 * star, 0.09, glow, line=0.035)
    with s.part("armB", (-0.28, 0, 1.24)):
        s.lathe([(0.1, 0), (0.14, 0.22), (0.25, 0.5)], gown, (-0.27, 0, 1.22), aim((-0.62, -0.42, 0.08)))
        hand = Vector((-0.76, -0.42, 1.3))
        s.ball(hand, 0.11, skin)
        for k in range(3):
            a = math.radians(30 + 120 * k)
            s.ball(hand + Vector((0.16 * math.cos(a) - 0.03, -0.06, 0.3 + 0.16 * math.sin(a))), 0.06, glow, line=0.03)
    with s.part("armF", (0.28, 0, 1.24)):
        s.lathe([(0.1, 0), (0.14, 0.22), (0.24, 0.48)], gown, (0.27, 0, 1.16), aim((0.66, -0.42, 0.04)))
        x, y = 0.8, -0.44
        s.limb((x, y, 0.2), (x, y, 1.72), 0.045, 0.045, deep)
        # An hourglass on a stick.
        for z in (1.74, 2.36):
            s.lathe([(0.19, 0), (0.22, 0.03), (0.19, 0.08)], trim, (x, y, z), line=0.04)
        s.lathe([(0.17, 0), (0.16, 0.12), (0.035, 0.27), (0.16, 0.42), (0.17, 0.54)], s.mat("#dff8ff", 0.1, 0, 0.35), (x, y, 1.81), line=0.03)
        s.ball((x, y - 0.1, 1.9), (0.12, 0.08, 0.08), glow, line=0)
        s.ball((x, y - 0.1, 2.27), (0.1, 0.08, 0.06), glow, line=0)
        s.ball((x, y, 1.16), 0.12, skin)


def _ingot(s, loc, size, mat, line=0.045):
    """A boat of gold."""
    x, y, z = loc
    profile = [(0.5, -0.24), (0.66, -0.12), (0.95, 0.2), (1.0, 0.26), (0.86, 0.2), (0.5, 0.06)]
    s.lathe(
        [(r * size, h * size) for r, h in profile],
        mat, (x, y, z), squash=0.62, wave=lambda a, i: (1, 0.28 * size * abs(math.cos(a)) ** 3 * (i > 1)), seg=40, line=line,
    )
    s.ball((x, y, z + 0.14 * size), (0.44 * size, 0.34 * size, 0.3 * size), mat, line=line)


def fortune_god(s, star=1):
    """A round, cheerful god of money."""
    robe, deep = s.mat("#d0202f", 0.6), s.mat("#86121f", 0.7)
    skin, beard = s.mat("#ffd3ae", 0.6), s.mat("#2a2230", 0.55)
    gold, black = s.mat(*GOLD), s.mat("#20222f", 0.5)
    jade = s.mat("#3ddc97", 0.2, 0, 0.7)
    trim = gold if star > 1 else s.mat("#e8b04a", 0.45, 0.3)

    if star:
        with s.part("orb", (0, 0.4, 1.7)):
            # Coins circle behind him, more with every star.
            n = 3 + 2 * star
            for i in range(n):
                a = math.radians(-20 + 220 * i / (n - 1))
                at = Vector((1.08 * math.cos(a), 0.46, 1.55 + 0.98 * math.sin(a)))
                s.lathe([(0.15, -0.03), (0.17, 0), (0.15, 0.03)], gold, at, (90, 0, 0), line=0.045)
                s.box(at + Vector((0, -0.05, 0)), (0.09, 0.03, 0.09), deep, bevel=0.01, line=0)
    _legs(s, 0.23, 0.5, deep, black, trim, width=0.17)
    with s.part("body", (0, 0, 0.5)):
        s.lathe([(0.52, 0.3), (0.62, 0.42), (0.64, 0.74), (0.5, 1.1), (0.34, 1.3), (0.18, 1.4)], robe, squash=0.9)
        s.lathe([(0.55, 0), (0.62, 0.05), (0.61, 0.13)], trim, (0, 0, 0.32), squash=0.9, line=0.04)
        s.lathe([(0.62, 0), (0.67, 0.03), (0.66, 0.13), (0.61, 0.16)], black, (0, 0, 0.66), squash=0.9, line=0.045)
        s.on((0, 0, 0.75), (0.67, 0.6, 1), 0, 0, (0.14, 0.12, 0.06), jade, line=0.045)
        s.on((0, 0, 1.0), (0.56, 0.52, 0.5), 0, 6, (0.17, 0.17, 0.05), trim, line=0.04)
        s.box((0, -0.55, 1.05), (0.1, 0.05, 0.1), deep, bevel=0.01, line=0)
        s.tube([(-0.36, -0.2, 1.24), (0, -0.42, 1.2), (0.36, -0.2, 1.24)], [0.07, 0.07, 0.07], trim, line=0.04)
    with s.part("head", (0, 0, 1.38)):
        c, r = (0, -0.04, 1.78), (0.52, 0.47, 0.43)
        s.ball(c, r, skin, shape=lambda v: (v.x * (1 + 0.1 * max(0, -v.z)), v.y, v.z))
        for x in (-1, 1):
            s.ball((x * 0.52, 0.02, 1.72), (0.09, 0.08, 0.17), skin, line=0.045)
            # Eyes shut from smiling.
            s.tube([(x * 0.1, -0.5, 1.82), (x * 0.2, -0.49, 1.89), (x * 0.31, -0.44, 1.82)], [0.022, 0.032, 0.022], beard, line=0)
            s.tube([(x * 0.09, -0.49, 1.98), (x * 0.22, -0.48, 2.04), (x * 0.35, -0.39, 1.98)], [0.02, 0.04, 0.015], beard, line=0)
            s.tube([(x * 0.03, -0.55, 1.66), (x * 0.2, -0.58, 1.62), (x * 0.38, -0.52, 1.44)], [0.045, 0.045, 0.008], beard, line=0.03)
        s.ball((0, -0.53, 1.74), (0.09, 0.08, 0.075), skin, line=0.035)
        _cheeks(s, c, r)
        s.tube([(0, -0.44, 1.46), (0, -0.52, 1.24), (0.03, -0.54, 0.98)], [0.17, 0.12, 0.01], beard, line=0.04)
        # The court hat with its two wings.
        s.lathe([(0.47, 0), (0.5, 0.04), (0.48, 0.18), (0.42, 0.24)], black, (0, 0, 2.0), squash=0.94)
        s.lathe([(0.36, 0), (0.37, 0.18), (0.28, 0.32), (0.08, 0.38)], black, (0, 0.08, 2.2), squash=0.8)
        s.lathe([(0.49, 0), (0.525, 0.025), (0.49, 0.06)], trim, (0, 0, 2.02), squash=0.94, line=0.035)
        for x in (-1, 1):
            s.limb((x * 0.4, 0.1, 2.16), (x * 0.96, 0.1, 2.2 + 0.03 * star), 0.055, 0.1, black, line=0.045)
            s.ball((x * 0.97, 0.06, 2.2 + 0.03 * star), (0.1, 0.05, 0.1), trim, line=0.035)
        s.on((0, 0, 2.12), (0.49, 0.46, 1), 0, 0, (0.1, 0.12, 0.05), jade, line=0.04)
        if star > 2:
            _flame(s, (0, 0.06, 2.52), 0.36, 0.13, gold, jade, line=0.035)
    with s.part("armB", (-0.38, 0, 1.2)):
        s.lathe([(0.12, 0), (0.18, 0.2), (0.27, 0.42)], robe, (-0.34, 0, 1.18), aim((-0.6, -0.46, -0.08)))
        hand = Vector((-0.8, -0.44, 1.06))
        s.ball(hand, 0.125, skin)
        _ingot(s, (hand.x - 0.04, hand.y - 0.08, hand.z + 0.24), 0.3 + 0.02 * star, gold)
    with s.part("armF", (0.38, 0, 1.2)):
        s.lathe([(0.12, 0), (0.18, 0.2), (0.26, 0.42)], robe, (0.34, 0, 1.16), aim((0.62, -0.46, -0.02)))
        x, y = 0.84, -0.48
        # A lucky sceptre with a curled head.
        s.limb((x, y, 0.62), (x, y, 1.72), 0.055, 0.05, jade)
        s.tube([(x, y, 1.66), (x + 0.02, y - 0.05, 1.96), (x - 0.12, y - 0.14, 2.08), (x - 0.2, y - 0.2, 1.94)], [0.06, 0.08, 0.1, 0.05], trim, line=0.045)
        s.ball((x - 0.02, y - 0.14, 2.0), (0.24, 0.1, 0.19), gold, line=0.05)
        s.ball((x - 0.02, y - 0.24, 2.0), 0.075, robe, line=0.03)
        s.limb((x, y, 0.62), (x, y, 0.42), 0.05, 0.015, robe, line=0.03)
        s.ball((x, y, 1.12), 0.125, skin)


def dragon_king(s, star=1):
    """Rules the rivers; every tribe bows a little."""
    scale, belly = s.mat("#1f8f8a", 0.45, 0.1), s.mat("#d8f3c4", 0.6)
    robe, deep = s.mat("#23407f", 0.6), s.mat("#122450", 0.7)
    horn, mane = s.mat("#ffe7b0", 0.35), s.mat("#f4fbff", 0.5)
    wave, gold = s.mat("#54d8f5", 0.15, 0, 0.9), s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#d9b36a", 0.4, 0.4)

    with s.part("tail", (0, 0.34, 0.7)):
        points = [(0, 0.26, 0.72), (-0.5, 0.5, 0.42), (-1.0, 0.44, 0.5), (-1.16, 0.36, 0.96), (-0.96, 0.32, 1.24)]
        s.tube(points, [0.24, 0.22, 0.18, 0.12, 0.05], scale)
        for x, z, a in ((-0.52, 0.66, 110), (-0.9, 0.72, 100), (-1.25, 0.98, 170)):
            d = Vector((math.cos(math.radians(a)), 0, math.sin(math.radians(a))))
            s.lathe([(0.1, 0), (0.004, 0.24)], mane, Vector((x, 0.44, z)), aim(d), line=0.035)
        for k in (-1, 0, 1):
            d = Vector((0.5 + 0.2 * k, 0, 0.9 - 0.5 * k))
            s.lathe([(0.03, 0), (0.09, 0.16), (0.004, 0.42)], mane, (-0.96, 0.32, 1.2), aim(d), line=0.035)
    with s.part("cloak", (0, 0.25, 1.3)):

        def cape(u, v):
            a = math.pi * u
            wide = 0.38 + 0.5 * v
            return -math.cos(a) * wide, 0.22 + 0.3 * math.sin(a) * (0.6 + v), 1.4 - 1.16 * v + 0.05 * math.sin(a * 6) * v

        s.cloth(cape, robe)
        s.tube([cape(i / 14, 0.98) for i in range(15)], [0.055] * 15, wave, steps=2, line=0.035)
    _legs(s, 0.24, 0.52, deep, scale, trim, width=0.17)
    with s.part("body", (0, 0, 0.52)):
        s.lathe([(0.42, 0.42), (0.47, 0.54), (0.42, 0.8), (0.52, 1.12), (0.4, 1.32), (0.2, 1.42)], deep, squash=0.86)
        s.on((0, 0, 1.06), (0.5, 0.43, 0.5), 0, 0, (0.26, 0.26, 0.06), scale, line=0.04)
        for j in range(3):
            for i in range(3 - j % 2):
                s.on((0, 0, 1.06), (0.55, 0.48, 0.5), (i - (1 if j % 2 == 0 else 0.5)) * 17, 14 - 13 * j, (0.075, 0.06, 0.04), wave if (i + j) % 2 else trim, line=0.025)
        s.lathe([(0.44, 0), (0.5, 0.03), (0.49, 0.13), (0.43, 0.16)], trim, (0, 0, 0.6), squash=0.88, line=0.045)
        s.on((0, 0, 0.68), (0.5, 0.44, 1), 0, 0, (0.12, 0.12, 0.06), wave, line=0.04)
        s.plate([(-0.14, 0.0), (0.14, 0.0), (0.2, -0.34), (0, -0.46), (-0.2, -0.34)], 0.05, robe, (0, -0.44, 0.62), (-8, 0, 0), line=0.045)
        for x in (-1, 1):
            s.lathe([(0.29, 0), (0.27, 0.1), (0.12, 0.22)], trim, (x * 0.48, 0, 1.18), (0, x * 24, 0), squash=0.9, line=0.05)
            s.lathe([(0.09, 0), (0.004, 0.26)], horn, (x * 0.6, 0, 1.36), (0, x * 36, 0), line=0.035)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.02, 1.84), (0.5, 0.46, 0.43)
        for i in range(9):
            a = math.radians(-20 + 27.5 * i)
            s.lathe([(0.17, 0), (0.14, 0.2), (0.006, 0.52)], mane, (0.36 * math.cos(a), 0.14, 1.84 + 0.34 * math.sin(a)), aim((math.cos(a), 0.25, math.sin(a))), squash=0.7, line=0.045)
        s.ball(c, r, scale)
        s.ball((0, -0.42, 1.7), (0.33, 0.28, 0.2), scale, line=0.045)
        s.ball((0, -0.45, 1.62), (0.29, 0.25, 0.13), belly, line=0.03)
        for x in (-1, 1):
            s.ball((x * 0.12, -0.67, 1.77), (0.06, 0.05, 0.05), scale, line=0.03)
            s.tube([(x * 0.2, -0.64, 1.7), (x * 0.52, -0.66, 1.76), (x * 0.72, -0.56, 1.52), (x * 0.86, -0.5, 1.66)], [0.045, 0.04, 0.03, 0.01], trim, line=0.03)
            s.lathe([(0.04, 0), (0.004, 0.12)], horn, (x * 0.17, -0.63, 1.62), (180, 0, 0), line=0)
            s.tube([(x * 0.2, 0.0, 2.16), (x * 0.36, 0.08, 2.46), (x * 0.3, 0.06, 2.72 + 0.05 * star)], [0.085, 0.07, 0.015], horn, line=0.045)
            s.tube([(x * 0.33, 0.07, 2.4), (x * 0.56, 0.05, 2.5), (x * 0.64, 0.03, 2.64)], [0.055, 0.045, 0.01], horn, line=0.04)
        _eyes(s, c, r, 25, 14, s.mat("#f2b200", 0.2), 0.95, brow=mane)
        if star > 1:
            s.lathe([(0.36, 0), (0.4, 0.03), (0.39, 0.1), (0.35, 0.12)], gold, (0, 0, 2.16), squash=0.95, line=0.04)
        s.ball((0, -0.36, 2.18), 0.085 + 0.012 * star, wave, line=0.04)
    with s.part("armB", (-0.42, 0, 1.22)):
        s.lathe([(0.14, 0), (0.18, 0.2), (0.25, 0.4)], robe, (-0.42, 0, 1.18), aim((-0.56, -0.44, -0.12)))
        hand = Vector((-0.84, -0.42, 1.04))
        s.ball(hand, 0.14, scale)
        pearl = hand + Vector((-0.04, -0.06, 0.32))
        s.ball(pearl, 0.17 + 0.015 * star, wave, line=0.045)
        s.ball(pearl + Vector((-0.05, -0.14, 0.06)), 0.045, mane, line=0)
    with s.part("armF", (0.42, 0, 1.22)):
        s.lathe([(0.14, 0), (0.18, 0.2), (0.24, 0.42)], robe, (0.42, 0, 1.18), aim((0.6, -0.44, -0.04)))
        x, y = 0.9, -0.48
        s.limb((x, y, 0.12), (x, y, 1.86), 0.05, 0.05, trim)
        s.lathe([(0.07, 0), (0.13, 0.05), (0.07, 0.14)], gold, (x, y, 1.8), line=0.04)
        for k in (-1, 0, 1):
            s.tube([(x, y, 1.88), (x + k * 0.23, y, 1.98), (x + k * 0.25, y, 2.18), (x + k * 0.21, y, 2.46 + 0.1 * (k == 0))], [0.055, 0.06, 0.06, 0.008], mane if star < 3 else wave, line=0.045)
        s.ball((x, y, 1.14), 0.135, scale)


def echo_thief(s, star=1):
    """Has no face of its own, and no moves either; borrows both."""
    cloak, deep = s.mat("#3d2a66", 0.7), s.mat("#1c1433", 0.8)
    mask, crack = s.mat("#f4f1ff", 0.3), s.mat("#4a3b7a", 0.4)
    glow, glass = s.mat("#ff5fd2", 0.15, 0, 1.7), s.mat("#a9e9ff", 0.08, 0.1, 0.75)
    gold = s.mat(*GOLD)
    trim = gold if star > 1 else s.mat("#9d8fc9", 0.35, 0.4)

    def shard(at, size, turn, mat=glass):
        s.plate([(x * size, z * size) for x, z in [(0, -0.6), (0.3, -0.05), (0.12, 0.55), (-0.2, 0.32), (-0.26, -0.2)]], 0.05, mat, at, (0, turn, 0), bevel=0.012, line=0.04)

    with s.part("orb", (0, 0.4, 1.6)):
        # Pieces of a mirror, each with someone else's trick in it.
        for i in range(3 + star):
            a = math.radians(-8 + 196 * i / (2 + star))
            shard((1.08 * math.cos(a), 0.44, 1.45 + 0.98 * math.sin(a)), 0.36 + 0.05 * (i % 2), 20 - 40 * (i % 3), glow if i % 3 == 1 else glass)
    with s.part("cloak", (0, 0.24, 1.4)):

        def cape(u, v):
            a = math.pi * u
            wide = 0.3 + 0.52 * v
            return -math.cos(a) * wide, 0.2 + 0.28 * math.sin(a) * (0.5 + v), 1.46 - 1.2 * v + 0.16 * abs(math.sin(a * 4)) * v

        s.cloth(cape, cloak, nu=32)
        s.tube([(0.2, 0.2, 1.36), (-0.4, 0.42, 1.3), (-0.86, 0.46, 1.5), (-1.12, 0.4, 1.36)], [0.1, 0.13, 0.12, 0.015], glow, line=0.045)
    _legs(s, 0.2, 0.52, deep, deep, trim, width=0.14)
    with s.part("body", (0, 0, 0.52)):
        s.lathe([(0.34, 0.46), (0.38, 0.56), (0.32, 0.82), (0.38, 1.1), (0.3, 1.3), (0.15, 1.4)], deep, squash=0.84)
        s.tube([(-0.32, -0.16, 1.24), (0, -0.36, 1.0), (0.32, -0.18, 0.74)], [0.055, 0.055, 0.055], trim, line=0.035)
        s.lathe([(0.35, 0), (0.4, 0.03), (0.39, 0.11), (0.34, 0.14)], cloak, (0, 0, 0.6), squash=0.86, line=0.04)
        s.on((0, 0, 0.67), (0.4, 0.34, 1), 0, 0, (0.1, 0.09, 0.05), glow, line=0.035)
        for x in (-1, 1):
            s.plate([(-0.12, 0), (0.12, 0), (0.1, -0.4), (0, -0.5), (-0.13, -0.36)], 0.05, cloak, (x * 0.19, -0.32, 0.64), (-8, 0, x * 16), line=0.045)
    with s.part("head", (0, 0, 1.38)):
        c, r = (0, -0.04, 1.8), (0.44, 0.42, 0.44)
        s.ball(c, r, deep)
        # The hood, open at the front, with a drooping tip.
        s.ball((0, 0.06, 1.86), (0.58, 0.54, 0.54), cloak, shape=lambda v: (v.x, max(v.y, -0.5 + 0.55 * max(0, 0.5 - v.z)), v.z))
        s.tube([(0, 0.1, 2.26), (-0.12, 0.3, 2.5), (-0.4, 0.4, 2.48), (-0.6, 0.4, 2.26)], [0.26, 0.2, 0.12, 0.02], cloak)
        s.ball((-0.62, 0.4, 2.2), 0.075, trim, line=0.04)
        m, q = (0, -0.1, 1.76), (0.4, 0.4, 0.42)
        s.ball(m, q, mask, shape=lambda v: (v.x * (1 - 0.22 * max(0, -v.z)), min(v.y, -0.15), v.z), line=0.045)
        s.on(m, q, 24, 6, (0.115, 0.13, 0.04), deep, line=0)
        s.on(m, q, 24, 6, (0.055, 0.075, 0.04), glow, out=0.03, line=0)
        s.on(m, q, -24, 6, (0.13, 0.03, 0.035), deep, roll=-10, line=0)
        s.tube([(-0.17, -0.45, 1.56), (0, -0.52, 1.5), (0.19, -0.44, 1.6)], [0.012, 0.024, 0.012], crack, line=0)
        s.tube([(-0.1, -0.4, 2.12), (-0.16, -0.47, 1.98), (-0.08, -0.5, 1.9)], [0.012, 0.016, 0.006], crack, line=0)
        if star > 1:
            s.on(m, q, 0, 42, (0.07, 0.09, 0.04), glow if star > 2 else gold, line=0.03)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.3, 0, 1.2)):
            hand = Vector((x * 0.74, -0.46, 1.02 if x < 0 else 1.18))
            s.limb((x * 0.32, 0, 1.2), hand, 0.12, 0.1, cloak)
            s.lathe([(0.12, 0), (0.145, 0.03), (0.12, 0.1)], trim, Vector((x * 0.6, -0.31, 1.08 if x < 0 else 1.18)), aim((x * 0.42, -0.46, 0)), line=0.035)
            s.ball(hand, 0.115, deep)
            s.lathe([(0.075, 0), (0.1, 0.04), (0.075, 0.09)], trim, hand + Vector((0, -0.02, 0.08)), line=0.035)
            s.plate([(0.0, 0), (0.1, 0.12), (0.1, 0.5), (0.0, 0.8 + 0.07 * star), (-0.08, 0.45), (-0.06, 0.1)], 0.06, glass if x < 0 or star < 3 else glow, hand + Vector((0, -0.02, 0.15)), (12, x * 16, 0), bevel=0.02, line=0.045)
