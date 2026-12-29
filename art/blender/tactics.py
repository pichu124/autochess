"""Things on the field that help whoever uses them: powder kegs, hiding places and old towers."""

import math

from scenery import picture


def _keg(s, rng):
    wood, dark = s.mat("#c0392b", 0.7), s.mat("#7d1f1a", 0.8)
    band = s.mat("#3b3f4d", 0.4, 0.6)

    def staves(a, i):
        return 1 - 0.035 * abs(math.sin(a * 8)) ** 6, 0

    s.lathe([(0.66, 0), (0.82, 0.4), (0.88, 0.85), (0.82, 1.3), (0.68, 1.68), (0.6, 1.68)], wood, wave=staves, seg=96)
    s.lathe([(0.6, 0), (0.1, 0.02)], dark, (0, 0, 1.64), line=0)
    for z, r in [(0.28, 0.8), (1.34, 0.835)]:
        s.lathe([(r, 0), (r + 0.045, 0.03), (r + 0.045, 0.15), (r, 0.18)], band, (0, 0, z), line=0.03)
    # A flame painted on the front.
    flame = [(0, 0.46), (0.13, 0.26), (0.09, 0.2), (0.24, 0.02), (0.2, -0.2), (0, -0.32), (-0.2, -0.2), (-0.24, 0.02), (-0.1, 0.12)]
    s.plate(flame, 0.05, s.mat("#ffc93c", 0.5, 0, 0.25), (0, -0.88, 0.84), bevel=0.02)
    s.plate([(x * 0.45, y * 0.45 - 0.1) for x, y in flame], 0.05, s.mat("#fff3c4", 0.5, 0, 0.3), (0, -0.92, 0.84), bevel=0.01, line=0)
    s.tube([(0.15, 0, 1.62), (0.2, -0.05, 1.95), (0.42, -0.1, 2.05), (0.5, -0.1, 2.24)], [0.05, 0.045, 0.04, 0.035], s.mat("#e8d9b0", 0.9))
    s.ball((0.52, -0.1, 2.3), 0.09, s.mat("#ffb02e", 0.4, 0, 1.4), line=0)


def _thicket(s, rng):
    greens = ["#1c5f38", "#247a44", "#2f9150", "#43ab61"]
    for i, (x, y, z, r) in enumerate([(-0.95, 0.25, 0.42, 0.5), (0.95, 0.25, 0.42, 0.5), (-0.4, 0.5, 0.62, 0.62), (0.45, 0.5, 0.6, 0.6)]):
        s.rock((x, y, z), (r, r * 0.9, r * 0.9), s.mat(greens[i % 2], 0.95), seed=i + 3, rough=0.32, detail=3, bevel=0)
    for i in range(26):
        a = (i / 25 - 0.5) * 2
        lean = a * 0.7 + rng.uniform(-0.12, 0.12)
        h = 1.7 - 0.75 * a * a + rng.uniform(-0.22, 0.2)
        x, y = a * 1.05, rng.uniform(-0.62, 0.1)
        s.tube([(x, y, 0), (x + lean * 0.3, y - 0.05, h * 0.55), (x + lean * 0.95, y - 0.15, h)], [0.13, 0.12, 0.01], s.mat(greens[1 + i % 3], 0.9), seg=8, line=0.045)
    # A pair of eyes looks out.
    for x in (-0.17, 0.17):
        s.ball((x, -0.86, 0.78), (0.12, 0.07, 0.14), s.mat("#fff7d6", 0.3, 0, 0.3), line=0.03)
        s.ball((x + 0.02, -0.93, 0.77), (0.05, 0.03, 0.075), s.mat("#13251a", 0.4), line=0)


def _tower(lit):
    def build(s, rng):
        stone, pale, dark = s.mat("#75809a", 0.92), s.mat("#929db5", 0.92), s.mat("#4d566d", 0.94)
        gem = s.mat("#4fe3ff" if lit else "#59637a", 0.25, 0, 0.9 if lit else 0)
        s.box((0, 0, 0.14), (1.5, 1.3, 0.28), dark, bevel=0.06)
        s.lathe([(0.62, 0), (0.5, 0.35), (0.46, 1.25), (0.62, 1.5), (0.62, 1.66), (0.3, 1.66)], stone, (0, 0, 0.26), seg=8, squash=0.95)
        for i in range(4):
            a = math.radians(45 + 90 * i)
            s.box((0.5 * math.cos(a), 0.46 * math.sin(a), 2.02), (0.26, 0.24, 0.32), pale, (0, 0, math.degrees(a)), bevel=0.04)
        for z in (0.7, 1.15):
            s.box((0.12 if z < 1 else -0.14, -0.47, z), (0.34, 0.08, 0.2), pale, bevel=0.03, line=0.02)
        s.lathe([(0.001, 0), (0.26, 0.3), (0.001, 0.86)], gem, (0, 0, 2.05), seg=6)
        if lit:
            for i in range(3):
                a = math.radians(-90 + 120 * i)
                s.rock((0.62 * math.cos(a), 0.55 * math.sin(a), 2.62), 0.07, gem, seed=i, bevel=0, line=0.02)
        else:
            s.tube([(-0.5, -0.36, 1.9), (-0.42, -0.5, 1.45), (-0.5, -0.5, 1.0), (-0.36, -0.52, 0.66)], [0.05, 0.05, 0.045, 0.01], s.mat("#4d9a4c", 0.95), line=0.03)
        s.rock((0.85, -0.5, 0.14), (0.24, 0.2, 0.18), stone, seed=3, bevel=0.02)

    return build


PICTURES = {
    "tactic_keg": picture(_keg, 128),
    "tactic_thicket": picture(_thicket, 160, scale=0.8),
    "tactic_tower": picture(_tower(False), 192, scale=0.9),
    "tactic_tower_lit": picture(_tower(True), 192, scale=0.9),
}
