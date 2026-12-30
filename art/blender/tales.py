"""What stands on the map where a story waits."""

import math

from effects import thing

TAU = math.tau


def _ring(n, r, z=0.0, turn=0.0):
    return [(r * math.cos(TAU * i / n + turn), r * math.sin(TAU * i / n + turn), z) for i in range(n)]


def _mats(s):
    return {
        "stone": s.mat("#7d879b", 0.85), "dark": s.mat("#3c4457", 0.8), "wood": s.mat("#8a5230", 0.75), "plank": s.mat("#b5763f", 0.7),
        "bark": s.mat("#5b2f1c", 0.8), "gold": s.mat("#f5b820", 0.25, 0.6), "steel": s.mat("#dbe6f5", 0.22, 0.55), "iron": s.mat("#64748b", 0.35, 0.5),
        "red": s.mat("#e5383f", 0.4), "blood": s.mat("#ff2d3d", 0.2, 0, 1.1), "blue": s.mat("#2f7de0", 0.4), "skin": s.mat("#f4c69b", 0.6),
        "white": s.mat("#f8fafc", 0.6), "black": s.mat("#151a28", 0.3), "fire": s.mat("#ff9a2e", 0.3, 0, 2.4), "ember": s.mat("#ffd84d", 0.3, 0, 3.0),
        "aqua": s.mat("#42f0c8", 0.1, 0, 1.3), "violet": s.mat("#9b5cff", 0.2, 0, 1.2), "purple": s.mat("#5b2a86", 0.6), "green": s.mat("#3f9d4d", 0.7),
        "leaf": s.mat("#7bd457", 0.6), "fur": s.mat("#8b95a7", 0.8), "pale": s.mat("#dde3ec", 0.8), "ink": s.mat("#2a3142", 0.7),
        "sky": s.mat("#8fd0ff", 0.05, 0, 0.9), "star": s.mat("#8fc4ff", 0.3, 0, 0.55), "pink": s.mat("#ff9ad5", 0.5), "egg": s.mat("#efd0ff", 0.35, 0, 0.15),
        "straw": s.mat("#d9a94a", 0.8), "canvas": s.mat("#f2e4c4", 0.8), "dirt": s.mat("#5a4636", 0.95),
    }  # fmt: skip


def tale(yaw=20, width=3.0):
    def wrap(build):
        return thing(lambda s: build(s, _mats(s)), size=160, width=width, yaw=yaw)

    return wrap


def _face(s, m, at, r, eye=0.09):
    x, y, z = at
    for side in (-1, 1):
        s.on(at, (r, r, r), side * 24, 2, (eye, eye * 1.35, 0.05), m["black"], line=0)
        s.on(at, (r, r, r), side * 24 + 4, 9, (eye * 0.35, eye * 0.35, 0.05), m["white"], out=0.03, line=0)


def _person(s, m, robe, trim, at=(0, 0, -1.15), scale=1.0):
    """A stout figure in a robe; returns the middle of the head."""
    x, y, z = at
    s.lathe([(0.62 * scale, 0), (0.6 * scale, 0.12), (0.36 * scale, 0.95 * scale), (0.2 * scale, 1.12 * scale)], robe, at)
    s.lathe([(0.64 * scale, 0), (0.66 * scale, 0.1), (0.61 * scale, 0.18)], trim, at, line=0.05)
    head = (x, y - 0.02, z + 1.45 * scale)
    s.ball(head, 0.47 * scale, m["skin"])
    _face(s, m, head, 0.47 * scale)
    return head


def _wolf(s, m, at, k, fur, belly):
    x, y, z = at
    s.ball((x, y + 0.1 * k, z + 0.42 * k), (0.42 * k, 0.5 * k, 0.5 * k), fur)
    s.ball((x, y - 0.22 * k, z + 0.36 * k), (0.24 * k, 0.24 * k, 0.34 * k), belly, line=0)
    for side in (-1, 1):
        s.limb((x + side * 0.2 * k, y - 0.32 * k, z + 0.4 * k), (x + side * 0.2 * k, y - 0.4 * k, z + 0.06 * k), 0.12 * k, 0.12 * k, fur, line=0.05)
        s.ball((x + side * 0.38 * k, y + 0.1 * k, z + 0.16 * k), (0.18 * k, 0.3 * k, 0.18 * k), fur, line=0.05)
    s.tube([(x + 0.3 * k, y + 0.5 * k, z + 0.2 * k), (x + 0.75 * k, y + 0.4 * k, z + 0.35 * k), (x + 0.8 * k, y + 0.3 * k, z + 0.85 * k)], [0.12 * k, 0.2 * k, 0.03], fur)
    head = (x, y - 0.18 * k, z + 1.12 * k)
    s.ball(head, (0.46 * k, 0.42 * k, 0.4 * k), fur)
    s.ball((x, y - 0.56 * k, z + 1.0 * k), (0.2 * k, 0.24 * k, 0.16 * k), belly, line=0.045)
    s.ball((x, y - 0.8 * k, z + 1.05 * k), 0.07 * k, m["black"], line=0)
    _face(s, m, (head[0], head[1], head[2] + 0.05 * k), 0.44 * k, 0.085 * k)
    for side in (-1, 1):
        s.plate([(-0.17 * k, 0), (0.17 * k, 0), (0.04 * k * side, 0.46 * k)], 0.12 * k, fur, (x + side * 0.27 * k, y - 0.12 * k, z + 1.4 * k), (0, side * 12, 0))


@tale(24)
def blood_altar(s, m):
    s.box((0, 0, -0.95), (1.9, 1.3, 0.35), m["dark"], taper=0.92)
    s.box((0, 0, -0.45), (1.2, 0.85, 0.7), m["stone"], taper=0.85)
    s.box((0, 0, 0.02), (1.7, 1.15, 0.26), m["stone"], bevel=0.06)
    s.lathe([(0.2, 0), (0.5, 0.18), (0.56, 0.42), (0.46, 0.42), (0.4, 0.3), (0.004, 0.3)], m["iron"], (0, 0, 0.14))
    s.lathe([(0.45, 0), (0.004, 0.03)], m["blood"], (0, 0, 0.48), line=0)
    s.plate([(0, 0.32), (-0.2, 0), (0, -0.32), (0.2, 0)], 0.1, m["blood"], (0, -0.46, -0.45), line=0.05)
    for x in (-0.72, 0.72):
        s.limb((x, -0.2, 0.15), (x, -0.2, 0.55), 0.09, 0.08, m["white"], line=0.05)
        s.ball((x, -0.2, 0.8), (0.09, 0.09, 0.17), m["fire"], line=0)
    s.tube([(0.3, -0.58, 0.1), (0.34, -0.62, -0.1), (0.34, -0.6, -0.36)], [0.07, 0.06, 0.03], m["blood"], line=0)


@tale(28)
def cursed_chest(s, m):
    s.box((0, 0, -0.6), (1.9, 1.15, 0.95), m["purple"], bevel=0.08)
    lid = [(-0.6, 0), (0.6, 0), (0.55, 0.32), (0.3, 0.55), (-0.3, 0.55), (-0.55, 0.32)]
    s.plate(lid, 1.9, m["purple"], (0, 0, 0.12), (24, 0, 90), bevel=0.05)
    s.box((0, -0.45, 0.02), (1.7, 0.3, 0.2), m["violet"], line=0)
    for x in (-0.7, 0.7):
        s.box((x, -0.06, -0.6), (0.2, 1.16, 1.0), m["gold"], bevel=0.03, line=0.05)
    s.ball((0, -0.6, -0.35), (0.26, 0.12, 0.26), m["gold"], line=0.06)
    s.ball((0, -0.7, -0.35), (0.15, 0.08, 0.17), m["blood"], line=0)
    s.ball((0, -0.77, -0.35), (0.04, 0.04, 0.13), m["black"], line=0)
    for i in range(7):
        s.lathe([(0.09, 0), (0.004, 0.26)], m["white"], (-0.66 + i * 0.22, -0.62, -0.1), (180 if i % 2 else 0, 0, 0), seg=8, line=0.035)


@tale(18)
def war_drum(s, m):
    s.lathe([(0.7, -0.7), (0.98, -0.2), (0.98, 0.2), (0.78, 0.55)], m["red"], (0, 0, -0.35))
    s.lathe([(0.84, 0), (0.86, 0.1), (0.78, 0.18), (0.004, 0.2)], m["canvas"], (0, 0, 0.14))
    for z, r in ((-1.0, 0.76), (0.13, 0.87)):
        s.tube([*_ring(18, r, z), _ring(18, r, z)[0]], [0.075] * 19, m["gold"], steps=2, line=0.05)
    for a in (200, 235, 270, 305, 340):
        c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
        s.tube([(0.8 * c, 0.8 * d, -0.98), (1.01 * c, 1.01 * d, -0.35), (0.88 * c, 0.88 * d, 0.14)], [0.045] * 3, m["gold"], line=0.035)
    for side in (-1, 1):
        s.limb((side * 0.95, -0.3, 1.05), (side * 0.12, -0.25, 0.42), 0.07, 0.07, m["plank"], line=0.05)
        s.ball((side * 0.1, -0.25, 0.42), 0.17, m["white"], line=0.05)


def _pack(s, m, x, z):
    s.box((x, 0.42, z), (1.15, 0.6, 1.15), m["wood"], bevel=0.12)
    s.limb((x - 0.6, 0.42, z + 0.75), (x + 0.6, 0.42, z + 0.75), 0.2, 0.2, m["blue"])
    s.box((x + 0.72, 0.3, z - 0.1), (0.3, 0.3, 0.4), m["gold"], line=0.05)
    s.ball((x + 0.72, 0.13, z - 0.1), 0.1, m["ember"], line=0)


@tale(16)
def merchant(s, m):
    _pack(s, m, 0, -0.1)
    head = _person(s, m, m["green"], m["gold"], (0, -0.2, -1.2))
    s.lathe([(0.62, 0), (0.6, 0.06), (0.36, 0.1), (0.3, 0.4), (0.004, 0.46)], m["wood"], (0, head[1], head[2] + 0.22), (8, 0, 0))
    s.ball((0, head[1] - 0.44, head[2] - 0.2), (0.3, 0.1, 0.13), m["bark"], line=0.04)
    s.ball((0.55, -0.7, -0.55), (0.24, 0.22, 0.25), m["straw"], line=0.06)
    s.ball((0.55, -0.9, -0.55), (0.09, 0.03, 0.09), m["gold"], line=0)


@tale(16, 3.8)
def trapped_merchant(s, m):
    s.tube([(-0.95, 0.4, -1.3), (-0.8, 0.4, -0.3), (-0.2, 0.35, 0.0), (0.95, 0.3, 0.12)], [0.34, 0.26, 0.2, 0.09], m["bark"])
    s.tube([(-0.8, 0.4, -0.3), (-0.95, 0.4, 0.6), (-0.6, 0.4, 1.3)], [0.24, 0.17, 0.06], m["bark"])
    for x, z, r in ((-1.0, 1.1, 0.42), (-0.5, 1.3, 0.38), (1.05, 0.3, 0.3)):
        s.ball((x, 0.5, z), r, m["green"])
    s.box((0.55, 0.45, 0.65), (0.6, 0.35, 0.6), m["wood"])
    head = _person(s, m, m["green"], m["gold"], (0.2, 0.05, 0.1), 0.62)
    s.lathe([(0.4, 0), (0.38, 0.05), (0.23, 0.08), (0.004, 0.32)], m["wood"], (head[0], head[1], head[2] + 0.13), (10, 0, 0), line=0.055)
    _wolf(s, m, (0.25, -0.35, -1.35), 0.72, m["fur"], m["pale"])


@tale(26, 3.5)
def merchant_returns(s, m):
    s.box((0, 0.1, -0.55), (2.1, 1.0, 0.45), m["plank"])
    top = [(-0.62 * math.cos(math.pi * i / 8), 0.95 * math.sin(math.pi * i / 8)) for i in range(9)]
    s.plate(top[::-1], 2.0, m["canvas"], (0, 0.1, -0.3), (0, 0, 90), bevel=0.05)
    for x in (-0.68, 0, 0.68):
        s.plate([(a * 1.03, b * 1.04) for a, b in top[::-1]], 0.3, m["red"], (x, 0.1, -0.3), (0, 0, 90), bevel=0.02, line=0)
    for x in (-0.65, 0.65):
        s.lathe([(0.42, -0.07), (0.42, 0.07), (0.3, 0.08), (0.3, -0.08), (0.42, -0.07)], m["bark"], (x, -0.55, -0.95), (90, 0, 0))
        s.ball((x, -0.6, -0.95), 0.12, m["gold"], line=0.04)
        s.box((x, -0.55, -0.95), (0.09, 0.06, 0.7), m["wood"], line=0)
        s.box((x, -0.55, -0.95), (0.7, 0.06, 0.09), m["wood"], line=0)
    for x, z in ((0.95, -1.15), (1.2, -1.2), (1.05, -0.98)):
        s.lathe([(0.14, 0), (0.14, 0.07), (0.004, 0.08)], m["gold"], (x, -0.85, z), line=0.045)
    s.limb((-1.05, -0.5, -0.3), (-1.05, -0.5, 0.3), 0.04, 0.04, m["bark"], line=0.03)
    s.ball((-1.05, -0.52, 0.42), 0.14, m["ember"], line=0.05)


@tale(18, 3.3)
def old_sage(s, m):
    s.lathe([(0.7, 0), (0.62, 0.25), (0.004, 0.32)], m["stone"], (0, 0.05, -1.35))
    head = _person(s, m, m["blue"], m["gold"], (0, 0, -1.1))
    s.lathe([(0.66, 0), (0.62, 0.08), (0.34, 0.2), (0.16, 0.75), (0.02, 1.0)], m["blue"], (0, head[1] + 0.03, head[2] + 0.18), (6, 6, 0))
    s.tube([(0, head[1] - 0.35, head[2] - 0.12), (0, head[1] - 0.52, head[2] - 0.5), (0.05, head[1] - 0.45, head[2] - 1.0)], [0.3, 0.24, 0.03], m["white"])
    s.limb((0.85, -0.3, -1.25), (0.85, -0.3, 0.55), 0.07, 0.07, m["bark"], line=0.05)
    s.ball((0.85, -0.3, 0.75), 0.2, m["sky"], line=0.06)


@tale(0)
def mana_spring(s, m):
    for i, (x, y, z) in enumerate(_ring(11, 1.02, -0.62, 0.2)):
        s.rock((x, y * 0.95, z), (0.33, 0.33, 0.3), m["stone"], i)
    s.lathe([(1.0, 0), (0.004, 0.02)], m["aqua"], (0, 0, -0.5), line=0)
    s.rock((0, 0.45, -0.15), (0.42, 0.35, 0.65), m["stone"], 7)
    s.tube([(0, 0.2, 0.55), (0, -0.12, 0.45), (0, -0.25, -0.05), (0, -0.28, -0.5)], [0.14, 0.17, 0.15, 0.22], m["aqua"], line=0.045)
    for x, y, z in ((-0.6, -0.2, 0.15), (0.65, -0.1, 0.45), (0.45, -0.3, -0.05), (-0.35, 0, 0.75)):
        s.ball((x, y, z), 0.08, m["star"], line=0)
    for x, turn in ((-1.0, -20), (1.0, 24)):
        s.leaf((x, -0.4, -0.75), 0.75, 0.2, m["leaf"], (0, turn, 0))


@tale(20)
def lost_cub(s, m):
    s.lathe([(0.85, 0), (0.8, 0.08), (0.004, 0.12)], m["green"], (0, 0, -1.05))
    _wolf(s, m, (0, 0, -0.95), 1.15, m["fur"], m["pale"])
    for x, turn in ((-0.95, -14), (0.98, 16), (-0.75, -34)):
        s.leaf((x, -0.45, -1.05), 0.55, 0.14, m["leaf"], (0, turn, 0))


@tale(20, 3.3)
def wolf_mother(s, m):
    _wolf(s, m, (-0.22, 0.3, -1.3), 1.55, m["pale"], m["white"])
    s.plate([(0, 0.2), (-0.13, 0), (0, -0.2), (0.13, 0)], 0.08, m["sky"], (-0.2, -0.62, 0.72), line=0.035)
    _wolf(s, m, (0.85, -0.55, -1.3), 0.7, m["fur"], m["pale"])


def _nest(s, m, z=-1.0):
    for k in range(4):
        ring = [(x, y, z + k * 0.13 + 0.05 * math.sin(i * 2.1 + k)) for i, (x, y, _) in enumerate(_ring(15, 0.78 + k * 0.07, 0, k * 0.4))]
        s.tube([*ring, ring[0]], [0.1] * 16, m["straw"] if k % 2 else m["wood"], steps=2, line=0.05)


@tale(12)
def strange_egg(s, m):
    _nest(s, m)
    egg = lambda v: (v[0] * (1 - 0.18 * v[2]), v[1] * (1 - 0.18 * v[2]), v[2])
    s.ball((0, 0, -0.05), (0.72, 0.72, 0.95), m["egg"], (0, 9, 0), shape=egg)
    for az, el, r in ((-28, 26, 0.17), (22, -4, 0.21), (-12, -22, 0.13), (30, 40, 0.1), (-48, -6, 0.12)):
        s.on((0, 0, -0.05), (0.7, 0.7, 0.93), az, el, (r, r, 0.05), m["violet"], line=0)


@tale(12)
def egg_hatched(s, m):
    _nest(s, m)
    jag = lambda a, i: (1, 0.13 * (1 if round(a / TAU * 16) % 2 else -1) if i == 4 else 0)
    s.lathe([(0.1, -0.75), (0.45, -0.62), (0.68, -0.3), (0.74, 0.0), (0.74, 0.18)], m["egg"], (0, 0, -0.35), seg=16, wave=jag, thick=0.06)
    s.ball((0, 0, 0.1), (0.5, 0.48, 0.55), m["sky"])
    s.ball((0, -0.38, 0.0), (0.24, 0.16, 0.2), m["white"], line=0)
    _face(s, m, (0, 0, 0.25), 0.49, 0.1)
    s.lathe([(0.1, 0), (0.004, 0.18)], m["gold"], (0, -0.5, 0.12), (90, 0, 0), seg=8, line=0.04)
    for side in (-1, 1):
        s.leaf((side * 0.42, 0.1, 0.05), 0.85, 0.24, m["star"], (0, side * 58, 0))
    s.leaf((0, 0, 0.6), 0.45, 0.13, m["star"])
    s.lathe([(0.42, 0), (0.36, 0.2), (0.004, 0.36)], m["egg"], (0.08, 0.0, 0.62), (0, 22, 0), seg=12, line=0.06)


def _banner(s, m, cloth, sign):
    s.limb((0, 0.2, -1.3), (0, 0.2, 1.25), 0.075, 0.075, m["wood"], line=0.05)
    s.ball((0, 0.2, 1.35), 0.14, m["gold"], line=0.05)
    s.limb((-0.62, 0.15, 1.05), (0.62, 0.15, 1.05), 0.06, 0.06, m["gold"], line=0.045)
    s.plate([(-0.55, 1.05), (0.55, 1.05), (0.58, -0.35), (0.28, -0.12), (0, -0.45), (-0.28, -0.12), (-0.58, -0.35)][::-1], 0.08, cloth, (0, 0.05, 0))
    s.plate(sign, 0.06, m["gold"], (0, -0.05, 0.45), line=0.04)
    s.lathe([(0.6, 0), (0.5, 0.18), (0.004, 0.25)], m["dirt"], (0, 0.15, -1.35))


STAR = [((0.32 if i % 2 == 0 else 0.14) * math.sin(TAU * i / 10), (0.32 if i % 2 == 0 else 0.14) * math.cos(TAU * i / 10)) for i in range(10)][::-1]


def _blade(s, m, foot, lean, k=1.0):
    x, y, z = foot
    c, d = math.sin(math.radians(lean)), math.cos(math.radians(lean))
    at = lambda t: (x + c * t * k, y, z + d * t * k)
    s.plate([(-0.12 * k, 0), (0.12 * k, 0), (0.13 * k, 1.0 * k), (-0.13 * k, 1.0 * k)], 0.07, m["steel"], foot, (0, lean, 0), line=0.05)
    s.box(at(1.05), (0.55 * k, 0.16, 0.13), m["gold"], (0, lean, 0), line=0.05)
    s.limb(at(1.1), at(1.42), 0.07 * k, 0.07 * k, m["bark"], line=0.045)
    s.ball(at(1.5), 0.11 * k, m["gold"], line=0.045)


@tale(14, 3.3)
def rival_captain(s, m):
    _banner(s, m, m["red"], STAR)
    _blade(s, m, (-0.72, -0.35, -1.25), 24)
    _blade(s, m, (0.72, -0.35, -1.25), -24)


@tale(14, 3.3)
def rival_friend(s, m):
    _banner(s, m, m["blue"], STAR)
    s.plate([(-0.42, 0.45), (0.42, 0.45), (0.4, -0.12), (0, -0.55), (-0.4, -0.12)][::-1], 0.12, m["steel"], (-0.55, -0.45, -0.75), (0, -10, 0), dome=0.1)
    s.plate(STAR, 0.06, m["gold"], (-0.55, -0.62, -0.72), (0, -10, 0), line=0.035)
    _blade(s, m, (0.7, -0.4, -1.25), -12)


@tale(30, 3.25)
def gambler(s, m):
    def die(at, size, turn, faces):
        s.box(at, (size,) * 3, m["white"], (0, 0, turn), bevel=size * 0.14)
        h = size / 2
        c, d = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        for side, spots in faces.items():
            for u, v in spots:
                x, y, z = (u * h, -h, v * h) if side == "front" else (h, u * h, v * h) if side == "right" else (u * h, v * h, h)
                flat = (0.1, 0.03, 0.1) if side == "front" else (0.03, 0.1, 0.1) if side == "right" else (0.1, 0.1, 0.03)
                s.ball((at[0] + x * c - y * d, at[1] + x * d + y * c, at[2] + z), [f * size for f in flat], m["red"], (0, 0, turn), line=0)

    q = 0.5
    die((-0.42, 0, -0.65), 1.05, -12, {"front": [(-q, q), (q, -q), (0, 0)], "top": [(-q, -q), (q, q), (-q, q), (q, -q)], "left": []})
    die((0.62, 0.1, -0.75), 0.82, 14, {"front": [(0, 0)], "top": [(-q, -q), (q, q)], "right": [(-q, -q), (q, q)]})
    die((0.05, 0.05, 0.28), 0.78, 32, {"front": [(-q, -q), (q, q), (-q, q), (q, -q), (0, 0)], "top": [(0, 0)]})
    for x, y, z in ((-0.95, -0.75, -1.15), (-0.75, -0.9, -1.05), (0.2, -0.95, -1.15)):
        s.lathe([(0.2, 0), (0.2, 0.08), (0.004, 0.09)], m["gold"], (x, y, z), line=0.045)


@tale(0)
def fallen_star(s, m):
    for i, (x, y, z) in enumerate(_ring(12, 1.08, -0.95, 0.1)):
        s.rock((x, y * 0.9, z), (0.34, 0.32, 0.24), m["dirt"], i)
    s.lathe([(1.0, 0), (0.004, -0.1)], m["ink"], (0, 0, -0.9), line=0)
    big = [((0.95 if i % 2 == 0 else 0.45) * math.sin(TAU * i / 10), (0.95 if i % 2 == 0 else 0.45) * math.cos(TAU * i / 10)) for i in range(10)][::-1]
    s.plate(big, 0.3, m["star"], (0, 0, 0.0), (-8, 14, 0), bevel=0.06, dome=0.2, line=0.09)
    for x, z, r in ((-1.0, 0.75, 0.1), (0.95, 0.95, 0.13), (1.15, 0.1, 0.08), (-1.15, -0.05, 0.07)):
        s.plate([(0, r * 1.7), (-r * 0.5, 0), (0, -r * 1.7), (r * 0.5, 0)], 0.05, m["ember"], (x, -0.2, z), line=0)


@tale(16, 3.2)
def magic_mirror(s, m):
    oval = lambda w, h: [(w * math.cos(TAU * i / 24), h * math.sin(TAU * i / 24)) for i in range(24)]
    s.plate(oval(0.82, 1.12), 0.2, m["gold"], (0, 0, 0.12), bevel=0.05, line=0.08)
    s.plate(oval(0.64, 0.93), 0.1, m["violet"], (0, -0.12, 0.12), bevel=0.02, line=0.04)
    s.plate([(-0.42, 0.45), (-0.12, 0.7), (-0.46, -0.25), (-0.56, 0.0)][::-1], 0.04, m["white"], (0, -0.2, 0.12), line=0)
    s.ball((0.12, -0.18, 0.1), (0.2, 0.05, 0.22), m["ink"], line=0)
    s.lathe([(0.32, 0), (0.24, 0.35), (0.004, 0.4)], m["ink"], (0.12, -0.2, -0.45), squash=0.2, line=0)
    s.plate(STAR, 0.12, m["ember"], (0, -0.08, 1.32), line=0.05)
    for side in (-1, 1):
        s.tube([(side * 0.72, 0, -0.4), (side * 0.75, 0, -0.9), (side * 1.0, -0.1, -1.2)], [0.11, 0.12, 0.09], m["gold"])
    s.limb((-0.7, 0.05, -0.85), (0.7, 0.05, -0.85), 0.08, 0.08, m["gold"], line=0.05)


@tale(26)
def wandering_smith(s, m):
    s.lathe([(0.62, 0), (0.55, 0.12), (0.5, 0.6), (0.56, 0.68), (0.004, 0.7)], m["wood"], (0, 0, -1.25))
    s.box((0, 0, -0.42), (0.75, 0.55, 0.22), m["iron"], line=0.06)
    s.box((0, 0, -0.18), (0.5, 0.42, 0.34), m["iron"], line=0.06)
    s.box((0.05, 0, 0.12), (1.25, 0.62, 0.32), m["iron"], bevel=0.05)
    s.lathe([(0.29, 0), (0.2, 0.35), (0.01, 0.75)], m["iron"], (-0.55, 0, 0.12), (0, -90, 0))
    s.box((0.1, -0.05, 0.34), (0.9, 0.2, 0.1), m["fire"], (0, 0, 12), line=0.04)
    s.limb((0.95, -0.35, 1.05), (0.4, -0.2, 0.62), 0.07, 0.07, m["plank"], line=0.05)
    s.box((0.32, -0.18, 0.56), (0.3, 0.32, 0.62), m["steel"], (0, 52, 0), line=0.06)
    for x, z in ((-0.35, 0.75), (-0.1, 1.0), (0.0, 0.62), (-0.65, 0.95)):
        s.ball((x, -0.3, z), 0.055, m["ember"], line=0)


@tale(10, 3.25)
def old_battlefield(s, m):
    s.lathe([(1.25, 0), (1.1, 0.15), (0.6, 0.38), (0.004, 0.45)], m["dirt"], (0, 0, -1.3))
    _blade(s, m, (-0.6, 0, -1.02), -14, 0.95)
    _blade(s, m, (0.12, 0.2, -0.95), 6, 1.2)
    _blade(s, m, (0.78, 0, -1.05), 22, 0.85)
    s.lathe([(0.4, 0), (0.42, 0.2), (0.3, 0.48), (0.004, 0.58)], m["iron"], (-0.1, -0.7, -1.2), (-10, 16, 0))
    s.box((-0.08, -1.08, -0.98), (0.46, 0.06, 0.1), m["black"], (0, 14, 0), line=0)
    s.tube([(-0.02, -0.75, -0.66), (0.15, -0.6, -0.42), (0.42, -0.5, -0.5)], [0.08, 0.13, 0.03], m["red"], line=0.045)


@tale(14)
def campfire(s, m):
    for i, (x, y, z) in enumerate(_ring(9, 0.98, -1.1, 0.2)):
        s.rock((x, y * 0.85, z), (0.3, 0.28, 0.24), m["stone"] if i % 2 else m["dark"], i)
    s.lathe([(0.85, 0), (0.004, 0.06)], m["ink"], (0, 0, -1.2), line=0)
    for a in (-52, 52, 8):
        t = math.radians(a)
        s.limb((-0.72 * math.cos(t), -0.62 * math.sin(t), -1.02), (0.5 * math.cos(t), 0.45 * math.sin(t), -0.62), 0.13, 0.12, m["bark"], line=0.06)
    s.lathe([(0.3, 0), (0.58, 0.32), (0.5, 0.75), (0.24, 1.3), (0.004, 1.85)], m["red"], (0, 0.12, -0.9), (0, 6, 0))
    s.lathe([(0.26, 0), (0.46, 0.28), (0.38, 0.62), (0.16, 1.05), (0.004, 1.42)], m["fire"], (0.02, -0.28, -0.88), (0, -5, 0), line=0.04)
    s.lathe([(0.16, 0), (0.28, 0.2), (0.2, 0.46), (0.004, 0.85)], m["ember"], (0, -0.62, -0.84), line=0)
    s.lathe([(0.12, 0), (0.24, 0.2), (0.12, 0.55), (0.004, 0.9)], m["fire"], (-0.5, -0.1, -0.85), (0, -16, 0), line=0.04)
    s.lathe([(0.12, 0), (0.22, 0.2), (0.1, 0.5), (0.004, 0.8)], m["fire"], (0.52, -0.1, -0.85), (0, 18, 0), line=0.04)
    for x, z, r in ((-0.62, 0.62, 0.06), (0.6, 0.85, 0.07), (0.28, 1.25, 0.05), (-0.3, 1.1, 0.045)):
        s.ball((x, -0.2, z), r, m["ember"], line=0)


PICTURES = {
    f"event_{build}": make
    for build, make in {
        name: globals()[name]
        for name in (
            "blood_altar cursed_chest war_drum merchant old_sage mana_spring trapped_merchant merchant_returns lost_cub wolf_mother "
            "strange_egg egg_hatched rival_captain rival_friend gambler fallen_star magic_mirror wandering_smith old_battlefield campfire"
        ).split()
    }.items()
}  # fmt: skip
