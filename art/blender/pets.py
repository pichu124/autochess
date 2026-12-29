"""The small friends of the village: one of them comes along on each expedition."""

import math


def _face(s, c, r, eye, az=26, el=8, size=(0.12, 0.17, 0.05)):
    white = s.mat("#ffffff", 0.2, 0, 0.6)
    for x in (-1, 1):
        s.on(c, r, x * az, el, size, eye, line=0.03)
        s.on(c, r, x * (az - 4) + 3, el + 6, (size[0] * 0.36, size[1] * 0.32, 0.03), white, out=0.045, line=0)


def fox(s, star=1):
    """Carries home whatever lies around."""
    fur, cream = s.mat("#f0883a", 0.7), s.mat("#fff1dc", 0.75)
    dark, ink = s.mat("#5a3024", 0.7), s.mat("#1c1420", 0.25)
    scarf, bag = s.mat("#2fa38c", 0.7), s.mat("#a5713c", 0.75)
    gold = s.mat("#f2c14e", 0.25, 0.6)
    for name, x in (("legB", -0.24), ("legF", 0.24)):
        with s.part(name, (x, 0, 0.4)):
            s.limb((x, 0, 0.46), (x * 1.05, -0.06, 0.14), 0.15, 0.13, dark)
            s.ball((x * 1.06, -0.14, 0.09), (0.16, 0.21, 0.09), dark, line=0.05)
    with s.part("tail", (0, 0.3, 0.55)):
        s.tube([(0, 0.3, 0.55), (0.5, 0.46, 0.6), (0.86, 0.42, 1.05), (0.72, 0.38, 1.42)], [0.13, 0.27, 0.32, 0.18], fur)
        s.ball((0.7, 0.36, 1.5), (0.2, 0.18, 0.25), cream, (0, -22, 0), line=0.05)
    with s.part("body", (0, 0, 0.45)):
        s.ball((0, 0, 0.72), (0.42, 0.38, 0.44), fur, line=0.07)
        s.ball((0, -0.16, 0.72), (0.27, 0.28, 0.35), cream, line=0)
        s.ball((-0.42, -0.02, 0.62), (0.16, 0.2, 0.22), bag, line=0.05)
        s.ball((-0.48, -0.18, 0.66), 0.06, gold, line=0.03)
    with s.part("head", (0, 0, 1.1)):
        c, r = (0, -0.06, 1.42), (0.58, 0.5, 0.46)
        s.tube([(-0.36, -0.1, 1.06), (0, -0.42, 0.98), (0.36, -0.1, 1.06)], [0.11, 0.13, 0.11], scarf, line=0.045)
        for x in (-1, 1):
            s.plate([(-0.2, 0), (0.2, 0), (0.05, 0.56)], 0.16, fur, (x * 0.36, 0, 1.68), (0, x * 16, 0), line=0.06)
            s.plate([(-0.1, 0.05), (0.1, 0.05), (0.03, 0.34)], 0.08, dark, (x * 0.36, -0.08, 1.7), (0, x * 16, 0), line=0)
        s.ball(c, r, fur, line=0.075)
        for x in (-1, 1):
            s.ball((x * 0.27, -0.36, 1.27), (0.24, 0.17, 0.18), cream, line=0)
        s.ball((0, -0.55, 1.28), (0.16, 0.2, 0.12), cream, line=0.035)
        s.ball((0, -0.74, 1.34), (0.075, 0.06, 0.055), ink, line=0)
        _face(s, c, r, ink)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.34, 0, 0.9)):
            s.limb((x * 0.38, 0, 0.86), (x * 0.52, -0.08, 0.6), 0.12, 0.12, fur)
            s.ball((x * 0.54, -0.1, 0.54), 0.13, dark, line=0.045)


def owl(s, star=1):
    """Sees in the dark, and never misses a chest."""
    plume, pale = s.mat("#7c6bd6", 0.75), s.mat("#e9e4ff", 0.75)
    dark, ink = s.mat("#4b3f95", 0.75), s.mat("#171233", 0.2)
    amber, beak = s.mat("#ffd24a", 0.2, 0, 0.9), s.mat("#f59b2d", 0.45)
    brass = s.mat("#d9a441", 0.25, 0.7)
    for name, x in (("legB", -0.2), ("legF", 0.2)):
        with s.part(name, (x, 0, 0.4)):
            for t in (-1, 0, 1):
                s.limb((x, -0.1, 0.24), (x + t * 0.1, -0.28, 0.1), 0.06, 0.05, beak, line=0.035)
    with s.part("tail", (0, 0.3, 0.6)):
        for t in (-1, 0, 1):
            s.leaf((t * 0.1, 0.36, 0.62), 0.55, 0.14, dark, (-20, 180 + t * 18, 0), line=0.045)
    with s.part("body", (0, 0, 0.5)):
        s.ball((0, 0, 0.82), (0.56, 0.48, 0.6), plume, line=0.075)
        s.ball((0, -0.17, 0.74), (0.4, 0.35, 0.47), pale, line=0)
        for z, n in ((0.92, 3), (0.72, 4), (0.52, 3)):
            for i in range(n):
                s.on((0, -0.17, 0.74), (0.4, 0.35, 0.47), (i - (n - 1) / 2) * 26, (z - 0.74) * 110, (0.07, 0.05, 0.03), plume, line=0)
    with s.part("head", (0, 0, 1.25)):
        c, r = (0, -0.03, 1.48), (0.6, 0.5, 0.45)
        s.ball(c, r, plume, line=0.075)
        for x in (-1, 1):
            s.leaf((x * 0.36, 0, 1.74), 0.5, 0.17, dark, (0, x * 36, 0), line=0.055)
            s.on(c, r, x * 28, 3, (0.27, 0.27, 0.07), pale, line=0.045)
            s.on(c, r, x * 28, 3, (0.2, 0.2, 0.06), amber, out=0.05, line=0.03)
            s.on(c, r, x * 26, 3, (0.115, 0.13, 0.04), ink, out=0.1, line=0)
            s.on(c, r, x * 24 + 4, 9, (0.04, 0.045, 0.03), pale, out=0.14, line=0)
        s.on(c, r, 28, 3, (0.3, 0.3, 0.04), brass, out=-0.01, line=0.03)
        s.lathe([(0.1, 0), (0.07, 0.12), (0.005, 0.24)], beak, (0, -0.5, 1.44), (150, 0, 0), seg=12, line=0.04)
    for name, x in (("armB", -1), ("armF", 1)):
        with s.part(name, (x * 0.5, 0, 1.08)):
            s.leaf((x * 0.52, 0.14, 1.12), 0.84, 0.27, dark, (-14, x * 164, 0), line=0.06)
            s.leaf((x * 0.55, 0.08, 1.1), 0.58, 0.19, plume, (-14, x * 160, 0), line=0.045)


def turtle(s, star=1):
    """Steps in front of its friend, once per fight."""
    skin, belly = s.mat("#8bd17c", 0.6), s.mat("#fff0c2", 0.7)
    shell, plate = s.mat("#3c8f86", 0.45), s.mat("#65c2ae", 0.4)
    rim, ink = s.mat("#e2b04a", 0.3, 0.6), s.mat("#14242a", 0.25)
    steel, star_m = s.mat("#b8c7dc", 0.28, 0.7), s.mat("#ffe07a", 0.2, 0.2, 0.6)
    blush = s.mat("#f59a8c", 0.7)
    for name, x in (("legB", -0.3), ("legF", 0.3)):
        with s.part(name, (x, 0, 0.4)):
            s.limb((x, 0, 0.44), (x * 1.12, -0.08, 0.16), 0.18, 0.17, skin)
            s.ball((x * 1.14, -0.14, 0.1), (0.2, 0.24, 0.1), skin, line=0.05)
    with s.part("body", (0, 0, 0.5)):
        s.ball((0, 0.2, 0.86), (0.68, 0.5, 0.64), shell, line=0.08)
        for a in (-70, -35, 0, 35, 70):
            s.on((0, 0.2, 0.86), (0.68, 0.5, 0.64), a + 180, 30, (0.17, 0.17, 0.06), plate, line=0.035)
        s.lathe([(0.6, 0), (0.7, 0.05), (0.68, 0.15), (0.58, 0.19)], rim, (0, 0.12, 0.8), (76, 0, 0), squash=1.0, line=0.05)
        s.ball((0, -0.1, 0.74), (0.47, 0.34, 0.47), belly, line=0.06)
        for z in (0.62, 0.8):
            s.tube([(-0.34, -0.37, z), (0, -0.45, z - 0.03), (0.34, -0.37, z)], [0.012, 0.016, 0.012], rim, line=0)
    with s.part("head", (0, -0.05, 1.15)):
        c, r = (0, -0.16, 1.5), (0.5, 0.45, 0.42)
        s.ball(c, r, skin, line=0.075)
        s.lathe([(0.5, 0), (0.48, 0.16), (0.34, 0.33), (0.03, 0.42)], steel, (0, -0.13, 1.6), squash=0.92, line=0.06)
        s.lathe([(0.51, 0), (0.55, 0.03), (0.53, 0.1), (0.49, 0.12)], rim, (0, -0.13, 1.57), squash=0.92, line=0.04)
        s.ball((0, -0.13, 2.05), 0.09, rim, line=0.04)
        _face(s, c, r, ink, el=-1)
        for x in (-1, 1):
            s.on(c, r, x * 46, -17, (0.09, 0.05, 0.02), blush, line=0)
        s.tube([(-0.1, -0.6, 1.33), (0, -0.62, 1.29), (0.1, -0.6, 1.33)], [0.014, 0.02, 0.014], ink, line=0)
    with s.part("armB", (-0.42, 0, 0.9)):
        s.limb((-0.42, -0.08, 0.92), (-0.66, -0.3, 0.72), 0.14, 0.14, skin)
    with s.part("armF", (0.42, 0, 0.9)):
        s.limb((0.42, -0.1, 0.92), (0.62, -0.42, 0.8), 0.14, 0.14, skin)
        pts = [(-0.34, 0.34), (-0.34, -0.06), (0, -0.44), (0.34, -0.06), (0.34, 0.34), (0, 0.44)]
        s.plate([(x * 1.12, z * 1.12) for x, z in pts], 0.09, rim, (0.6, -0.54, 0.82), line=0.055)
        s.plate(pts, 0.12, steel, (0.6, -0.57, 0.82), line=0.02)
        s.plate([(math.sin(math.radians(-36 * i)) * (0.17 if i % 2 == 0 else 0.075), math.cos(math.radians(-36 * i)) * (0.17 if i % 2 == 0 else 0.075)) for i in range(10)], 0.06, star_m, (0.6, -0.65, 0.84), line=0.02)
