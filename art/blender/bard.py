"""The fifth Commander: a minstrel whose lute hits harder than most hammers."""

import math

from effects import thing
from kit import aim
from lords import _eyes


def _note(s, x, y, z, k, mat, double=False, line=0.05):
    s.ball((x, y, z), (0.15 * k, 0.08 * k, 0.115 * k), mat, (0, -20, 0), line=line)
    s.limb((x + 0.12 * k, y, z + 0.03 * k), (x + 0.12 * k, y, z + 0.62 * k), 0.035 * k, 0.035 * k, mat, line=line)
    if double:
        s.ball((x + 0.46 * k, y, z + 0.07 * k), (0.15 * k, 0.08 * k, 0.115 * k), mat, (0, -20, 0), line=line)
        s.limb((x + 0.58 * k, y, z + 0.1 * k), (x + 0.58 * k, y, z + 0.69 * k), 0.035 * k, 0.035 * k, mat, line=line)
        s.limb((x + 0.12 * k, y, z + 0.6 * k), (x + 0.58 * k, y, z + 0.67 * k), 0.07 * k, 0.07 * k, mat, line=line)
    else:
        s.tube([(x + 0.12 * k, y, z + 0.62 * k), (x + 0.3 * k, y, z + 0.46 * k), (x + 0.3 * k, y, z + 0.26 * k)], [0.06 * k, 0.05 * k, 0.01], mat, line=line)


def bard(s, star=1):
    """A coat with too many buttons, a hat with too much feather and a lute that is exactly right."""
    coat, dark = s.mat("#d6338f", 0.62), s.mat("#8e1f66", 0.7)
    cream, skin = s.mat("#fff1d6", 0.7), s.mat("#ffd9b8", 0.6)
    hair, boot = s.mat("#5a3524", 0.6), s.mat("#4a3148", 0.7)
    gold, teal = s.mat("#f0c04a", 0.28, 0.6), s.mat("#35c4b8", 0.5)
    wood, deep = s.mat("#d98a3d", 0.4), s.mat("#7b431c", 0.6)
    ink, glow = s.mat("#2a1420", 0.6), s.mat("#8ffff0", 0.1, 0, 1.6)

    with s.part("cloak", (0, 0.3, 1.38)):

        def cape(u, v):
            a = (u - 0.5) * 2
            return a * (0.4 + 0.42 * v) - 0.16 * v, 0.32 + 0.44 * v - 0.14 * a * a, 1.48 - 1.05 * v + 0.05 * math.sin(u * math.pi * 6) * v

        s.cloth(cape, teal, nu=30)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.5)):
            s.limb((x, 0, 0.54), (x, -0.02, 0.24), 0.15, 0.13, cream)
            s.lathe([(0.13, 0), (0.17, 0.05), (0.18, 0.2)], boot, (x, -0.02, 0.1))
            s.ball((x, -0.16, 0.1), (0.15, 0.26, 0.12), boot)
            s.ball((x, -0.42, 0.16), 0.06, gold, line=0.03)
    with s.part("body", (0, 0, 0.5)):
        s.lathe([(0.52, 0), (0.44, 0.26), (0.36, 0.46), (0.42, 0.7), (0.34, 0.9), (0.18, 0.98)], coat, (0, 0, 0.42), squash=0.84, wave=lambda a, i: (1 + 0.05 * math.sin(a * 8) * (i < 1), 0), seg=72)
        s.plate([(-0.13, 0), (0.13, 0), (0.2, 0.42), (-0.2, 0.42)], 0.06, cream, (0, -0.33, 0.84), (4, 0, 0), line=0.04)
        for z in (0.92, 1.05, 1.18):
            s.ball((0, -0.4, z), 0.032, gold, line=0.02)
        s.lathe([(0.37, 0), (0.41, 0.03), (0.41, 0.1), (0.37, 0.13)], dark, (0, 0, 0.8), squash=0.88, line=0.04)
        s.lathe([(0.24, 0), (0.36, 0.05), (0.3, 0.13)], cream, (0, 0.0, 1.3), squash=0.92, wave=lambda a, i: (1 + 0.12 * math.cos(a * 9) * (i == 1), 0), seg=72, line=0.045)
    with s.part("head", (0, 0, 1.42)):
        c, r = (0, -0.03, 1.88), (0.52, 0.48, 0.48)
        s.ball((0, 0.12, 1.9), (0.58, 0.5, 0.52), hair)
        for x in (-1, 1):
            s.tube([(x * 0.46, 0.0, 1.92), (x * 0.6, -0.04, 1.62), (x * 0.5, -0.1, 1.44), (x * 0.62, -0.1, 1.38)], [0.16, 0.15, 0.1, 0.02], hair, line=0.05)
        s.ball(c, r, skin)
        for x0, x1, z1 in [(-0.02, -0.4, 1.98), (0.04, -0.08, 2.08), (0.1, 0.38, 2.0)]:
            s.tube([(x0, -0.32, 2.3), ((x0 + x1) / 2, -0.5, 2.22), (x1, -0.49 + abs(x1) * 0.3, z1)], [0.1, 0.11, 0.012], hair, line=0.04)
        _eyes(s, c, r, 24, -3, s.mat("#1b9aa8", 0.15, 0, 0.3), 1.08, brow=hair)
        for x in (-1, 1):
            s.on(c, r, x * 40, -18, (0.09, 0.05, 0.03), s.mat("#ff9d86", 0.7), line=0)
        s.on(c, r, 0, -27, (0.13, 0.06, 0.04), s.mat("#8c2b3a", 0.6), line=0.025)
        s.on(c, r, 0, -23, (0.11, 0.025, 0.04), cream, out=0.02, line=0)
        # A wide hat, worn as if it had been thrown on.
        s.lathe([(0.02, 0.02), (0.62, 0.0), (0.66, 0.05), (0.48, 0.09)], coat, (-0.02, 0.06, 2.26), (-12, -13, 0), line=0.06)
        s.ball((-0.04, 0.1, 2.38), (0.45, 0.42, 0.26), coat, (-12, -13, 0))
        s.lathe([(0.45, 0), (0.47, 0.05), (0.45, 0.1)], gold, (-0.03, 0.08, 2.27), (-12, -13, 0), squash=0.94, line=0.035)
        s.tube([(0.36, 0.0, 2.36), (0.66, 0.1, 2.76), (0.42, 0.22, 3.04), (0.1, 0.28, 2.98)], [0.05, 0.15, 0.14, 0.012], teal, line=0.055)
        s.tube([(0.36, -0.03, 2.38), (0.64, -0.04, 2.74), (0.42, 0.06, 2.98)], [0.02, 0.025, 0.006], cream, line=0)
        s.ball((0.36, -0.1, 2.36), 0.07, glow, line=0.03)
    with s.part("armB", (-0.38, 0, 1.24)):
        s.lathe([(0.13, 0), (0.18, 0.2), (0.24, 0.42)], coat, (-0.36, 0, 1.24), aim((-0.5, -0.55, -0.42)))
        s.ball((-0.6, -0.36, 0.98), (0.12, 0.12, 0.12), skin)
    with s.part("armF", (0.38, 0, 1.24)):
        # The lute, neck up to the right.
        n = [(0.42 * math.cos(math.tau * i / 26) * (1 - 0.16 * math.sin(math.tau * i / 26)), 0.52 * math.sin(math.tau * i / 26)) for i in range(26)]
        s.plate(n, 0.26, deep, (0.18, -0.5, 0.88), (0, 42, 0), line=0.065)
        s.plate([(x * 0.86, z * 0.88) for x, z in n], 0.06, wood, (0.18, -0.66, 0.88), (0, 42, 0), line=0.025)
        s.ball((0.21, -0.69, 0.92), (0.12, 0.03, 0.12), ink, line=0.02)
        s.limb((0.48, -0.62, 1.2), (1.05, -0.62, 1.84), 0.065, 0.055, deep, line=0.05)
        s.box((1.13, -0.62, 1.94), (0.17, 0.12, 0.28), gold, (0, 42, 0), bevel=0.03, line=0.045)
        for k in (-1, 0, 1):
            s.limb((0.02 + 0.035 * k, -0.71, 0.66 - 0.035 * k), (1.06 + 0.03 * k, -0.7, 1.86 - 0.03 * k), 0.01, 0.01, cream, line=0)
        s.lathe([(0.13, 0), (0.18, 0.2), (0.24, 0.42)], coat, (0.36, 0, 1.24), aim((0.55, -0.62, 0.12)))
        s.ball((0.79, -0.58, 1.5), (0.12, 0.12, 0.12), skin)
    with s.part("orb", (0, 0, 1.4)):
        _note(s, -1.02, -0.1, 1.72, 0.62, glow, True, 0.045)
        _note(s, 1.0, 0.1, 2.36, 0.5, glow, False, 0.04)


# ---- skill icons -------------------------------------------------------------
def icon_volley(s):
    pink, gold, teal = s.mat("#ff6fbe", 0.25, 0, 0.45), s.mat("#ffd24a", 0.25, 0, 0.45), s.mat("#5ff0e0", 0.2, 0, 0.5)
    _note(s, -0.92, 0, -0.62, 1.5, pink, True, 0.08)
    _note(s, 0.36, -0.2, 0.06, 1.25, gold, False, 0.075)
    _note(s, 0.22, 0.1, -1.0, 0.95, teal, False, 0.07)


def icon_brisk(s):
    gold, pink = s.mat("#ffc93c", 0.25, 0, 0.35), s.mat("#ff6fbe", 0.3, 0, 0.35)
    white = s.mat("#ffffff", 0.3, 0, 0.5)
    _note(s, -0.42, -0.2, -0.75, 1.9, gold, False, 0.09)
    for i, (z, w) in enumerate(((0.55, 0.75), (0.1, 0.95), (-0.35, 0.7))):
        s.tube([(-1.12 - 0.02 * i, 0.1, z), (-1.12 + w * 0.5, 0.1, z + 0.02)], [0.02, 0.08], white, line=0.05)
    for z in (0.78, 0.42):
        s.tube([(0.2, 0.1, z - 0.1), (0.75, 0.1, z + 0.3), (1.1, 0.1, z + 0.34)], [0.17, 0.13, 0.01], pink, line=0.07)


def icon_lullaby(s):
    moon, blue = s.mat("#ffe79a", 0.3, 0, 0.5), s.mat("#8fb3ff", 0.25, 0, 0.45)
    ink = s.mat("#4a3b7a", 0.5)
    pts = [(-0.15 + 0.98 * math.cos(math.radians(a)), 0.98 * math.sin(math.radians(a))) for a in range(60, 301, 15)]
    s.tube([(x, 0, z) for x, z in pts], [0.02] + [0.1 + 0.24 * math.sin(math.pi * i / (len(pts) - 1)) for i in range(1, len(pts) - 1)] + [0.02], moon, line=0.09)
    s.tube([(-0.98, -0.36, 0.06), (-0.88, -0.4, -0.03), (-0.76, -0.36, 0.06)], [0.03, 0.035, 0.03], ink, line=0)
    _note(s, -0.02, -0.1, -0.32, 1.05, blue, True, 0.075)
    for x, z, k in ((0.62, 0.72, 0.12), (0.95, 0.42, 0.08)):
        s.ball((x, 0, z), k, moon, line=0.05)


def icon_encore(s):
    gold, pink, teal = s.mat("#ffc93c", 0.25, 0, 0.45), s.mat("#ff6fbe", 0.25, 0, 0.4), s.mat("#5ff0e0", 0.2, 0, 0.5)
    pts = []
    for i in range(10):
        a = math.pi / 2 + math.pi * i / 5
        k = 1.12 if i % 2 == 0 else 0.54
        pts.append((k * math.cos(a), k * math.sin(a)))
    s.plate(pts, 0.3, gold, (0, 0.1, 0.02), dome=0.16, line=0.1)
    _note(s, -0.36, -0.42, -0.42, 1.15, pink, True, 0.07)
    for x, z in ((-1.0, -0.72), (1.02, -0.7), (-0.92, 0.9), (0.94, 0.92)):
        s.ball((x, 0, z), 0.12, teal, line=0.05)


PICTURES = {
    "skill_note_volley": thing(icon_volley, 160, 2.9),
    "skill_brisk_song": thing(icon_brisk, 160, 2.9),
    "skill_lullaby": thing(icon_lullaby, 160, 3.1),
    "skill_encore": thing(icon_encore, 160, 2.85),
}
