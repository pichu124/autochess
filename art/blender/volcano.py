"""The sleeping volcano: foes that hatched in the ash, a dragon older than the mountain, and a turtle who came for the bath."""

import math

from abyss import _shard
from bastion import _spot
from effects import thing
from kit import aim
from scenery import _soil, _wrap, picture, tile


def basalt_beetle(s, star=1):
    """Rolls embers uphill all day. They roll back down all night."""
    shell, seam = s.mat("#4b3f4a", 0.75), s.mat("#ff7a24", 0.2, 0, 2.4)
    under, horn = s.mat("#2b2430", 0.7), s.mat("#7a6a72", 0.6)
    eye = s.mat("#ffe27a", 0.1, 0, 2.4)
    for name, k in (("legB", -1), ("legF", 1)):
        with s.part(name, (k * 0.5, 0, 0.55)):
            for i, y in enumerate((0.3, 0.0, -0.3)):
                s.tube([(k * 0.5, y, 0.55), (k * (0.98 + 0.04 * i), y * 1.3, 0.62), (k * (1.1 + 0.05 * i), y * 1.5, 0.05)], [0.13, 0.12, 0.05], under, steps=3, line=0.065)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, 0.02, 0.62), (0.76, 0.7, 0.36), under, line=0.08)
        s.rock((0, 0.12, 0.92), (0.86, 0.78, 0.66), shell, seed=4, rough=0.12, detail=2, line=0.09)
        for pts in ([(-0.5, -0.5, 1.18), (-0.16, -0.62, 1.3), (0.04, -0.46, 1.5), (0.4, -0.52, 1.24)], [(0.04, -0.46, 1.5), (-0.05, 0.0, 1.62)], [(-0.7, -0.3, 0.86), (-0.42, -0.6, 0.94)], [(0.68, -0.34, 0.9), (0.44, -0.62, 0.82)]):
            s.tube(pts, [0.03] + [0.055] * (len(pts) - 2) + [0.02], seam, steps=3, line=0)
        for x, y, h in ((-0.34, 0.2, 0.5), (0.3, 0.26, 0.6), (0.0, 0.44, 0.44)):
            _shard(s, (x, y, 1.4), (x * 0.5, 0.3, 1), 0.17, h, shell)
    with s.part("head", (0, -0.5, 0.8)):
        s.ball((0, -0.72, 0.74), (0.44, 0.34, 0.32), horn, line=0.08)
        for x in (-1, 1):
            s.ball((x * 0.2, -0.99, 0.82), (0.1, 0.06, 0.1), eye, line=0.04)
            s.ball((x * 0.2, -1.04, 0.82), (0.035, 0.03, 0.06), under, line=0)
            s.ball((x * 0.21, -0.97, 0.95), (0.16, 0.08, 0.05), under, (0, x * -20, 0), line=0.03)
            s.tube([(x * 0.22, -0.98, 0.58), (x * 0.36, -1.24, 0.54), (x * 0.1, -1.36, 0.6)], [0.09, 0.07, 0.01], shell, line=0.05)
        s.tube([(0, -0.8, 1.0), (0, -1.04, 1.3), (0, -0.98, 1.66)], [0.15, 0.11, 0.02], shell, line=0.07)


def cinder_bat(s, star=1):
    """A spark that learned to fly and never learned to land."""
    fur, belly = s.mat("#5a3542", 0.8), s.mat("#c9665a", 0.7)
    web, fire = s.mat("#d9482b", 0.5, 0, 0.35), s.mat("#ffb23e", 0.1, 0, 2.2)
    ink, white = s.mat("#23121c", 0.4), s.mat("#fff6dc", 0.4)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.36, 0.1, 1.2)):
            tips = [(1.62, 1.96), (1.5, 1.2), (1.06, 0.84), (0.6, 0.86)]
            outline = [(0.3, 1.34), (0.86, 1.98), tips[0], (1.4, 1.5), tips[1], (1.18, 1.1), tips[2], (0.82, 0.98), tips[3], (0.34, 1.0)]
            pts = [(k * x, z) for x, z in outline]
            s.plate(pts if k < 0 else pts[::-1], 0.06, web, (0, 0.2, 0), bevel=0.015, line=0.075)
            s.tube([(k * 0.3, 0.16, 1.26), (k * 0.86, 0.16, 1.98), (k * 1.62, 0.16, 1.98)], [0.1, 0.08, 0.02], fur, steps=3, line=0.06)
            for x, z in tips[1:3]:
                s.tube([(k * 0.86, 0.15, 1.92), (k * x, 0.15, z)], [0.045, 0.012], fur, steps=3, line=0.035)
    with s.part("tail", (0, 0.2, 0.8)):
        s.tube([(0, 0.2, 0.82), (0.05, 0.24, 0.5), (-0.1, 0.2, 0.26)], [0.12, 0.08, 0.04], fur, line=0.055)
        s.lathe([(0.02, 0), (0.15, 0.14), (0.005, 0.46)], fire, (-0.1, 0.18, 0.28), (180, 0, 0), seg=12, line=0.045)
    with s.part("body", (0, 0, 1.0)):
        s.ball((0, 0, 1.16), (0.52, 0.46, 0.5), fur, line=0.08)
        s.ball((0, -0.2, 1.04), (0.34, 0.32, 0.34), belly, line=0.04)
        for x in (-1, 1):
            s.ball((x * 0.16, -0.34, 0.68), (0.09, 0.14, 0.07), ink, line=0.04)
    with s.part("head", (0, -0.05, 1.5)):
        c, r = (0, -0.1, 1.72), (0.5, 0.44, 0.42)
        for x in (-1, 1):
            s.lathe([(0.2, 0), (0.24, 0.2), (0.01, 0.66)], fur, (x * 0.3, 0.02, 1.96), (0, x * 20, 0), seg=14, squash=0.5, line=0.065)
            s.lathe([(0.12, 0), (0.14, 0.16), (0.01, 0.44)], web, (x * 0.31, -0.09, 1.99), (0, x * 20, 0), seg=14, squash=0.3, line=0)
        s.ball(c, r, fur, line=0.08)
        for x in (-1, 1):
            s.on(c, r, x * 24, 5, (0.14, 0.16, 0.06), fire, line=0.05)
            s.on(c, r, x * 22, 5, (0.05, 0.09, 0.04), ink, out=0.06, line=0)
            s.on(c, r, x * 26, 25, (0.17, 0.05, 0.06), ink, out=0.03, roll=x * 22, line=0)
            s.lathe([(0.05, 0), (0.004, 0.16)], white, (x * 0.12, -0.52, 1.54), (180, 0, 0), seg=8, line=0.03)
        s.ball((0, -0.55, 1.68), (0.09, 0.06, 0.06), ink, line=0)
        s.tube([(-0.2, -0.5, 1.56), (0, -0.55, 1.52), (0.2, -0.5, 1.56)], [0.015, 0.025, 0.015], ink, line=0)
        s.lathe([(0.02, 0), (0.15, 0.13), (0.005, 0.5)], fire, (0, -0.04, 2.08), seg=12, line=0.045)


def ancient_dragon(s, star=1):
    """Fell asleep before the mountain grew over him. Wakes up in a very bad mood."""
    scale, deep = s.mat("#8e2f2a", 0.55, 0.1), s.mat("#4c1d25", 0.65, 0.1)
    belly, claw = s.mat("#f0b75c", 0.55), s.mat("#fff0d2", 0.3, 0.1)
    rock, moss = s.mat("#51464f", 0.85), s.mat("#6f8a45", 0.9)
    lava, web = s.mat("#ff7a1f", 0.12, 0, 2.3), s.mat("#d4572a", 0.5, 0, 0.3)
    eye, ink = s.mat("#ffe95c", 0.1, 0, 2.6), s.mat("#240d12", 0.5)
    beard = s.mat("#e9dcc6", 0.8)

    with s.part("tail", (-0.3, 0.35, 0.6)):
        s.tube([(-0.2, 0.35, 0.6), (-0.82, 0.42, 0.34), (-1.34, 0.2, 0.36), (-1.52, 0.0, 0.8)], [0.38, 0.3, 0.2, 0.11], scale, line=0.085)
        s.rock((-1.54, -0.02, 0.98), (0.32, 0.28, 0.32), rock, seed=9, rough=0.24, line=0.075)
        for x, z, h in ((-0.66, 0.66, 0.34), (-1.02, 0.56, 0.3)):
            _shard(s, (x, 0.3, z), (-0.25, 0, 1), 0.13, h, rock)
        s.tube([(-1.68, -0.24, 1.0), (-1.52, -0.3, 1.06), (-1.4, -0.26, 0.92)], [0.02, 0.05, 0.02], lava, steps=3, line=0)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.4, 0.3, 1.6)):
            tips = [(1.72, 2.7), (1.82, 1.88), (1.48, 1.24), (0.92, 1.08)]
            outline = [(0.36, 1.66), (0.92, 2.5), tips[0], (1.54, 2.18), tips[1], (1.44, 1.58), tips[2], (1.08, 1.34), tips[3], (0.38, 1.26)]
            pts = [(k * x, z) for x, z in outline]
            s.plate(pts if k < 0 else pts[::-1], 0.08, web, (0, 0.44, 0), bevel=0.015, line=0.085)
            s.tube([(k * 0.34, 0.38, 1.54), (k * 0.92, 0.4, 2.5), (k * 1.74, 0.4, 2.72)], [0.14, 0.12, 0.04], scale, steps=3, line=0.075)
            for x, z in tips[1:]:
                s.tube([(k * 0.92, 0.39, 2.42), (k * (x * 0.55 + 0.48), 0.38, (z + 2.42) / 2 + 0.08), (k * x, 0.39, z)], [0.07, 0.055, 0.02], scale, steps=3, line=0.045)
            _shard(s, (k * 0.92, 0.38, 2.5), (k * -0.15, 0, 1), 0.1, 0.4, claw, line=0.05)
            s.rock((k * 0.66, 0.3, 2.06), (0.16, 0.14, 0.15), rock, seed=k + 5, rough=0.25, line=0.05)
    for name, x in (("legB", -0.5), ("legF", 0.5)):
        with s.part(name, (x, 0, 0.66)):
            s.ball((x * 1.05, 0.02, 0.56), (0.42, 0.46, 0.44), scale, line=0.085)
            s.ball((x * 1.18, -0.22, 0.18), (0.35, 0.48, 0.2), deep, line=0.08)
            for i in (-1, 0, 1):
                s.lathe([(0.09, 0), (0.004, 0.27)], claw, (x * 1.18 + i * 0.19, -0.62, 0.13), aim((i * 0.2, -1, -0.12)), seg=8, line=0.05)
            s.rock((x * 1.3, -0.1, 0.74), (0.2, 0.2, 0.18), rock, seed=int(x * 8), rough=0.24, line=0.055)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.34, 0.28), (0.72, 0.46), (0.84, 0.88), (0.72, 1.34), (0.5, 1.72), (0.38, 1.96)], scale, squash=0.88, line=0.095)
        for i, (z, w) in enumerate([(0.56, 0.47), (0.82, 0.52), (1.08, 0.49), (1.33, 0.42), (1.55, 0.33)]):
            s.ball((0, -[0.65, 0.73, 0.7, 0.61, 0.5][i] + 0.02, z), (w, 0.13, 0.16), belly, (8 - i * 7, 0, 0), line=0.045)
        # The heart of the mountain shows between the plates.
        for z, w in ((0.69, 0.4), (0.95, 0.42), (1.21, 0.36), (1.44, 0.28)):
            s.tube([(-w, -0.63, z), (0, -0.77 + 0.1 * abs(z - 0.9), z - 0.02), (w, -0.63, z)], [0.015, 0.035, 0.015], lava, steps=3, line=0)
        for x in (-1, 1):
            s.rock((x * 0.62, 0.04, 1.52), (0.32, 0.32, 0.28), rock, seed=x + 21, rough=0.22, line=0.075)
            s.ball((x * 0.6, -0.04, 1.75), (0.2, 0.2, 0.08), moss, line=0.045)
            _shard(s, (x * 0.7, 0.14, 1.66), (x * 0.7, 0, 1), 0.13, 0.42, rock)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.64, -0.05, 1.38)):
            s.ball((k * 0.68, -0.1, 1.32), (0.27, 0.28, 0.28), scale, line=0.08)
            s.limb((k * 0.76, -0.14, 1.24), (k * 1.04, -0.44, 0.96), 0.2, 0.18, scale, line=0.08)
            s.ball((k * 1.08, -0.54, 0.92), (0.25, 0.25, 0.21), deep, line=0.07)
            for i in (-1, 0, 1):
                s.lathe([(0.085, 0), (0.06, 0.17), (0.004, 0.38)], claw, (k * 1.09 + i * 0.16, -0.72, 0.88), aim((i * 0.35, -0.8, -0.6)), seg=8, line=0.05)
    with s.part("jaw", (0, -0.35, 2.06)):
        s.ball((0, -0.58, 1.96), (0.4, 0.5, 0.16), scale, line=0.08)
        s.ball((0, -0.66, 2.06), (0.29, 0.36, 0.08), lava, line=0)
        for x in (-1, 1):
            s.lathe([(0.06, 0), (0.004, 0.2)], claw, (x * 0.27, -0.92, 2.03), (0, x * 8, 0), seg=8, line=0.04)
        for x, h in ((-0.2, 0.36), (0.0, 0.56), (0.2, 0.36)):
            s.lathe([(0.12, 0), (0.09, h * 0.5), (0.005, h)], beard, (x, -0.74, 1.92), (172, 0, 0), seg=12, line=0.05)
    with s.part("head", (0, -0.05, 2.0)):
        s.ball((0, -0.08, 2.36), (0.62, 0.56, 0.48), scale, line=0.095)
        s.ball((0, -0.62, 2.22), (0.45, 0.52, 0.25), scale, line=0.085)
        s.ball((0, -0.54, 2.09), (0.34, 0.42, 0.05), ink, line=0)
        s.rock((0, 0.0, 2.7), (0.4, 0.36, 0.2), rock, seed=14, rough=0.2, line=0.065)
        s.ball((0.08, -0.12, 2.87), (0.2, 0.18, 0.07), moss, line=0.04)
        for x in (-1, 1):
            s.ball((x * 0.19, -1.09, 2.34), (0.08, 0.06, 0.06), lava, line=0.03)
            s.lathe([(0.065, 0), (0.004, 0.24)], claw, (x * 0.31, -0.96, 2.1), (180, 0, 0), seg=8, line=0.04)
            s.ball((x * 0.36, -0.53, 2.5), (0.17, 0.08, 0.13), eye, (0, x * -22, x * 26), line=0.05)
            s.ball((x * 0.34, -0.61, 2.49), (0.04, 0.03, 0.1), ink, line=0)
            s.ball((x * 0.37, -0.52, 2.65), (0.29, 0.15, 0.1), beard, (0, x * -28, x * 20), line=0.055)
            s.tube([(x * 0.4, 0.02, 2.6), (x * 0.86, 0.12, 2.72), (x * 1.02, 0.0, 3.08), (x * 0.86, -0.08, 3.36)], [0.18, 0.15, 0.1, 0.008], claw, line=0.075)
            s.lathe([(0.14, 0), (0.1, 0.22), (0.004, 0.48)], web, (x * 0.55, 0.02, 2.3), aim((x, 0.15, -0.05)), seg=8, squash=0.45, line=0.06)


def spring_turtle(s, star=1):
    """Two thousand years old, and still says the water could be a little hotter."""
    skin, belly = s.mat("#7fae7a", 0.65), s.mat("#e8d79a", 0.6)
    shell, stone = s.mat("#6b5147", 0.8), s.mat("#9a8f94", 0.85)
    water, foam = s.mat("#7fe3e6", 0.08, 0, 0.7), s.mat("#f4ffff", 0.4, 0, 0.5)
    towel, stripe = s.mat("#fff7ee", 0.9), s.mat("#ef6b6b", 0.8)
    ink, blush, wood = s.mat("#26332b", 0.4), s.mat("#f08f7e", 0.7), s.mat("#c48a4e", 0.7)
    for name, x in (("legB", -0.6), ("legF", 0.6)):
        with s.part(name, (x, 0, 0.45)):
            s.ball((x * 1.08, -0.12, 0.3), (0.36, 0.42, 0.3), skin, line=0.085)
            for i in (-1, 0, 1):
                s.ball((x * 1.08 + i * 0.17, -0.5, 0.14), (0.08, 0.07, 0.07), belly, line=0.035)
    with s.part("tail", (0, 0.5, 0.5)):
        s.tube([(-0.3, 0.6, 0.5), (-0.95, 0.6, 0.4), (-1.12, 0.5, 0.62)], [0.16, 0.12, 0.03], skin, line=0.065)
    with s.part("body", (0, 0, 0.7)):
        s.ball((0, 0.06, 0.8), (0.98, 0.82, 0.56), shell, line=0.095)
        s.ball((0, -0.34, 0.66), (0.66, 0.5, 0.42), belly, line=0.065)
        for z in (0.5, 0.72, 0.92):
            s.tube([(-0.5, -0.74, z), (0, -0.86, z - 0.02), (0.5, -0.74, z)], [0.012, 0.018, 0.012], shell, line=0)
        # The bath he has been carrying around since the last eruption.
        s.lathe([(0.98, 0), (1.04, 0.12), (0.9, 0.2), (0.8, 0.12)], stone, (0, 0.12, 1.16), squash=0.84, line=0.08)
        for i in range(11):
            a = math.tau * i / 11
            s.rock((0.95 * math.cos(a), 0.12 + 0.8 * math.sin(a), 1.32), (0.21, 0.2, 0.17), stone, seed=i + 40, rough=0.2, line=0.06)
        s.ball((0, 0.12, 1.3), (0.84, 0.7, 0.09), water, line=0)
        for x, y, r in ((-0.36, -0.16, 0.11), (0.42, 0.2, 0.13), (0.16, -0.3, 0.08), (-0.1, 0.4, 0.1)):
            s.ball((x, y, 1.39), (r, r, r * 0.6), foam, line=0.03)
        for x, h in ((-0.56, 0.5), (0.6, 0.62), (0.32, 0.4)):
            s.tube([(x, 0.3, 1.5), (x + 0.12, 0.3, 1.5 + h * 0.5), (x - 0.02, 0.3, 1.5 + h)], [0.06, 0.09, 0.02], foam, line=0.03)
    with s.part("head", (0, -0.4, 1.1)):
        s.tube([(0, -0.4, 1.0), (0, -0.62, 1.3), (0, -0.6, 1.6)], [0.3, 0.27, 0.26], skin, line=0.08)
        c, r = (0, -0.62, 1.94), (0.56, 0.5, 0.46)
        s.ball(c, r, skin, line=0.09)
        for x in (-1, 1):
            # Eyes shut: it is that good a bath.
            s.tube([(x * 0.38, -1.04, 1.98), (x * 0.25, -1.12, 2.06), (x * 0.12, -1.13, 1.99)], [0.02, 0.035, 0.02], ink, steps=3, line=0)
            s.on(c, r, x * 40, -10, (0.12, 0.07, 0.04), blush, line=0)
            s.ball((x * 0.3, -1.0, 2.2), (0.18, 0.09, 0.06), towel, (0, x * -18, 0), line=0.045)
        s.tube([(-0.2, -1.08, 1.74), (0, -1.14, 1.68), (0.2, -1.08, 1.74)], [0.018, 0.034, 0.018], ink, line=0)
        s.tube([(-0.1, -1.0, 1.58), (0, -1.02, 1.36), (0.05, -0.98, 1.2)], [0.11, 0.09, 0.01], towel, line=0.05)
        s.box((0.02, -0.56, 2.42), (0.64, 0.52, 0.15), towel, (0, 5, 0), bevel=0.06, line=0.06)
        s.box((0.02, -0.56, 2.5), (0.6, 0.48, 0.13), towel, (0, 5, 0), bevel=0.06, line=0.05)
        for x in (-0.16, 0.2):
            s.box((x, -0.56, 2.47), (0.07, 0.55, 0.24), stripe, (0, 5, 0), bevel=0.02, line=0)
    with s.part("armB", (-0.7, -0.2, 0.95)):
        s.limb((-0.72, -0.24, 0.94), (-1.08, -0.52, 1.02), 0.19, 0.17, skin, line=0.075)
        s.lathe([(0.23, 0), (0.29, 0.34), (0.25, 0.34), (0.2, 0.06)], wood, (-1.18, -0.62, 1.04), (0, -8, 0), seg=20, line=0.06)
        s.ball((-1.21, -0.62, 1.32), (0.23, 0.23, 0.05), water, line=0)
    with s.part("armF", (0.7, -0.2, 0.95)):
        s.limb((0.72, -0.24, 0.94), (1.08, -0.52, 0.9), 0.19, 0.17, skin, line=0.075)
        s.ball((1.14, -0.58, 0.9), (0.19, 0.19, 0.17), skin, line=0.065)
        s.limb((1.2, -0.62, 0.3), (1.12, -0.6, 2.0), 0.055, 0.055, wood, line=0.055)
        s.lathe([(0.02, 0), (0.24, 0.05), (0.26, 0.2), (0.02, 0.24)], wood, (1.1, -0.6, 1.92), (60, 0, 0), seg=20, line=0.055)


# ---- props -------------------------------------------------------------------
def _obsidian(s, rng):
    dark, edge = s.mat("#2c2433", 0.15, 0.2), s.mat("#5b4a68", 0.12, 0.2)
    for i, (x, y, h, lean) in enumerate(((0, 0, 2.2, -4), (-0.46, 0.08, 1.5, -20), (0.46, 0.06, 1.6, 20), (-0.16, -0.36, 0.9, -10), (0.28, -0.36, 0.7, 16))):
        s.lathe([(0.28, 0), (0.3, h * 0.5), (0.01, h)], edge if i % 2 else dark, (x, y, 0), (0, lean, i * 23), seg=5, smooth=False)


def _cracked_rock(s, rng):
    rock, lava = s.mat("#4c4049", 0.9), s.mat("#ff7a1f", 0.15, 0, 2.6)
    s.rock((0, 0.05, 0.62), (0.98, 0.8, 0.8), rock, seed=31, rough=0.2, detail=2)
    s.rock((0.82, -0.2, 0.28), (0.42, 0.38, 0.36), rock, seed=32, rough=0.24)
    for pts in ([(-0.62, -0.62, 0.46), (-0.26, -0.78, 0.76), (0.0, -0.76, 0.62), (0.34, -0.72, 0.98)], [(-0.26, -0.78, 0.76), (-0.3, -0.58, 1.14)]):
        s.tube(pts, [0.02] + [0.065] * (len(pts) - 2) + [0.02], lava, steps=3, line=0)


def _vent(s, rng):
    rock, glow, smoke = s.mat("#5a4c50", 0.9), s.mat("#ff9a3c", 0.1, 0, 2.8), s.mat("#d8cdd2", 0.95)
    s.lathe([(0.95, 0), (0.72, 0.36), (0.42, 0.86), (0.3, 0.88), (0.24, 0.7)], rock, wave=lambda a, i: (1 + 0.07 * math.sin(a * 5 + i), 0), seg=40)
    s.ball((0, 0, 0.8), (0.28, 0.28, 0.08), glow, line=0)
    for x, z, r in ((0.05, 1.24, 0.26), (-0.14, 1.62, 0.34), (0.14, 2.04, 0.4)):
        s.ball((x, 0.05, z), (r, r * 0.8, r * 0.85), smoke, line=0.06)


def _charred_tree(s, rng):
    bark, ember = s.mat("#38292c", 0.95), s.mat("#ff8a2b", 0.1, 0, 2.4)
    s.tube([(0, 0, 0), (0.08, 0, 0.8), (-0.06, 0, 1.6), (0.12, 0, 2.3)], [0.3, 0.2, 0.15, 0.03], bark)
    for a, b, c in (((0.04, 0, 0.95), (0.5, 0, 1.4), (0.62, 0, 1.95)), ((-0.04, 0, 1.3), (-0.5, 0, 1.62), (-0.86, 0, 2.1)), ((-0.36, 0, 1.52), (-0.72, 0, 1.5), (-0.96, 0, 1.66)), ((0.0, 0, 1.7), (0.4, 0, 2.05), (0.5, 0, 2.5))):
        s.tube([a, b, c], [0.12, 0.08, 0.015], bark)
    for x, z in ((0.62, 1.96), (-0.86, 2.1), (0.12, 2.3), (0.5, 2.5)):
        s.ball((x, -0.02, z), 0.07, ember, line=0.03)
    s.tube([(-0.12, -0.27, 0.1), (0.02, -0.23, 0.5), (0.0, -0.19, 0.95)], [0.02, 0.04, 0.012], ember, steps=3, line=0)


def _ribs(s, rng):
    bone = s.mat("#eadfc8", 0.75)
    s.tube([(-1.1, 0.3, 0.16), (0, 0.34, 0.26), (1.1, 0.3, 0.12)], [0.12, 0.18, 0.09], bone)
    for x, h in ((-0.78, 1.1), (-0.3, 1.5), (0.2, 1.56), (0.68, 1.16)):
        s.tube([(x, 0.3, 0.22), (x - 0.06, 0.12, h), (x + 0.1, -0.34, h * 0.92), (x + 0.16, -0.5, h * 0.5)], [0.11, 0.12, 0.1, 0.02], bone, line=0.07)


def _nest(s, rng):
    twig, shell, spot = s.mat("#5b4038", 0.95), s.mat("#f3d9a6", 0.55), s.mat("#c9583a", 0.6)
    s.lathe([(0.7, 0), (0.95, 0.2), (0.86, 0.4), (0.62, 0.26)], twig, wave=lambda a, i: (1 + 0.06 * math.sin(a * 11 + i * 2), 0.02 * math.sin(a * 7)), seg=60)
    for x, y, r in ((-0.32, 0.1, 0.36), (0.34, 0.12, 0.4), (0.02, -0.26, 0.34)):
        s.ball((x, y, 0.56), (r * 0.8, r * 0.8, r * 1.15), shell, line=0.07)
        for dx, dz in ((-0.1, 0.12), (0.12, -0.02), (0.02, 0.26)):
            s.ball((x + dx, y - r * 0.74, 0.58 + dz), (0.06, 0.03, 0.07), spot, line=0)


def _fire_flower(s, rng):
    stem, petal, heart = s.mat("#5d7a4a", 0.8), s.mat("#ff6a3d", 0.45, 0, 0.5), s.mat("#ffe08a", 0.2, 0, 1.6)
    for x, y, h, k in ((0, 0, 1.2, 1.0), (-0.44, 0.06, 0.84, 0.75), (0.44, -0.04, 0.92, 0.8)):
        s.tube([(x, y, 0), (x * 1.15, y, h * 0.6), (x * 1.1, y, h)], [0.05, 0.045, 0.04], stem, line=0.045)
        for i in range(5):
            a = math.radians(-64 + 32 * i)
            s.lathe([(0.03, 0), (0.13 * k, 0.2 * k), (0.004, 0.52 * k)], petal, (x * 1.1, y - 0.02 * i, h), (0, math.degrees(a), 0), seg=10, squash=0.5, line=0.045)
        s.ball((x * 1.1, y - 0.14, h + 0.05), 0.11 * k, heart, line=0.035)


def _pebbles(s, rng):
    for i in range(6):
        s.rock(((i - 2.5) * 0.34, rng.uniform(-0.3, 0.3), 0.12), (rng.uniform(0.12, 0.24),) * 3, s.mat(["#4c4049", "#5e5058", "#3c323b"][i % 3], 0.9), seed=i + 3, rough=0.25, line=0.05)


def _ash(s, rng):
    for i in range(7):
        a = rng.uniform(0, math.tau)
        s.ball((rng.uniform(-0.8, 0.8), rng.uniform(-0.5, 0.5), 0.05), (0.2, 0.13, 0.05), s.mat(["#a4959b", "#ff9040", "#81727a"][i % 3], 0.9, 0, 0.9 if i % 3 == 1 else 0), (0, 0, math.degrees(a)), line=0.03)


PROPS = {
    "prop_volcano_obsidian": picture(_obsidian),
    "prop_volcano_rock": picture(_cracked_rock),
    "prop_volcano_vent": picture(_vent),
    "prop_volcano_tree": picture(_charred_tree),
    "prop_volcano_ribs": picture(_ribs),
    "prop_volcano_nest": picture(_nest, 192),
    "prop_volcano_flower": picture(_fire_flower, 192),
    "prop_volcano_pebbles": picture(_pebbles, 128),
    "prop_volcano_ash": picture(_ash, 128),
}


# ---- ground ------------------------------------------------------------------
def _basalt(s, rng):
    """Black crust, with the fire still busy underneath."""
    _soil(s, s.mat("#5e2a26", 0.9, 0, 0.12), 0.02)
    colors = ["#4a3d46", "#54464f", "#423640", "#5a4b52"]
    for i in range(-6, 7):
        for j in range(-6, 7):
            # Repeats every ten units, like the tile itself.
            k = ((i % 5) * 7 + (j % 5) * 3) % 11
            x, y = i * 2.0 + (1.0 if j % 2 else 0) + 0.24 * math.sin(k * 2.3), j * 2.0 + 0.24 * math.cos(k * 1.7)
            if abs(x) < 12 and abs(y) < 12:
                s.rock((x, y, 0.0), (1.16, 1.12, 0.2), s.mat(colors[k % 4], 0.95), seed=k, rough=0.1, line=0)
    for i in range(20):
        x, y = _spot(rng)
        for px, py in _wrap(x, y, 0.3):
            s.ball((px, py, 0.2), (0.09, 0.07, 0.03), s.mat("#7c6a70", 0.95), line=0)


def _ash_path(s, rng):
    _soil(s, s.mat("#8a7a7c", 0.95), 0.05)
    for i in range(34):
        x, y = _spot(rng)
        r = rng.uniform(0.14, 0.42)
        for px, py in _wrap(x, y, 0.5):
            s.ball((px, py, 0.02), (r, r * 0.75, 0.05), s.mat(["#9a8a8b", "#77686c", "#a89899"][i % 3], 0.95), line=0)


GROUND = {"ground_volcano": tile(_basalt), "ground_volcano_path": tile(_ash_path)}


# ---- the prize of the hidden boss ---------------------------------------------
def _towel(s):
    cloth, stripe, water = s.mat("#fff7ee", 0.9), s.mat("#ef6b6b", 0.8), s.mat("#7fe3e6", 0.1, 0, 0.8)
    s.lathe([(0.02, -0.72), (0.4, -0.72), (0.44, -0.6), (0.44, 0.6), (0.4, 0.72), (0.02, 0.72)], cloth, (0, 0, -0.34), (0, 90, 0), line=0.09)
    for x in (-0.46, 0.46):
        s.lathe([(0.45, -0.07), (0.46, 0.07)], stripe, (x, 0, -0.34), (0, 90, 0), line=0)
    s.tube([(0.74, -0.02, -0.34), (0.75, -0.2, -0.24), (0.75, -0.1, -0.1), (0.75, 0.14, -0.2)], [0.03] * 4, stripe, line=0)
    for x, h in ((-0.4, 0.72), (0.02, 0.95), (0.42, 0.7)):
        s.tube([(x, 0, 0.26), (x + 0.16, 0, 0.26 + h * 0.36), (x - 0.12, 0, 0.26 + h * 0.7), (x + 0.04, 0, 0.26 + h)], [0.05, 0.09, 0.09, 0.015], water, line=0.055)


ITEMS = {"item_spring_towel": thing(_towel, 128, 2.75)}
