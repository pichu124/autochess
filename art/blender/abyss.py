"""The Crystal Abyss: its boss, two monsters, what grows there and the ground underfoot."""

import math

from mathutils import Vector

from kit import aim
from scenery import TILE, _slab, _soil, _wrap, picture, tile


def _shard(s, at, direction, r, length, mat, line=0.06, **kw):
    """A pointed crystal growing out of something."""
    s.lathe([(r * 0.75, 0), (r, length * 0.35), (r * 0.9, length * 0.62), (0.004, length)], mat, at, aim(direction), seg=6, smooth=False, line=line, **kw)


def crystal_dragon(s, star=1):
    scale, deep = s.mat("#4a35a8", 0.42, 0.15), s.mat("#2a1d66", 0.5, 0.15)
    belly, claw = s.mat("#c9b8ff", 0.55), s.mat("#eef4ff", 0.25, 0.2)
    gem, ice = s.mat("#b26bff", 0.1, 0, 0.9), s.mat("#7fe6ff", 0.1, 0, 0.9)
    web, eye = s.mat("#7d4be0", 0.5, 0, 0.18), s.mat("#fff27a", 0.2, 0, 2.2)
    ink, tongue = s.mat("#120a2c", 0.6), s.mat("#ff6aa8", 0.5)

    with s.part("tail", (-0.3, 0.35, 0.6)):
        s.tube([(-0.2, 0.35, 0.62), (-0.72, 0.4, 0.36), (-1.2, 0.2, 0.42), (-1.36, 0.02, 0.86)], [0.32, 0.24, 0.16, 0.08], scale, line=0.08)
        _shard(s, (-1.36, 0.02, 0.8), (-0.25, -0.1, 1), 0.17, 0.62, gem)
        _shard(s, (-1.3, 0.04, 0.72), (-1, 0, 0.45), 0.1, 0.34, ice, line=0.05)
        for x, z in ((-0.6, 0.68), (-0.95, 0.58)):
            _shard(s, (x, 0.3, z), (-0.2, 0, 1), 0.09, 0.28, ice, line=0.045)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.36, 0.3, 1.55)):
            tips = [(1.52, 2.62), (1.62, 1.92), (1.34, 1.32), (0.84, 1.12)]
            outline = [(0.34, 1.6), (0.86, 2.36), tips[0], (1.42, 2.12), tips[1], (1.3, 1.6), tips[2], (0.98, 1.34), tips[3], (0.36, 1.26)]
            pts = [(k * x, z) for x, z in outline]
            s.plate(pts if k < 0 else pts[::-1], 0.07, web, (0, 0.42, 0), bevel=0.015, line=0.075)
            s.tube([(k * 0.32, 0.36, 1.5), (k * 0.86, 0.38, 2.36), (k * 1.54, 0.38, 2.64)], [0.11, 0.09, 0.03], scale, steps=3, line=0.07)
            for x, z in tips[1:]:
                s.tube([(k * 0.86, 0.37, 2.3), (k * (x * 0.55 + 0.45), 0.36, (z + 2.3) / 2 + 0.08), (k * x, 0.37, z)], [0.055, 0.045, 0.015], scale, steps=3, line=0.04)
            _shard(s, (k * 0.86, 0.36, 2.36), (k * -0.1, 0, 1), 0.08, 0.32, ice, line=0.05)
    for name, x in (("legB", -0.44), ("legF", 0.44)):
        with s.part(name, (x, 0, 0.66)):
            s.ball((x * 1.05, 0.02, 0.56), (0.36, 0.4, 0.4), scale)
            s.ball((x * 1.18, -0.2, 0.17), (0.3, 0.42, 0.18), deep)
            for i in (-1, 0, 1):
                s.lathe([(0.075, 0), (0.004, 0.22)], claw, (x * 1.18 + i * 0.16, -0.55, 0.12), aim((i * 0.2, -1, -0.12)), seg=8, line=0.045)
    with s.part("body", (0, 0, 0.7)):
        s.lathe([(0.3, 0.3), (0.62, 0.46), (0.72, 0.86), (0.62, 1.3), (0.44, 1.68), (0.34, 1.92)], scale, squash=0.88, line=0.09)
        for i, (z, w) in enumerate([(0.58, 0.4), (0.82, 0.44), (1.06, 0.42), (1.29, 0.36), (1.5, 0.29)]):
            depth = [0.56, 0.63, 0.61, 0.53, 0.44][i]
            s.ball((0, -depth + 0.02, z), (w, 0.12, 0.15), belly, (8 - i * 7, 0, 0), line=0.04)
        s.on((0, 0, 1.16), (0.66, 0.6, 0.6), 0, 26, (0.17, 0.21, 0.12), gem, line=0.055)
        for x in (-1, 1):
            _shard(s, (x * 0.5, 0.1, 1.5), (x * 0.75, -0.05, 1), 0.17, 0.52, gem)
            _shard(s, (x * 0.62, 0.02, 1.36), (x, -0.1, 0.55), 0.12, 0.36, ice, line=0.05)
    for name, k in (("armB", -1), ("armF", 1)):
        with s.part(name, (k * 0.56, -0.05, 1.36)):
            s.ball((k * 0.6, -0.08, 1.34), (0.25, 0.26, 0.26), scale)
            s.limb((k * 0.66, -0.12, 1.26), (k * 0.92, -0.4, 0.98), 0.17, 0.15, scale)
            s.ball((k * 0.96, -0.5, 0.94), (0.21, 0.22, 0.18), deep)
            for i in (-1, 0, 1):
                s.lathe([(0.07, 0), (0.05, 0.14), (0.004, 0.32)], claw, (k * 0.97 + i * 0.13, -0.66, 0.9), aim((i * 0.35, -0.8, -0.6)), seg=8, line=0.045)
            _shard(s, (k * 0.82, -0.2, 1.18), (k, 0.1, 0.5), 0.08, 0.26, ice, line=0.045)
    with s.part("jaw", (0, -0.35, 2.06)):
        s.ball((0, -0.54, 1.98), (0.36, 0.46, 0.15), scale, line=0.075)
        s.ball((0, -0.62, 2.07), (0.25, 0.32, 0.07), tongue, line=0)
        for x in (-1, 1):
            s.lathe([(0.05, 0), (0.004, 0.17)], claw, (x * 0.24, -0.84, 2.04), (0, x * 8, 0), seg=8, line=0.035)
    with s.part("head", (0, -0.05, 2.0)):
        s.ball((0, -0.08, 2.34), (0.56, 0.52, 0.46), scale, line=0.09)
        s.ball((0, -0.58, 2.22), (0.4, 0.48, 0.23), scale, line=0.08)
        s.ball((0, -0.5, 2.1), (0.3, 0.38, 0.05), ink, line=0)
        for x in (-1, 1):
            s.ball((x * 0.17, -1.0, 2.33), (0.07, 0.05, 0.05), ink, line=0)
            s.lathe([(0.055, 0), (0.004, 0.2)], claw, (x * 0.27, -0.88, 2.12), (180, 0, 0), seg=8, line=0.035)
            s.ball((x * 0.33, -0.49, 2.5), (0.16, 0.08, 0.13), eye, (0, x * -22, x * 26), line=0.045)
            s.ball((x * 0.31, -0.57, 2.49), (0.04, 0.03, 0.1), ink, line=0)
            s.ball((x * 0.34, -0.46, 2.65), (0.25, 0.13, 0.085), deep, (0, x * -28, x * 20), line=0.05)
            s.tube([(x * 0.34, 0.02, 2.62), (x * 0.62, 0.1, 2.86), (x * 0.68, 0.06, 3.24)], [0.13, 0.1, 0.008], gem, line=0.065)
            s.lathe([(0.12, 0), (0.09, 0.2), (0.004, 0.42)], web, (x * 0.5, 0.02, 2.32), aim((x, 0.15, 0.12)), seg=8, squash=0.45, line=0.055)
        for y, z, h in ((-0.3, 2.72, 0.3), (-0.02, 2.78, 0.44), (0.26, 2.68, 0.34)):
            _shard(s, (0, y, z), (0, 0.3, 1), 0.1, h, ice, line=0.05)


def crystal_crab(s, star=1):
    shell, under = s.mat("#51459c", 0.5, 0.1), s.mat("#8f86d8", 0.6)
    gem, ice = s.mat("#c07bff", 0.1, 0, 0.8), s.mat("#7fe6ff", 0.1, 0, 0.8)
    ink, white = s.mat("#140d2b", 0.3), s.mat("#fdfdff", 0.3, 0, 0.3)
    for name, k in (("legB", -1), ("legF", 1)):
        with s.part(name, (k * 0.5, 0, 0.6)):
            for i, y in enumerate((0.3, 0.02, -0.26)):
                s.tube([(k * 0.55, y, 0.6), (k * (1.0 + 0.05 * i), y * 1.3, 0.66), (k * (1.12 + 0.06 * i), y * 1.5, 0.04)], [0.13, 0.11, 0.03], shell, steps=3, line=0.065)
    with s.part("body", (0, 0, 0.6)):
        s.ball((0, 0, 0.68), (0.9, 0.72, 0.34), under)
        s.ball((0, 0.04, 0.9), (0.98, 0.78, 0.56), shell, shape=lambda v: (v.x, v.y, v.z if v.z > -0.2 else -0.2), line=0.09)
        for x, y, r, h, d, m in (
            (0, 0.1, 0.27, 1.15, (0.05, 0.1, 1), gem), (-0.42, 0.06, 0.21, 0.82, (-0.45, 0.05, 1), ice), (0.44, 0.04, 0.2, 0.78, (0.5, 0.05, 1), ice),
            (-0.2, -0.28, 0.14, 0.48, (-0.2, -0.45, 1), gem), (0.24, -0.3, 0.13, 0.44, (0.3, -0.45, 1), gem), (0.74, 0.1, 0.12, 0.42, (1, 0, 0.7), gem), (-0.74, 0.1, 0.12, 0.42, (-1, 0, 0.7), gem),
        ):  # fmt: skip
            _shard(s, (x, y, 1.24 - 0.35 * abs(x)), d, r, h, m, line=0.07)
    with s.part("head", (0, -0.6, 0.9)):
        for x in (-1, 1):
            s.limb((x * 0.24, -0.6, 0.86), (x * 0.3, -0.82, 1.2), 0.07, 0.07, under, line=0.05)
            s.ball((x * 0.3, -0.86, 1.28), 0.19, white, line=0.06)
            s.ball((x * 0.28, -1.03, 1.28), (0.09, 0.05, 0.12), ink, line=0)
            s.ball((x * 0.31, -0.88, 1.43), (0.2, 0.15, 0.07), shell, (0, x * 24, 0), line=0.045)
        s.tube([(-0.2, -0.72, 0.7), (0, -0.76, 0.64), (0.2, -0.72, 0.7)], [0.02, 0.035, 0.02], ink, line=0)
    for name, k, big in (("armB", -1, 0.86), ("armF", 1, 1.12)):
        with s.part(name, (k * 0.7, -0.3, 0.8)):
            s.limb((k * 0.74, -0.34, 0.8), (k * 1.04, -0.62, 0.9), 0.15, 0.15, shell)
            c = Vector((k * 1.12, -0.82, 1.06))
            s.ball(c, (0.34 * big, 0.28 * big, 0.36 * big), shell, (0, k * 14, 0), line=0.08)
            s.tube([c + Vector((k * 0.2, 0, 0.16)) * big, c + Vector((k * 0.34, -0.04, 0.5)) * big, c + Vector((k * 0.02, -0.08, 0.76)) * big], [0.17 * big, 0.14 * big, 0.02], ice, line=0.065)
            s.tube([c + Vector((k * -0.16, 0, 0.18)) * big, c + Vector((k * -0.26, -0.04, 0.42)) * big, c + Vector((k * -0.06, -0.08, 0.62)) * big], [0.12 * big, 0.1 * big, 0.02], ice, line=0.06)


def ember_imp(s, star=1):
    skin, dark = s.mat("#4a2331", 0.7), s.mat("#2a121c", 0.75)
    fire, hot = s.mat("#ff7a1f", 0.3, 0, 1.3), s.mat("#ffe06a", 0.2, 0, 2.2)
    horn, ink = s.mat("#ffd9a0", 0.4), s.mat("#16070c", 0.4)
    web = s.mat("#c2362b", 0.55, 0, 0.3)
    with s.part("tail", (0, 0.3, 0.75)):
        s.tube([(0, 0.3, 0.76), (-0.4, 0.42, 0.5), (-0.86, 0.3, 0.56), (-0.98, 0.2, 0.92)], [0.12, 0.09, 0.07, 0.05], skin)
        s.lathe([(0.02, -0.1), (0.17, 0.02), (0.13, 0.16), (0.004, 0.42)], fire, (-1.0, 0.18, 0.92), (0, -10, 0), line=0.055)
    for name, k in (("wingB", -1), ("wingF", 1)):
        with s.part(name, (k * 0.3, 0.3, 1.2)):
            pts = [(k * x, z) for x, z in [(0.26, 1.24), (0.7, 1.76), (1.3, 1.82), (1.16, 1.44), (1.2, 1.1), (0.86, 1.14), (0.72, 0.86), (0.3, 0.96)]]
            s.plate(pts if k < 0 else pts[::-1], 0.06, web, (0, 0.36, 0), bevel=0.015, line=0.07)
            s.tube([(k * 0.26, 0.32, 1.2), (k * 0.7, 0.33, 1.76), (k * 1.32, 0.33, 1.84)], [0.08, 0.06, 0.02], skin, steps=3, line=0.055)
    for name, x in (("legB", -0.22), ("legF", 0.22)):
        with s.part(name, (x, 0, 0.62)):
            s.limb((x, 0, 0.62), (x * 1.15, -0.02, 0.28), 0.14, 0.11, skin)
            s.ball((x * 1.2, -0.12, 0.2), (0.17, 0.24, 0.11), dark)
    with s.part("body", (0, 0, 0.65)):
        c, r = (0, 0, 0.92), (0.44, 0.4, 0.46)
        s.ball(c, r, skin, line=0.08)
        for line in ([(-20, 40), (-6, 18), (-18, 0), (-4, -20)], [(24, 34), (14, 10), (28, -8)]):
            pts = [(c[0] + r[0] * math.sin(math.radians(a)) * math.cos(math.radians(e)), c[1] - r[1] * math.cos(math.radians(a)) * math.cos(math.radians(e)), c[2] + r[2] * math.sin(math.radians(e))) for a, e in line]
            s.tube(pts, [0.02, 0.045, 0.04, 0.012][: len(pts)], hot, line=0)
    with s.part("head", (0, 0, 1.3)):
        c, r = (0, -0.04, 1.72), (0.62, 0.56, 0.54)
        s.ball(c, r, skin, line=0.09)
        for x in (-1, 1):
            s.tube([(x * 0.34, 0, 2.08), (x * 0.62, 0.02, 2.24), (x * 0.6, -0.04, 2.6)], [0.13, 0.1, 0.008], horn, line=0.06)
            s.lathe([(0.17, 0), (0.13, 0.2), (0.004, 0.5)], skin, (x * 0.52, 0, 1.76), aim((x, 0.1, 0.32)), seg=10, squash=0.45, line=0.065)
            s.on(c, r, x * 25, 6, (0.16, 0.19, 0.07), hot, roll=x * -16, line=0.045)
            s.on(c, r, x * 22, 4, (0.05, 0.09, 0.05), ink, out=0.06, line=0)
            s.on(c, r, x * 26, 25, (0.21, 0.06, 0.08), dark, out=0.03, roll=x * -30, line=0)
        s.on(c, r, 0, -24, (0.27, 0.1, 0.05), ink, line=0.03)
        for i in (-1, 1):
            s.lathe([(0.045, 0), (0.004, 0.13)], horn, (i * 0.14, -0.55, 1.56), (180, 0, 0), seg=8, line=0.02)
        for x, h, w, m in ((0, 0.72, 0.19, fire), (-0.2, 0.46, 0.13, fire), (0.2, 0.5, 0.13, fire), (0, 0.42, 0.1, hot)):
            y = -0.14 if m is hot else 0.02
            s.tube([(x, y, 2.16), (x * 1.3, y, 2.16 + h * 0.4), (x + 0.08, y, 2.16 + h * 0.75), (x, y, 2.16 + h)], [w * 0.8, w, w * 0.5, 0.01], m, line=0 if m is hot else 0.055)
    with s.part("armB", (-0.4, 0, 1.16)):
        s.limb((-0.4, -0.02, 1.14), (-0.66, -0.2, 0.86), 0.12, 0.1, skin)
        s.ball((-0.7, -0.25, 0.82), 0.14, dark)
    with s.part("armF", (0.4, 0, 1.16)):
        s.limb((0.4, -0.02, 1.14), (0.78, -0.3, 1.16), 0.12, 0.1, skin)
        s.ball((0.84, -0.36, 1.18), 0.15, dark)
    with s.part("orb", (0.9, -0.44, 1.4)):
        s.lathe([(0.004, -0.2), (0.2, -0.08), (0.23, 0.1), (0.12, 0.36), (0.004, 0.62)], fire, (0.88, -0.42, 1.46), (0, 6, 0), line=0.06)
        s.ball((0.88, -0.6, 1.46), (0.11, 0.07, 0.14), hot, line=0)


# ---- props -------------------------------------------------------------------
def _gems(s):
    return [s.mat("#8a4be6", 0.14, 0, 0.35), s.mat("#4f7df0", 0.14, 0, 0.35), s.mat("#5fd4f0", 0.12, 0, 0.4), s.mat("#c06bf0", 0.14, 0, 0.4)]


def _basalt(s, spots, seed=0):
    tones = [s.mat(c, 0.92) for c in ("#3a3558", "#2f2b4a", "#454068")]
    for i, (x, y, z, r) in enumerate(spots):
        s.rock((x, y, z), (r, r * 0.9, r * 0.75), tones[i % 3], seed=seed + i, rough=0.3)


def _spire(s, rng):
    m = _gems(s)
    for x, y, r, h, lean, k in ((0, 0.1, 0.42, 2.75, (0.06, 0, 1), 0), (-0.55, 0.05, 0.3, 1.95, (-0.32, 0, 1), 1), (0.56, 0, 0.3, 1.75, (0.4, 0, 1), 3), (0.2, -0.36, 0.2, 1.15, (0.2, -0.3, 1), 2), (-0.3, -0.38, 0.17, 0.85, (-0.35, -0.35, 1), 2), (-0.95, 0, 0.15, 0.7, (-0.9, 0, 0.8), 3)):
        _shard(s, (x, y, 0.05), lean, r, h, m[k], line=0.075)
    _basalt(s, [(-0.72, -0.2, 0.18, 0.4), (0.8, -0.14, 0.18, 0.42), (0.02, -0.55, 0.12, 0.34)])


def _cluster(s, rng):
    m = _gems(s)
    for i in range(8):
        a = math.radians(-82 + 164 * i / 7)
        _shard(s, (0.45 * math.sin(a), -0.1 - 0.3 * math.cos(i * 2.2), 0.1), (math.sin(a) * 1.1, -0.15, math.cos(a) + 0.35), 0.24, 1.75 - 0.7 * abs(math.sin(a)), m[i % 4], line=0.08)


def _basalt_rock(s, rng):
    _basalt(s, [(-0.5, 0.15, 0.45, 0.66), (0.52, 0.1, 0.5, 0.7), (0.05, 0.2, 0.92, 0.56), (0.1, -0.45, 0.3, 0.5), (-1.0, -0.3, 0.16, 0.26)], 5)
    m = _gems(s)
    _shard(s, (0.36, -0.3, 0.98), (0.4, -0.3, 1), 0.15, 0.56, m[2], line=0.06)
    _shard(s, (-0.5, -0.36, 0.72), (-0.5, -0.4, 1), 0.12, 0.42, m[3], line=0.055)


def _ribs(s, rng):
    bone, shade = s.mat("#cfc6dc", 0.7), s.mat("#9c91b3", 0.8)
    for y, h, mat in ((0.7, 1.9, shade), (0.1, 1.62, bone), (-0.5, 1.25, bone)):
        for x in (-1, 1):
            s.tube([(x * 0.8, y, 0), (x * 1.08, y, h * 0.45), (x * 0.82, y, h * 0.86), (x * 0.16, y - 0.12, h)], [0.15, 0.14, 0.1, 0.015], mat, line=0.07)
    _basalt(s, [(-0.95, -0.55, 0.12, 0.3), (1.0, -0.5, 0.12, 0.32), (0.3, 0.2, 0.05, 0.24)], 3)


def _lantern(s, rng):
    """A glowing bulb on a bent stalk."""
    stem = s.mat("#35506e", 0.8)
    glow, cap = s.mat("#7ff0ff", 0.2, 0, 1.7), s.mat("#5a3aa8", 0.6)
    for x, h, r in ((-0.1, 1.9, 0.36), (0.5, 1.25, 0.27), (-0.62, 1.0, 0.23)):
        s.tube([(x * 0.4, 0, 0), (x * 0.9, 0, h * 0.6), (x * 1.3 + 0.12, -0.05, h)], [0.13, 0.09, 0.07], stem)
        s.ball((x * 1.3 + 0.12, -0.08, h - r * 0.6), (r * 0.72, r * 0.72, r * 0.9), glow, line=0.06)
        s.lathe([(r, 0), (r * 0.94, r * 0.25), (r * 0.5, r * 0.62), (0.004, r * 0.75)], cap, (x * 1.3 + 0.12, -0.05, h - r * 0.35), line=0.07)
    for x in (-0.5, 0.36):
        s.leaf((x * 0.3, -0.1, 0.05), 0.75, 0.2, stem, (0, x * 130, 0), line=0.06)


def _shards(s, rng):
    m = _gems(s)
    for i in range(5):
        a = (i / 4 - 0.5) * 2
        _shard(s, (a * 0.5, rng.uniform(-0.2, 0.2), 0), (a * 0.7, 0, 1), 0.2, 1.4 - 0.6 * abs(a), m[i % 4], line=0.1)


COLD = {"sky": 0.6}
PROPS = {
    "prop_abyss_spire": picture(_spire, scale=0.86, **COLD),
    "prop_abyss_cluster": picture(_cluster, 128, **COLD),
    "prop_abyss_rock": picture(_basalt_rock, 128, **COLD),
    "prop_abyss_ribs": picture(_ribs, 128, scale=0.92, **COLD),
    "prop_abyss_lantern": picture(_lantern, 128, **COLD),
    "prop_abyss_shards": picture(_shards, 64, **COLD),
}


# ---- ground ------------------------------------------------------------------
def _spot(rng):
    return rng.uniform(-TILE / 2, TILE / 2), rng.uniform(-TILE / 2, TILE / 2)


def _abyss_floor(s, rng):
    z = _soil(s, s.mat("#262145", 0.95), 0.14)
    for i in range(120):
        x, y = _spot(rng)
        r = rng.choice([0.05, 0.07, 0.1, 0.16, 0.3])
        color = s.mat(rng.choice(["#332d59", "#2c274e", "#3b3566"]), 0.95)
        for px, py in _wrap(x, y, 0.5):
            s.rock((px, py, z(px, py)), (r, r * 0.8, r * 0.45), color, seed=i, detail=1, bevel=0, line=0)
    for i in range(26):
        x, y = _spot(rng)
        r, mat = rng.uniform(0.03, 0.06), s.mat(rng.choice(["#5a3fa8", "#3f62b0", "#4a8fb0"]), 0.2, 0, 0.35)
        d = (rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), 1)
        for px, py in _wrap(x, y, 0.5):
            s.lathe([(r, 0), (r * 1.2, r * 2), (0.004, r * 5)], mat, (px, py, z(px, py)), aim(d), seg=6, smooth=False, line=0)


def _abyss_path(s, rng):
    _soil(s, s.mat("#2d2a4c", 0.95), 0.03)
    for i in range(75):
        x, y = _spot(rng)
        _slab(s, x, y, rng.uniform(0.5, 0.95), rng.uniform(0.45, 0.8), rng.uniform(0, 90), rng.choice(["#5b5884", "#656293", "#514e78", "#6d6a9c"]), rng, rng.uniform(-0.05, 0.04))


def _ice(s, rng):
    z = _soil(s, s.mat("#7cc6ee", 0.12, 0, 0.12), 0.05)
    for i in range(16):
        x, y = _spot(rng)
        a, n, pts = rng.uniform(0, math.tau), rng.uniform(0.7, 1.7), []
        for k in range(5):
            pts.append((x + math.cos(a) * n * (k / 4 - 0.5) + rng.uniform(-0.1, 0.1), y + math.sin(a) * n * (k / 4 - 0.5) + rng.uniform(-0.1, 0.1)))
        for dx in (-TILE, 0, TILE):
            for dy in (-TILE, 0, TILE):
                s.tube([(px + dx, py + dy, 0.05) for px, py in pts], [0.004, 0.02, 0.028, 0.018, 0.004], s.mat("#d9f4ff", 0.3, 0, 0.5), steps=1, line=0)
    for i in range(34):
        x, y = _spot(rng)
        r = rng.uniform(0.1, 0.42)
        for px, py in _wrap(x, y, 0.6):
            s.ball((px, py, 0.02), (r, r * rng.uniform(0.5, 0.9), 0.045), s.mat(rng.choice(["#98d8f6", "#8bd0f3"]), 0.15, 0, 0.16), line=0)


def _lava(s, rng):
    _soil(s, s.mat("#f04a0a", 0.5, 0, 0.75), 0.05)
    hot = s.mat("#ff9a24", 0.4, 0, 1.2)
    for i in range(22):
        x, y = _spot(rng)
        r = rng.uniform(0.12, 0.4)
        for px, py in _wrap(x, y, 0.6):
            s.ball((px, py, 0.02), (r, r * 0.7, 0.05), hot, line=0)
    crust = [s.mat(c, 0.9) for c in ("#4a1a16", "#5b211a", "#3a1412")]
    for i in range(46):
        x, y = _spot(rng)
        r = rng.choice([0.2, 0.32, 0.45, 0.6])
        for px, py in _wrap(x, y, 0.8):
            s.rock((px, py, 0.05), (r, r * 0.8, 0.11), crust[i % 3], seed=i, detail=1, rough=0.35, bevel=0, line=0)


GROUND = {"ground_abyss": tile(_abyss_floor), "ground_abyss_path": tile(_abyss_path), "ground_ice": tile(_ice), "ground_lava": tile(_lava)}
