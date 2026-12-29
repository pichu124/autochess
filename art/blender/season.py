"""What the villagers put up for the holidays: Tết, the Mid-Autumn night and Christmas."""

import math

from scenery import picture


def _bow(s, x, y, z, k, mat):
    for e in (-1, 1):
        s.ball((x + e * 0.13 * k, y, z), (0.14 * k, 0.06 * k, 0.09 * k), mat, (0, e * 24, 0), line=0.035)
    s.ball((x, y - 0.03, z), 0.055 * k, mat, line=0.03)


# ---- Tết ---------------------------------------------------------------------
def _peach_tree(s, rng):
    bark = s.mat("#6b4030", 0.85)
    s.lathe([(0.5, 0), (0.56, 0.3), (0.44, 0.42)], s.mat("#c8443a", 0.4), (0, 0, 0))
    s.ball((0, 0, 0.4), (0.42, 0.4, 0.1), s.mat("#4d3526", 0.95), line=0)
    s.tube([(0, 0, 0.35), (0.1, 0, 0.9), (-0.08, 0, 1.45), (0.05, 0, 2.1)], [0.14, 0.12, 0.09, 0.03], bark)
    tips = []
    for x, z, y in ((-0.85, 1.75, 0.1), (0.9, 1.85, 0), (-0.55, 2.35, -0.1), (0.55, 2.5, 0.1), (-0.95, 1.25, -0.1), (0.85, 1.2, -0.1)):
        s.tube([(0, 0, z * 0.55), (x * 0.5, y, z * 0.85), (x, y, z)], [0.08, 0.055, 0.02], bark, line=0.05)
        tips += [(x * t, y - 0.12, z * (0.55 + 0.45 * t)) for t in (0.45, 0.7, 1.0)]
    tips += [(0.05, -0.12, 2.15), (0, -0.15, 1.7), (-0.2, -0.15, 2.0)]
    for i, (x, y, z) in enumerate(tips):
        tone = s.mat(["#ff86b4", "#ffb3cf", "#ff6a9f"][i % 3], 0.7)
        for k in range(3):
            a = math.tau * k / 3 + i
            s.ball((x + 0.13 * math.cos(a), y - 0.03 * k, z + 0.13 * math.sin(a)), 0.13, tone, line=0.04)
        s.ball((x, y - 0.16, z), 0.05, s.mat("#ffe27a", 0.5), line=0)
    for x, z in ((-0.62, 1.4), (0.62, 1.45)):
        s.box((x, -0.2, z), (0.2, 0.05, 0.3), s.mat("#e23a34", 0.5), bevel=0.02, line=0.04)
        s.ball((x, -0.24, z), 0.05, s.mat("#ffd65a", 0.3, 0.5), line=0)


def _kumquat(s, rng):
    s.lathe([(0.42, 0), (0.6, 0.12), (0.56, 0.5), (0.62, 0.6)], s.mat("#3b78c4", 0.3), (0, 0, 0))
    s.lathe([(0.585, 0), (0.6, 0.06), (0.575, 0.12)], s.mat("#f4f6ff", 0.4), (0, 0, 0.24), line=0.03)
    for i, (z, r) in enumerate(((0.95, 0.66), (1.4, 0.56), (1.82, 0.42), (2.16, 0.26))):
        s.rock((0, 0, z), (r, r * 0.9, 0.34), s.mat(["#2f8f46", "#38a052"][i % 2], 0.85), seed=i + 5, rough=0.18, detail=3)
        n = 6 - i
        for k in range(n):
            a = math.radians(-65 + 130 * k / max(1, n - 1)) + 0.12 * (i % 2)
            s.ball((r * 0.95 * math.sin(a), -r * 0.88 * math.cos(a), z - 0.04 + 0.1 * (k % 2)), 0.12, s.mat("#ff9a1f", 0.35, 0, 0.12), line=0.045)


def _red_lantern(s, rng):
    red, gold, wood = s.mat("#e2332d", 0.45, 0, 0.5), s.mat("#ffcf4a", 0.3, 0.5), s.mat("#6b4030", 0.85)
    s.tube([(0.5, 0.1, 0), (0.52, 0.1, 1.6), (0.36, 0.1, 2.2), (-0.12, 0.05, 2.3)], [0.08, 0.075, 0.06, 0.05], wood)
    s.limb((-0.12, 0, 2.3), (-0.12, 0, 2.0), 0.02, 0.02, gold, line=0.03)
    s.ball((-0.12, 0, 1.5), (0.52, 0.48, 0.42), red)
    for k in (-2, -1, 0, 1, 2):
        x = 0.2 * k
        s.tube([(-0.12 + x * 0.5, -0.36, 1.86), (-0.12 + x * 1.12, -0.49 + 0.05 * abs(k), 1.5), (-0.12 + x * 0.5, -0.36, 1.14)], [0.014] * 3, gold, line=0)
    for z in (1.88, 1.04):
        s.lathe([(0.24, 0), (0.26, 0.05), (0.22, 0.1)], gold, (-0.12, 0, z), line=0.045)
    for k in (-1, 0, 1):
        s.limb((-0.12 + 0.07 * k, -0.02, 1.04), (-0.12 + 0.1 * k, -0.02, 0.62), 0.03, 0.035, red, line=0.035)


def _banh_chung(s, rng):
    leaf, dark, tie = s.mat("#4d9a4a", 0.7), s.mat("#3a7d3c", 0.75), s.mat("#f3e2b0", 0.7)
    for x, y, z, r in ((-0.42, 0.05, 0.24, 6), (0.46, 0, 0.24, -8), (0.02, 0, 0.72, 14)):
        s.box((x, y, z), (0.82, 0.74, 0.44), leaf if z > 0.5 else dark, (0, 0, r), bevel=0.07)
        for k in (-0.17, 0.17):
            s.box((x + k, y, z), (0.07, 0.8, 0.48), tie, (0, 0, r), bevel=0.02, line=0.025)
        s.box((x, y, z), (0.88, 0.07, 0.48), tie, (0, 0, r), bevel=0.02, line=0.025)
    s.box((0.02, -0.43, 0.74), (0.24, 0.04, 0.24), s.mat("#e2332d", 0.5), (0, 45, 14), bevel=0.02, line=0.035)


# ---- Mid-Autumn ----------------------------------------------------------------
def _star(r, k=0.42, n=5):
    return [((r if i % 2 == 0 else r * k) * math.cos(math.pi / 2 + math.pi * i / n), (r if i % 2 == 0 else r * k) * math.sin(math.pi / 2 + math.pi * i / n)) for i in range(2 * n)]


def _star_lantern(s, rng):
    red, gold, glow = s.mat("#ff4d4a", 0.35, 0, 0.6), s.mat("#ffd24a", 0.3, 0, 0.7), s.mat("#7cf0b8", 0.3, 0, 0.6)
    s.limb((0, 0.05, 0), (0, 0.05, 1.3), 0.055, 0.05, s.mat("#c79a55", 0.7))
    s.tube([(0.86 * math.cos(math.tau * i / 24), 0.05, 1.75 + 0.86 * math.sin(math.tau * i / 24)) for i in range(25)], [0.05] * 25, gold, steps=2, line=0.05)
    s.plate(_star(0.86), 0.2, red, (0, 0, 1.75), dome=0.14)
    s.plate(_star(0.4), 0.06, gold, (0, -0.2, 1.75), line=0.03)
    for i in range(5):
        a = math.pi / 2 + math.tau * i / 5
        for k in (-0.12, 0.12):
            s.limb((0.9 * math.cos(a) + k * 0.4, 0, 1.75 + 0.9 * math.sin(a)), (1.1 * math.cos(a + k), 0, 1.75 + 1.1 * math.sin(a + k)), 0.025, 0.035, glow, line=0.03)


def _carp_lantern(s, rng):
    orange, cream, gold = s.mat("#ff8a2b", 0.35, 0, 0.5), s.mat("#fff0c8", 0.4, 0, 0.4), s.mat("#ffd24a", 0.3, 0, 0.6)
    ink = s.mat("#2a1420", 0.5)
    s.limb((0, 0.1, 0), (0, 0.1, 1.2), 0.05, 0.05, s.mat("#c79a55", 0.7))
    s.ball((-0.1, 0, 1.45), (0.72, 0.36, 0.42), orange, (0, 14, 0))
    s.ball((-0.18, -0.1, 1.33), (0.56, 0.3, 0.28), cream, (0, 14, 0), line=0)
    for i in range(3):
        for j in range(2):
            s.ball((-0.08 + 0.2 * i, -0.33 + 0.03 * i, 1.56 - 0.17 * j - 0.03 * i), (0.09, 0.04, 0.08), gold, line=0.025)
    s.plate([(0, 0), (0.55, 0.42), (0.42, 0.0), (0.55, -0.42)], 0.1, orange, (0.5, 0, 1.3))
    s.plate([(-0.25, 0), (0.25, 0), (0.12, 0.3), (-0.1, 0.36)], 0.08, gold, (0, 0, 1.8))
    s.ball((-0.56, -0.26, 1.6), 0.11, cream, line=0.04)
    s.ball((-0.59, -0.36, 1.61), 0.055, ink, line=0)
    s.ball((-0.8, -0.04, 1.54), (0.07, 0.12, 0.09), s.mat("#e2332d", 0.4), line=0.035)


def _mooncakes(s, rng):
    crust, light = s.mat("#d9893a", 0.5), s.mat("#f0b35c", 0.5)
    s.lathe([(0.5, 0), (0.98, 0.08), (1.02, 0.14), (0.9, 0.14)], s.mat("#e8eefc", 0.25), (0, 0, 0))
    for x, y, z in ((-0.42, 0.1, 0.14), (0.42, 0.1, 0.14), (0, -0.22, 0.14), (0, 0.02, 0.5)):
        s.lathe([(0.36, 0), (0.4, 0.05), (0.4, 0.28), (0.34, 0.34), (0.02, 0.34)], crust, (x, y, z), wave=lambda a, i: (1 + 0.055 * math.cos(a * 10), 0), seg=80)
        s.lathe([(0.24, 0), (0.24, 0.035), (0.17, 0.035), (0.17, 0)], light, (x, y, z + 0.34), seg=28, line=0.02)
        s.ball((x, y, z + 0.35), (0.09, 0.09, 0.04), light, line=0.02)


def _paper_lantern(s, rng):
    wood = s.mat("#6b4030", 0.85)
    for x, z, tone in ((-0.62, 1.25, "#ffb52e"), (0, 1.0, "#ff6f61"), (0.62, 1.25, "#58d4c0")):
        s.limb((x, 0, 2.0), (x, 0, z + 0.3), 0.015, 0.015, wood, line=0.02)
        s.ball((x, 0, z), (0.29, 0.27, 0.31), s.mat(tone, 0.4, 0, 0.7), line=0.06)
        for e in (0.28, -0.32):
            s.lathe([(0.13, 0), (0.13, 0.06)], wood, (x, 0, z + e), seg=16, line=0.03)
    for x in (-1.02, 1.02):
        s.limb((x, 0.05, 0), (x, 0.05, 2.15), 0.07, 0.06, wood)
    s.tube([(-1.02, 0.02, 2.1), (0, 0.02, 1.95), (1.02, 0.02, 2.1)], [0.03, 0.03, 0.03], wood, line=0.035)


# ---- Christmas -------------------------------------------------------------------
def _christmas_tree(s, rng):
    s.limb((0, 0, 0), (0, 0, 0.5), 0.17, 0.15, s.mat("#6b4030", 0.85))
    green, snow, gold = [s.mat("#227a49", 0.85), s.mat("#2b8f56", 0.85)], s.mat("#f6fbff", 0.8), s.mat("#ffd24a", 0.25, 0, 1.2)
    tones = [s.mat(c, 0.2, 0, 0.6) for c in ("#ff4d4a", "#ffd24a", "#5cc8ff", "#ff8fd0")]
    for i, (z, r) in enumerate(((0.35, 0.95), (0.88, 0.75), (1.36, 0.54), (1.78, 0.34))):
        s.lathe([(r, 0), (r * 0.92, 0.07), (0.05, 0.85 - 0.1 * i)], green[i % 2], (0, 0, z), wave=lambda a, k: (1 + 0.07 * math.cos(a * 8) * (k < 2), 0), seg=72)
        n = 5 - i if i < 3 else 2
        for k in range(n):
            a = math.radians(-62 + 124 * k / max(1, n - 1))
            s.ball((r * 0.96 * math.sin(a), -r * 0.94 * math.cos(a), z + 0.06), 0.1, tones[(i * 2 + k) % 4], line=0.04)
            if k % 2 == 0:
                s.ball((r * 0.6 * math.sin(a + 0.25), -r * 0.62 * math.cos(a + 0.25), z + 0.4), (0.15, 0.08, 0.06), snow, line=0)
    s.plate(_star(0.27, 0.45), 0.1, gold, (0, 0, 2.66), dome=0.06, line=0.05)


def _presents(s, rng):
    for x, y, z, w, h, tone, tie, r in ((-0.48, 0.12, 0.34, 0.86, 0.68, "#e2433f", "#ffd24a", 8), (0.5, 0.05, 0.27, 0.74, 0.54, "#3f8fe0", "#ffffff", -10), (-0.42, 0.1, 0.9, 0.56, 0.42, "#37a866", "#ff8fd0", -6), (0.1, -0.5, 0.18, 0.46, 0.36, "#a26be8", "#ffd24a", 14)):
        band = s.mat(tie, 0.4)
        s.box((x, y, z), (w, w * 0.9, h), s.mat(tone, 0.5), (0, 0, r), bevel=0.04)
        s.box((x, y, z), (w * 0.17, w * 0.93, h + 0.03), band, (0, 0, r), bevel=0.01, line=0.02)
        _bow(s, x, y - 0.05, z + h / 2 + 0.07, 1.3 * w, band)


def _snowman(s, rng):
    snow, coal, red = s.mat("#f4f9ff", 0.85), s.mat("#26203a", 0.5), s.mat("#e2433f", 0.7)
    s.ball((0, 0, 0.5), (0.62, 0.58, 0.54), snow)
    s.ball((0, -0.02, 1.32), (0.45, 0.42, 0.42), snow)
    s.lathe([(0.34, 0), (0.42, 0.06), (0.4, 0.16), (0.3, 0.18)], red, (0, 0, 0.94), line=0.06)
    s.tube([(0.24, -0.34, 1.02), (0.32, -0.52, 0.78), (0.28, -0.56, 0.55)], [0.1, 0.1, 0.09], red, line=0.055)
    for x in (-0.15, 0.15):
        s.ball((x, -0.4, 1.42), (0.05, 0.03, 0.065), coal, line=0)
    s.lathe([(0.065, 0), (0.005, 0.34)], s.mat("#ff8a2b", 0.6), (0, -0.4, 1.3), (95, 0, 0), seg=12, line=0.035)
    s.tube([(-0.14, -0.41, 1.17), (0, -0.44, 1.12), (0.14, -0.41, 1.17)], [0.015, 0.022, 0.015], coal, line=0)
    for z in (0.42, 0.66):
        s.ball((0, -0.58, z), 0.05, coal, line=0)
    s.lathe([(0.38, 0), (0.4, 0.05), (0.26, 0.07), (0.27, 0.42), (0.02, 0.44)], coal, (0.03, 0, 1.64), (0, 10, 0), line=0.05)
    s.lathe([(0.275, 0), (0.28, 0.09)], red, (0.035, 0, 1.73), (0, 10, 0), line=0.03)
    for e in (-1, 1):
        s.tube([(e * 0.52, 0, 0.72), (e * 0.85, -0.05, 1.0), (e * 1.02, -0.05, 1.22)], [0.045, 0.04, 0.02], s.mat("#6b4030", 0.9), line=0.04)


def _candy_canes(s, rng):
    white, red = s.mat("#fffaf5", 0.3), s.mat("#e2433f", 0.3)
    for x, e in ((-0.3, -1), (0.3, 1)):
        path = [(x, 0, 0.0), (x, 0, 0.6), (x, 0, 1.25)] + [(x + e * (0.3 - 0.3 * math.cos(a)), 0, 1.25 + 0.34 * math.sin(a)) for a in (0.8, 1.6, 2.4, 3.1)]
        s.tube(path, [0.11] * len(path), white)
        for z in (0.2, 0.55, 0.9, 1.22):
            s.lathe([(0.122, 0), (0.122, 0.13)], red, (x, 0, z), (0, 16 * e, 0), seg=16, line=0)
    _bow(s, 0, -0.14, 0.72, 2.0, s.mat("#2f9e5a", 0.5))


PROPS = {
    "prop_tet_peach": picture(_peach_tree),
    "prop_tet_kumquat": picture(_kumquat, 192),
    "prop_tet_lantern": picture(_red_lantern, 192),
    "prop_tet_cake": picture(_banh_chung, 128),
    "prop_moon_star": picture(_star_lantern, 192),
    "prop_moon_carp": picture(_carp_lantern, 192),
    "prop_moon_cake": picture(_mooncakes, 128),
    "prop_moon_garland": picture(_paper_lantern, 192),
    "prop_noel_tree": picture(_christmas_tree),
    "prop_noel_gift": picture(_presents, 192),
    "prop_noel_snowman": picture(_snowman, 192),
    "prop_noel_cane": picture(_candy_canes, 128),
}
