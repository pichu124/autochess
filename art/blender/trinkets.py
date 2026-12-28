"""Icons for the gear units wear during a run: fragments first, then what two of them become."""

import math

from mathutils import Matrix, Vector

from effects import _heart, thing
from kit import aim


def _mats(s):
    return {
        "steel": s.mat("#dbe6f5", 0.22, 0.55), "iron": s.mat("#7b8ba3", 0.35, 0.5), "dark": s.mat("#39465c", 0.5, 0.35),
        "gold": s.mat("#f5b820", 0.25, 0.6), "wood": s.mat("#8a5230", 0.75), "grip": s.mat("#5b2f1c", 0.7),
        "red": s.mat("#ef3f45", 0.25, 0, 0.25), "green": s.mat("#2fbf5b", 0.35, 0, 0.1), "leaf": s.mat("#86e36b", 0.5),
        "blue": s.mat("#3f8cff", 0.12, 0, 0.45), "ice": s.mat("#a7ecff", 0.08, 0, 0.55), "violet": s.mat("#a55bff", 0.12, 0, 0.7),
        "white": s.mat("#ffffff", 0.3, 0, 0.6), "wind": s.mat("#5eead4", 0.2, 0, 0.6), "spark": s.mat("#ffe14d", 0.2, 0, 1.6),
        "cord": s.mat("#fff0cf", 0.6, 0, 0.25),
    }  # fmt: skip


def _tilt(s, before, degrees, scale=1.0, at=(0, 0, 0)):
    place = Matrix.Translation(Vector(at)) @ Matrix.Rotation(math.radians(degrees), 4, "Y") @ Matrix.Scale(scale, 4)
    for ob in s.parts["all"]["objects"][before:]:
        ob.matrix_world = place @ ob.matrix_world


def tilted(degrees, scale=1.0, at=(0, 0, 0)):
    """Models a thing upright, then leans it over."""

    def wrap(build):
        def run(s):
            build(s, _mats(s))
            _tilt(s, 0, degrees, scale, at)

        return run

    return wrap


def _gem(s, at, r, h, mat, **kw):
    s.lathe([(0.004, -h), (r, -h * 0.25), (r, h * 0.25), (0.004, h)], mat, at, seg=6, smooth=False, **kw)


def _sword(s, m, blade, width=0.2, length=1.55, guard="gold", gem="red"):
    s.limb((0, 0, -1.15), (0, 0, -0.55), 0.09, 0.09, m["grip"], line=0.07)
    s.ball((0, 0, -1.2), 0.16, m[guard], line=0.07)
    s.box((0, 0, -0.5), (0.95, 0.22, 0.18), m[guard], bevel=0.05, line=0.075)
    s.ball((0, -0.12, -0.5), (0.13, 0.1, 0.13), m[gem], line=0.04)
    s.lathe([(width, 0), (width * 1.08, length * 0.5), (width * 0.9, length * 0.78), (0.004, length)], blade, (0, 0, -0.4), seg=4, squash=0.35, smooth=False, line=0.08)


# ---- fragments ---------------------------------------------------------------
@tilted(38)
def blade(s, m):
    s.plate([(-0.34, 1.2), (0.0, 1.45), (0.34, 1.0), (0.34, -0.55), (0.12, -0.3), (-0.02, -0.75), (-0.2, -0.42), (-0.34, -0.7)], 0.16, m["steel"], bevel=0.05, line=0.09)
    s.plate([(-0.09, 1.0), (0.09, 0.95), (0.09, -0.2), (-0.09, -0.3)], 0.08, m["iron"], (0, -0.12, 0), bevel=0.01, line=0)
    s.plate([(-0.12, 0.1), (0.14, 0.2), (0.05, -0.14)], 0.14, m["steel"], (0.1, 0, -1.05), (0, 25, 0), bevel=0.02, line=0.07)


@tilted(0)
def string(s, m):
    for k, (r, z) in enumerate([(0.86, 0), (0.72, 0.1), (0.6, -0.08)]):
        ring = [(r * math.cos(a), -0.1 * k + 0.12 * math.sin(a * 2), r * math.sin(a) + z) for a in [math.tau * i / 20 for i in range(21)]]
        s.tube(ring, [0.1] * 21, m["cord"], steps=2, line=0.075)
    s.tube([(0.5, -0.25, 0.6), (0.95, -0.25, 0.95), (1.15, -0.2, 0.6)], [0.09, 0.09, 0.03], m["cord"], line=0.075)
    s.tube([(-0.4, -0.25, -0.75), (-0.85, -0.25, -1.1), (-1.1, -0.2, -0.75)], [0.09, 0.09, 0.03], m["cord"], line=0.075)
    for a in (40, 220):
        x, z = 0.76 * math.cos(math.radians(a)), 0.76 * math.sin(math.radians(a))
        s.limb((x * 0.72, -0.2, z * 0.72), (x * 1.24, -0.2, z * 1.24), 0.2, 0.2, m["gold"], line=0.07)


@tilted(-10)
def plate(s, m):
    s.plate([(-0.95, 0.85), (-0.3, 0.7), (0.1, 1.0), (0.95, 0.75), (0.85, -0.2), (0.4, -0.35), (0.25, -0.95), (-0.35, -0.75), (-0.55, -0.25), (-0.9, -0.3)], 0.2, m["iron"], bevel=0.06, dome=0.22, line=0.09)
    s.tube([(-0.7, -0.3, 0.42), (0, -0.42, 0.3), (0.7, -0.3, 0.42)], [0.06, 0.07, 0.06], m["steel"], line=0)
    s.tube([(-0.4, -0.3, -0.3), (0, -0.36, -0.4), (0.3, -0.3, -0.36)], [0.05, 0.06, 0.05], m["steel"], line=0)
    for x, z in ((-0.72, 0.62), (0.74, 0.55), (0.02, -0.72)):
        s.ball((x, -0.24, z), 0.1, m["gold"], line=0.045)


@tilted(0)
def heart(s, m):
    s.ball((0, 0, -0.08), (1.05, 0.95, 1.0), m["green"], shape=_heart, line=0.09)
    s.ball((-0.5, -0.5, 0.42), (0.18, 0.06, 0.1), m["white"], (0, 38, 0), line=0)
    s.tube([(0, 0, 0.4), (0.05, 0, 0.85), (0.3, 0, 1.12)], [0.1, 0.08, 0.05], m["wood"], line=0.07)
    s.leaf((0.12, 0, 0.75), 0.75, 0.24, m["leaf"], (0, 62, 0), line=0.075)
    s.tube([(-0.7, -0.5, -0.1), (-0.1, -0.66, -0.28), (0.6, -0.5, 0.05)], [0.02, 0.055, 0.02], m["leaf"], line=0)


@tilted(14)
def crystal(s, m):
    _gem(s, (0, 0, 0.1), 0.5, 1.25, m["blue"], line=0.09)
    _gem(s, (-0.62, 0.05, -0.55), 0.26, 0.62, m["blue"], line=0.08)
    _gem(s, (0.6, -0.1, -0.62), 0.22, 0.5, m["ice"], line=0.08)
    s.plate([(-0.09, 0.4), (0.03, 0.5), (0.03, -0.35), (-0.09, -0.25)], 0.05, m["white"], (-0.16, -0.46, 0.15), bevel=0, line=0)


# ---- finished gear -----------------------------------------------------------
@tilted(42, 1.08)
def great_sword(s, m):
    _sword(s, m, m["red"], 0.36, 1.75)
    s.lathe([(0.12, 0), (0.12, 1.0), (0.004, 1.3)], m["steel"], (0, -0.12, -0.38), seg=4, squash=0.4, smooth=False, line=0)


@tilted(-28, 1.05)
def spread_bow(s, m):
    arc = [math.radians(-72 + 144 * i / 8) for i in range(9)]
    s.tube([(-0.55 + 1.12 * math.cos(a), 0, 1.2 * math.sin(a)) for a in arc], [0.05, 0.1, 0.13, 0.14, 0.15, 0.14, 0.13, 0.1, 0.05], m["gold"], steps=2, line=0.085)
    s.limb((0.56, 0, -0.24), (0.56, 0, 0.24), 0.18, 0.18, m["grip"], line=0.07)
    s.limb((-0.2, 0, -1.12), (-0.2, 0, 1.12), 0.028, 0.028, m["cord"], line=0.04)
    for turn in (-24, 0, 24):
        d = Vector((math.cos(math.radians(turn)), 0, math.sin(math.radians(turn))))
        s.limb((-0.2, -0.12, 0), Vector((-0.2, -0.12, 0)) + d * 1.2, 0.04, 0.04, m["wood"], line=0.05)
        s.lathe([(0.16, 0), (0.004, 0.4)], m["red"], Vector((-0.2, -0.12, 0)) + d * 1.12, aim(d), seg=4, squash=0.5, smooth=False, line=0.07)


@tilted(34, 1.0, (0.05, 0, 0))
def blood_axe(s, m):
    s.limb((0, 0, -1.25), (0, 0, 1.05), 0.1, 0.1, m["wood"], line=0.08)
    for x in (-1, 1):
        s.plate([(x * 0.05, 0.85), (x * 0.65, 1.15), (x * 0.95, 0.55), (x * 0.7, -0.08), (x * 0.05, 0.25)][:: x], 0.18, m["dark"], bevel=0.05, line=0.085)
        s.plate([(x * 0.68, 1.05), (x * 0.95, 0.55), (x * 0.72, 0.02), (x * 0.76, 0.54)][:: x], 0.2, m["red"], (0, -0.04, 0), bevel=0.02, line=0)
    s.ball((0, -0.12, 0.55), 0.2, m["red"], line=0.06)
    s.lathe([(0.08, -0.1), (0.13, 0.0), (0.004, 0.26)], m["red"], (0.62, -0.1, -0.42), line=0.06)


@tilted(28, 1.02)
def giant_hammer(s, m):
    s.limb((0, 0, -1.3), (0, 0, 0.5), 0.11, 0.11, m["wood"], line=0.08)
    s.box((0, 0, 0.6), (1.6, 0.8, 0.85), m["iron"], bevel=0.12, line=0.095)
    for x in (-0.62, 0.62):
        s.box((x, 0, 0.6), (0.24, 0.9, 0.97), m["gold"], bevel=0.06, line=0.075)
    s.plate([(0, 0.24), (-0.2, 0), (0, -0.24), (0.2, 0)], 0.1, m["green"], (0, -0.46, 0.6), bevel=0.02, line=0.05)


@tilted(40, 1.05)
def spell_blade(s, m):
    _sword(s, m, m["blue"], 0.25, 1.65, gem="violet")
    ring = [(0.5 * math.cos(a), 0.36 * math.sin(a), 0.5 + 0.12 * math.sin(a)) for a in [math.tau * i / 16 for i in range(17)]]
    s.tube(ring, [0.055] * 17, m["violet"], steps=2, line=0.05)


@tilted(0, 1.05)
def storm_gloves(s, m):
    s.lathe([(0.5, 0), (0.58, 0.08), (0.5, 0.55)], m["gold"], (0, 0, -1.15), squash=0.8, line=0.085)
    s.ball((0, 0, -0.12), (0.62, 0.46, 0.6), m["dark"], line=0.085)
    for i, x in enumerate((-0.45, -0.16, 0.14, 0.42)):
        s.limb((x, -0.12, 0.2), (x * 1.1, -0.22, 0.68 - 0.08 * abs(i - 1.5)), 0.17, 0.15, m["dark"], line=0.07)
        s.ball((x * 1.02, -0.28, 0.32), 0.12, m["gold"], line=0.045)
    s.limb((0.5, -0.1, -0.25), (0.86, -0.28, 0.12), 0.18, 0.15, m["dark"], line=0.075)
    s.plate([(0.1, 0.5), (-0.26, -0.04), (-0.04, -0.04), (-0.12, -0.5), (0.26, 0.08), (0.04, 0.08)], 0.1, m["spark"], (-0.04, -0.52, -0.2), bevel=0.01, line=0.055)
    for x, z, t in ((-0.98, 0.4, 20), (0.98, 0.75, -30)):
        s.plate([(0.07, 0.34), (-0.16, -0.02), (-0.02, -0.02), (-0.07, -0.34), (0.16, 0.05), (0.03, 0.05)], 0.08, m["spark"], (x, 0, z), (0, t, 0), bevel=0, line=0.05)


def _mail(s, body, trim):
    shape = [(-0.42, 1.0), (-0.2, 0.78), (0.2, 0.78), (0.42, 1.0), (0.95, 0.72), (0.78, 0.2), (0.66, 0.24), (0.7, -0.62), (0, -1.0), (-0.7, -0.62), (-0.66, 0.24), (-0.78, 0.2), (-0.95, 0.72)]
    s.plate(shape, 0.3, body, bevel=0.07, dome=0.24, line=0.095)
    for x in (-1, 1):
        s.ball((x * 0.72, -0.08, 0.72), (0.32, 0.3, 0.24), trim, (0, x * 24, 0), line=0.075)


@tilted(0, 1.02)
def wind_mail(s, m):
    _mail(s, m["iron"], m["wind"])
    for z, r in ((0.12, 0.42), (-0.4, 0.3)):
        s.tube([(-r * 1.2, -0.5, z - 0.1), (-r * 0.2, -0.56, z + 0.02), (r, -0.52, z + 0.04), (r * 1.05, -0.5, z + 0.3), (r * 0.6, -0.5, z + 0.26)], [0.02, 0.08, 0.09, 0.07, 0.02], m["wind"], line=0.05)


@tilted(0, 1.02)
def thorn_mail(s, m):
    _mail(s, m["dark"], m["green"])
    for x, z in ((-0.3, 0.3), (0.3, 0.3), (0, -0.05), (-0.34, -0.42), (0.34, -0.42), (0, -0.72)):
        s.lathe([(0.16, 0), (0.004, 0.42)], m["leaf"], (x, -0.4, z), aim((x * 0.6, -1, 0.25)), seg=10, line=0.06)
    for x in (-1, 1):
        s.lathe([(0.15, 0), (0.004, 0.55)], m["leaf"], (x * 0.82, -0.08, 0.88), aim((x * 0.8, -0.1, 1)), seg=10, line=0.065)


@tilted(0, 1.05)
def frost_whip(s, m):
    s.limb((-0.98, 0, -1.05), (-0.42, 0, -0.45), 0.13, 0.13, m["grip"], line=0.08)
    s.ball((-1.04, 0, -1.1), 0.18, m["gold"], line=0.07)
    s.tube([(-0.42, 0, -0.45), (0.1, 0, 0.15), (0.8, 0, 0.05), (0.75, 0, -0.65), (0.1, -0.1, -0.5), (-0.2, -0.1, 0.4), (0.3, 0, 1.0), (0.95, 0, 0.95)], [0.13, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08, 0.05], m["ice"], line=0.08)
    for x, z, d in ((0.8, 0.05, (1, 0, 0.4)), (0.75, -0.65, (0.6, 0, -1)), (-0.2, 0.4, (-1, 0, 0.3)), (0.3, 1.0, (-0.2, 0, 1)), (0.95, 0.95, (1, 0, 0))):
        s.lathe([(0.11, 0), (0.004, 0.42)], m["white"], (x, -0.02, z), aim(d), seg=6, smooth=False, line=0.055)


@tilted(38, 1.05)
def thunder_crossbow(s, m):
    s.box((0, 0, -0.35), (0.26, 0.28, 1.7), m["wood"], bevel=0.06, line=0.085)
    s.tube([(-1.05, 0, 0.12), (-0.6, 0, 0.5), (0, 0, 0.58), (0.6, 0, 0.5), (1.05, 0, 0.12)], [0.07, 0.13, 0.16, 0.13, 0.07], m["violet"], line=0.085)
    for x in (-1, 1):
        s.limb((x * 1.0, 0, 0.12), (0, -0.05, -0.25), 0.028, 0.028, m["cord"], line=0.04)
    s.limb((0, -0.2, -0.3), (0, -0.2, 0.9), 0.055, 0.055, m["gold"], line=0.05)
    s.plate([(0.02, 0.62), (-0.3, 0.06), (-0.06, 0.06), (-0.14, -0.4), (0.3, 0.2), (0.07, 0.2)], 0.1, m["spark"], (0, -0.22, 0.98), bevel=0.01, line=0.065)


SHIELD = [(-0.95, 0.72), (-0.92, -0.05), (-0.6, -0.78), (0, -1.2), (0.6, -0.78), (0.92, -0.05), (0.95, 0.72), (0, 0.95)]


@tilted(0, 1.0)
def bastion_shield(s, m):
    wall = [(-0.95, -0.7), (0, -1.15), (0.95, -0.7), (0.95, 0.62), (0.62, 0.62), (0.62, 0.9), (0.3, 0.9), (0.3, 0.62), (-0.3, 0.62), (-0.3, 0.9), (-0.62, 0.9), (-0.62, 0.62), (-0.95, 0.62)]
    s.plate(wall, 0.3, m["iron"], bevel=0.05, dome=0.06, line=0.095)
    s.plate([(x * 0.76, z * 0.74 - 0.08) for x, z in SHIELD], 0.18, m["blue"], (0, -0.22, 0), bevel=0.04, dome=0.12, line=0.07)
    s.ball((0, -0.42, -0.02), (0.42, 0.34, 0.4), m["green"], shape=_heart, line=0.06)


@tilted(0, 1.02)
def guardian_seal(s, m):
    s.lathe([(0.95, 0), (1.02, 0.08), (1.02, 0.22), (0.95, 0.3)], m["gold"], (0, 0.15, 0), aim((0, -1, 0)), seg=40, line=0.095)
    s.lathe([(0.8, 0), (0.74, 0.08)], m["blue"], (0, -0.14, 0), aim((0, -1, 0)), seg=40, line=0)
    s.plate([(x * 0.52, z * 0.52) for x, z in SHIELD], 0.12, m["gold"], (0, -0.28, 0.02), bevel=0.03, dome=0.1, line=0.06)
    _gem(s, (0, -0.42, 0.0), 0.2, 0.34, m["white"], line=0.05)
    for i in range(6):
        a = math.tau * i / 6 + math.pi / 6
        s.ball((0.98 * math.cos(a), -0.1, 0.98 * math.sin(a)), 0.15, m["ice"], line=0.055)


@tilted(0, 1.0)
def undying_heart(s, m):
    s.ball((0, 0, -0.02), (0.98, 0.9, 0.95), m["green"], shape=_heart, line=0.09)
    s.ball((-0.46, -0.48, 0.45), (0.17, 0.06, 0.1), m["white"], (0, 38, 0), line=0)
    for k in (-1, 1):
        s.tube([(k * 0.98, -0.2, 0.75), (k * 0.35, -0.62, 0.3), (-k * 0.2, -0.66, -0.25), (-k * 0.7, -0.3, -0.75)], [0.03, 0.1, 0.1, 0.05], m["gold"], line=0.06)
    for x in (-1, 0, 1):
        s.lathe([(0.15, 0), (0.17, 0.12), (0.004, 0.5 if x == 0 else 0.36)], m["gold"], (x * 0.36, 0, 0.68 - 0.02 * abs(x)), aim((x * 0.35, 0, 1)), seg=8, squash=0.6, line=0.07)


@tilted(0, 1.05)
def holy_grail(s, m):
    s.lathe([(0.55, -1.15), (0.58, -1.05), (0.22, -0.88), (0.13, -0.5), (0.2, -0.32), (0.13, -0.18), (0.5, 0.05), (0.74, 0.45), (0.78, 0.85), (0.68, 0.86)], m["gold"], line=0.095)
    s.lathe([(0.66, 0), (0.6, 0.06), (0.02, 0.1)], m["green"], (0, 0, 0.78), line=0)
    for az in (-40, 0, 40):
        a = math.radians(az)
        s.ball((0.7 * math.sin(a), -0.7 * math.cos(a), 0.42), (0.13, 0.08, 0.16), m["blue"] if az else m["red"], (0, 0, az), line=0.05)
    for x, z, r in ((-0.3, 1.15, 0.11), (0.15, 1.3, 0.14), (0.45, 1.08, 0.09)):
        s.ball((x, -0.1, z), r, m["leaf"], line=0.05)


@tilted(32, 1.0)
def archmage_staff(s, m):
    s.limb((0, 0, -1.45), (0, 0, 0.35), 0.09, 0.11, m["wood"], line=0.08)
    for z in (-0.7, 0.2):
        s.lathe([(0.12, 0), (0.17, 0.05), (0.12, 0.14)], m["gold"], (0, 0, z), line=0.06)
    for k in range(3):
        a = math.radians(90 + 120 * k)
        x, y = math.cos(a), math.sin(a) * 0.6
        s.tube([(0, 0, 0.3), (x * 0.5, y * 0.5, 0.55), (x * 0.52, y * 0.5, 1.05), (x * 0.2, y * 0.2, 1.4)], [0.1, 0.1, 0.08, 0.02], m["gold"], line=0.07)
    _gem(s, (0, -0.05, 0.9), 0.32, 0.5, m["violet"], line=0.075)
    for x, z in ((-0.72, 1.1), (0.75, 0.6)):
        _gem(s, (x, 0, z), 0.13, 0.24, m["blue"], line=0.055)


CRAFTED = {
    "great_sword": great_sword, "spread_bow": spread_bow, "blood_axe": blood_axe, "giant_hammer": giant_hammer, "spell_blade": spell_blade,
    "storm_gloves": storm_gloves, "wind_mail": wind_mail, "frost_whip": frost_whip, "thunder_crossbow": thunder_crossbow, "thorn_mail": thorn_mail,
    "bastion_shield": bastion_shield, "guardian_seal": guardian_seal, "undying_heart": undying_heart, "holy_grail": holy_grail, "archmage_staff": archmage_staff,
}  # fmt: skip
PICTURES = {
    f"gear_{name}": thing(build, 128, 3.0, yaw=14)
    for name, build in {"blade": blade, "string": string, "plate": plate, "heart": heart, "crystal": crystal, **CRAFTED}.items()
}


# ---- relics ------------------------------------------------------------------
def _ring(s, r, z, tube, mat, squash=1.0, line=0.06):
    path = [(r * math.cos(a), r * squash * math.sin(a), z) for a in [math.tau * i / 24 for i in range(25)]]
    s.tube(path, [tube] * 25, mat, steps=2, line=line)


@tilted(-12)
def hasty_coin(s, m):
    face = aim((0.25, -1, 0.1))
    s.lathe([(0.004, -0.14), (0.86, -0.14), (0.92, -0.05), (0.92, 0.05), (0.86, 0.14), (0.004, 0.14)], m["gold"], (0.18, 0, 0), face, seg=40, line=0.095)
    s.plate([(0.12, 0.52), (-0.3, -0.04), (-0.05, -0.04), (-0.14, -0.52), (0.3, 0.1), (0.05, 0.1)], 0.1, m["white"], (0.22, -0.2, 0.02), (0, 0, 14), bevel=0.01, line=0.055)
    for z, length in ((0.5, 0.5), (0.05, 0.75), (-0.42, 0.45)):
        s.limb((-0.85, 0, z), (-0.85 - length, 0, z), 0.08, 0.02, m["wind"], line=0.055)


@tilted(0)
def blood_fury(s, m):
    s.ball((0, 0, -0.12), (0.95, 0.88, 0.92), m["red"], shape=_heart, line=0.09)
    s.plate([(0.08, 0.7), (-0.22, 0.2), (0.12, 0.05), (-0.12, -0.7), (0.3, 0.12), (0.0, 0.28)], 0.1, m["dark"], (0, -0.8, 0.0), bevel=0.01, line=0)
    for x, h in ((-0.5, 0.7), (0, 1.0), (0.5, 0.75)):
        s.lathe([(0.2 * h, 0), (0.24 * h, 0.16 * h), (0.1 * h, 0.5 * h), (0.004, 0.8 * h)], m["spark"], (x * 0.9, 0.25, 0.55), (0, x * 30, 0), line=0.06)


@tilted(0)
def lone_wolf(s, m):
    fur = m["iron"]
    s.ball((0, 0, 0.1), (0.78, 0.7, 0.72), fur, line=0.09)
    for x in (-1, 1):
        s.lathe([(0.3, 0), (0.24, 0.3), (0.004, 0.78)], fur, (x * 0.48, 0.02, 0.5), (0, x * 18, 0), seg=10, squash=0.5, line=0.08)
        s.lathe([(0.34, 0), (0.2, 0.25), (0.004, 0.6)], fur, (x * 0.62, -0.05, -0.08), aim((x, -0.1, -0.5)), seg=8, squash=0.6, line=0.075)
        s.ball((x * 0.3, -0.62, 0.22), (0.15, 0.06, 0.08), m["spark"], (0, x * -20, 0), line=0.035)
    s.ball((0, -0.62, -0.18), (0.36, 0.5, 0.3), m["steel"], line=0.075)
    s.ball((0, -1.08, -0.06), (0.15, 0.1, 0.11), m["dark"], line=0.03)
    for x in (-0.16, 0.16):
        s.lathe([(0.07, 0), (0.004, 0.24)], m["white"], (x, -0.9, -0.36), (180, 0, 0), line=0.04)


@tilted(36, 1.05)
def glass_blade(s, m):
    _sword(s, m, m["ice"], 0.32, 1.7, gem="blue")
    s.tube([(-0.16, -0.16, 0.95), (0.08, -0.17, 0.62), (-0.1, -0.17, 0.4), (0.14, -0.16, 0.05)], [0.02, 0.035, 0.035, 0.02], m["blue"], line=0)
    for x, z in ((0.55, 0.85), (-0.6, 0.45), (0.62, 0.2)):
        _gem(s, (x, 0, z), 0.11, 0.2, m["ice"], line=0.05)


@tilted(16)
def opening_bell(s, m):
    s.lathe([(0.9, -0.75), (0.92, -0.62), (0.68, -0.35), (0.56, 0.2), (0.4, 0.55), (0.004, 0.7)], m["gold"], line=0.095)
    s.ball((0, -0.1, -0.85), 0.2, m["dark"], line=0.065)
    _ring(s, 0.71, -0.33, 0.045, m["red"], line=0)
    s.tube([(-0.2, 0, 0.62), (-0.18, 0, 1.0), (0.18, 0, 1.0), (0.2, 0, 0.62)], [0.09] * 4, m["gold"], line=0.07)
    for x in (-1, 1):
        s.tube([(x * 1.02, 0, 0.35), (x * 1.14, 0, 0.0), (x * 1.08, 0, -0.35)], [0.02, 0.06, 0.02], m["spark"], line=0.045)


@tilted(0)
def golden_hide(s, m):
    s.plate([(x * 1.0, z * 0.98) for x, z in SHIELD], 0.28, m["gold"], bevel=0.06, dome=0.22, line=0.095)
    for row in range(4):
        n = 4 - (row > 2) - (row % 2)
        for i in range(n):
            x = (i - (n - 1) / 2) * 0.42
            s.ball((x, -0.36, 0.55 - row * 0.36), (0.22, 0.1, 0.24), m["spark"] if (row + i) % 3 == 0 else m["gold"], (18, 0, 0), line=0.05)


@tilted(0)
def echo_shell(s, m):
    spiral = [math.tau * 1.9 * i / 26 for i in range(27)]
    s.tube([(-(0.1 + 0.105 * a) * math.cos(a) * 0.62, -0.32 + 0.03 * a, (0.1 + 0.105 * a) * math.sin(a) * 0.62) for a in spiral], [0.09 + 0.021 * a for a in spiral], m["violet"], steps=2, line=0.085)
    s.lathe([(0.3, 0), (0.44, 0.28), (0.62, 0.5), (0.55, 0.52), (0.2, 0.1)], m["cord"], (0.42, 0.0, -0.5), aim((0.9, -0.35, -0.5)), line=0.08)
    for k in (0, 1):
        r = 0.45 + 0.3 * k
        s.tube([(0.62 + r * math.cos(a), 0, 0.42 + r * math.sin(a)) for a in (-0.35, 0.2, 0.75, 1.3)], [0.02, 0.055, 0.055, 0.02], m["wind"], line=0.045)


@tilted(0)
def vengeance(s, m):
    s.ball((0, 0, 0.2), (0.78, 0.72, 0.76), m["cord"], line=0.09)
    s.box((0, -0.18, -0.55), (0.72, 0.62, 0.42), m["cord"], bevel=0.12, line=0.08)
    for x in (-1, 1):
        s.ball((x * 0.33, -0.58, 0.14), (0.23, 0.12, 0.22), m["dark"], line=0.05)
        s.ball((x * 0.33, -0.7, 0.13), 0.09, m["red"], line=0)
        _tilt_from = len(s.parts["all"]["objects"])
        s.limb((0, 0.35, -1.15), (0, 0.35, -0.3), 0.08, 0.08, m["grip"], line=0.065)
        s.lathe([(0.17, 0), (0.17, 1.5), (0.004, 1.85)], m["red"], (0, 0.35, -0.3), seg=4, squash=0.4, smooth=False, line=0.07)
        _tilt(s, _tilt_from, x * 42)
    s.lathe([(0.09, 0), (0.004, 0.2)], m["dark"], (0, -0.72, -0.16), line=0)
    for x in (-0.18, 0, 0.18):
        s.limb((x, -0.52, -0.72), (x, -0.52, -0.42), 0.025, 0.025, m["dark"], line=0)


@tilted(0)
def winter_crown(s, m):
    s.lathe([(0.82, -0.6), (0.88, -0.55), (0.9, -0.15), (0.82, -0.1), (0.78, -0.12), (0.76, -0.55)], m["steel"], squash=0.75, line=0.09)
    for i in range(9):
        a = math.tau * i / 9 - math.pi / 2
        h = 1.15 if i % 3 == 0 else 0.7
        s.lathe([(0.17, 0), (0.2, 0.2), (0.004, h)], m["ice"], (0.82 * math.cos(a), 0.62 * math.sin(a), -0.2), aim((0.25 * math.cos(a), 0.2 * math.sin(a), 1)), seg=6, smooth=False, line=0.075)
    _gem(s, (0, -0.72, -0.34), 0.17, 0.24, m["blue"], line=0.055)
    for x in (-0.48, 0.48):
        s.ball((x, -0.58, -0.35), 0.1, m["white"], line=0.045)


@tilted(0, 0.98)
def twin_banner(s, m):
    for x, mat in ((-1, m["green"]), (1, m["red"])):
        start = len(s.parts["all"]["objects"])
        s.limb((0, 0, -1.3), (0, 0, 1.15), 0.07, 0.07, m["wood"], line=0.07)
        s.ball((0, 0, 1.2), 0.13, m["gold"], line=0.055)
        s.plate([(x * 0.06, 1.0), (x * 0.95, 0.88), (x * 0.72, 0.5), (x * 0.95, 0.1), (x * 0.06, 0.16)][:: -x], 0.1, mat, (0, -0.05, 0), bevel=0.02, line=0.08)
        s.ball((x * 0.36, -0.14, 0.56), (0.15, 0.05, 0.15), m["white"], line=0)
        _tilt(s, start, x * 20, at=(x * 0.12, -0.12 * x, 0))


@tilted(12)
def mana_flask(s, m):
    s.lathe([(0.004, -1.0), (0.62, -0.94), (0.86, -0.45), (0.72, 0.05), (0.28, 0.42), (0.24, 0.8), (0.34, 0.86), (0.3, 0.95), (0.004, 0.95)], m["blue"], line=0.095)
    s.lathe([(0.2, 0), (0.22, 0.3), (0.004, 0.34)], m["wood"], (0, 0, 0.9), line=0.07)
    _ring(s, 0.3, 0.45, 0.06, m["gold"], line=0.05)
    s.ball((-0.4, -0.66, -0.2), (0.1, 0.05, 0.24), m["white"], (0, 18, 0), line=0)
    for x, z, r in ((0.2, -0.5, 0.12), (0.42, -0.15, 0.08), (-0.05, -0.12, 0.07)):
        s.ball((x, -0.72, z), r, m["ice"], line=0)
    for x, z in ((0.85, 0.75), (-0.75, 0.6)):
        _gem(s, (x, 0, z), 0.1, 0.2, m["ice"], line=0.05)


@tilted(28)
def phoenix_feather(s, m):
    orange = s.mat("#ff8a1f", 0.35, 0, 0.5)
    s.plate([(0, 1.35), (0.34, 0.95), (0.5, 0.35), (0.42, -0.05), (0.52, -0.3), (0.2, -0.68), (-0.2, -0.68), (-0.36, -0.42), (-0.52, -0.38), (-0.42, 0.0), (-0.52, 0.4), (-0.3, 1.0)], 0.12, m["red"], bevel=0.04, dome=0.12, line=0.09)
    s.plate([(0, 1.0), (0.22, 0.55), (0.26, 0.0), (0, -0.5), (-0.26, 0.0), (-0.22, 0.55)], 0.1, orange, (0, -0.15, 0), bevel=0.03, dome=0.06, line=0)
    s.ball((0, -0.28, 0.18), (0.13, 0.06, 0.26), m["spark"], line=0)
    s.limb((0, -0.05, -1.35), (0, -0.2, 0.75), 0.06, 0.02, m["cord"], line=0.045)


@tilted(0)
def giant_brew(s, m):
    s.lathe([(0.6, -0.95), (0.72, -0.4), (0.72, 0.1), (0.62, 0.62), (0.004, 0.62)], m["wood"], (-0.12, 0, 0), line=0.095)
    for z, r in ((-0.68, 0.7), (0.3, 0.74)):
        _ring_path = [(-0.12 + r * math.cos(a), r * math.sin(a), z) for a in [math.tau * i / 24 for i in range(25)]]
        s.tube(_ring_path, [0.065] * 25, m["gold"], steps=2, line=0.05)
    s.tube([(0.55, -0.1, 0.35), (1.1, -0.2, 0.3), (1.12, -0.2, -0.45), (0.55, -0.1, -0.5)], [0.11, 0.12, 0.12, 0.11], m["wood"], line=0.08)
    for x, y, z, r in ((-0.5, -0.2, 0.68, 0.28), (-0.1, -0.35, 0.74, 0.32), (0.3, -0.2, 0.68, 0.28), (-0.1, 0.1, 0.86, 0.34), (-0.62, -0.42, 0.42, 0.15)):
        s.ball((x, y, z), r, m["cord"], line=0.07)
    s.plate([(0, 0.26), (0.24, 0), (0.1, 0), (0.1, -0.26), (-0.1, -0.26), (-0.1, 0), (-0.24, 0)], 0.08, m["leaf"], (-0.12, -0.74, -0.18), bevel=0.01, line=0.05)


@tilted(-8)
def treasure_map(s, m):
    paper = s.mat("#ecc98a", 0.8)
    s.plate([(-0.85, 0.7), (-0.3, 0.6), (0.3, 0.74), (0.85, 0.62), (0.8, -0.65), (0.3, -0.55), (-0.3, -0.7), (-0.85, -0.58)], 0.08, paper, bevel=0.02, line=0.085)
    for z in (0.72, -0.68):
        s.limb((-0.95, -0.02, z), (0.95, -0.02, z), 0.14, 0.14, paper, line=0.08)
    for x, z in ((-0.6, -0.35), (-0.38, -0.12), (-0.1, -0.08), (0.12, 0.1)):
        s.ball((x, -0.1, z), (0.09, 0.03, 0.055), m["grip"], (0, -35, 0), line=0)
    for r in (45, -45):
        s.box((0.42, -0.1, 0.24), (0.52, 0.05, 0.12), m["red"], (0, r, 0), bevel=0.01, line=0)
    s.lathe([(0.004, -0.06), (0.26, -0.06), (0.26, 0.06), (0.004, 0.06)], m["gold"], (0.72, -0.2, -0.72), aim((0.1, -1, 0.2)), line=0.065)


@tilted(0)
def war_horn(s, m):
    s.tube([(-1.05, 0, 0.62), (-0.75, 0, 0.0), (-0.1, 0, -0.42), (0.55, 0, -0.15), (0.85, 0, 0.45)], [0.09, 0.17, 0.27, 0.38, 0.52], m["cord"], steps=4, line=0.095)
    s.lathe([(0.52, 0), (0.6, 0.05), (0.58, 0.16), (0.44, 0.16), (0.3, -0.1)], m["gold"], (0.86, 0, 0.44), aim((0.42, -0.1, 1)), line=0.08)
    s.ball((-1.07, 0, 0.66), (0.14, 0.14, 0.12), m["gold"], line=0.06)
    for p, r, d in (((-0.52, 0, -0.18), 0.23, (1, 0, -0.75)), ((0.22, 0, -0.35), 0.35, (1, 0, 0.2))):
        s.lathe([(r, -0.08), (r + 0.05, -0.04), (r + 0.05, 0.04), (r, 0.08)], m["red"], p, aim(d), line=0.055)
    s.tube([(-0.5, -0.1, -0.35), (-0.1, -0.2, -0.95), (0.25, -0.1, -0.65)], [0.045] * 3, m["grip"], line=0.05)


@tilted(0)
def tyrant_crown(s, m):
    s.lathe([(0.82, -0.55), (0.86, -0.5), (0.9, -0.1), (0.8, -0.05), (0.76, -0.5)], m["dark"], squash=0.75, line=0.09)
    for i in range(7):
        a = math.tau * i / 7 - math.pi / 2
        h = 1.25 if i == 0 else 0.85
        s.lathe([(0.2, 0), (0.15, 0.35), (0.004, h)], m["dark"], (0.83 * math.cos(a), 0.62 * math.sin(a), -0.15), aim((0.4 * math.cos(a), 0.3 * math.sin(a), 1)), seg=5, smooth=False, line=0.075)
    _gem(s, (0, -0.72, -0.28), 0.24, 0.34, m["red"], line=0.06)
    for x in (-0.5, 0.5):
        _gem(s, (x, -0.58, -0.3), 0.12, 0.17, m["red"], line=0.045)
    for x, z in ((0.05, -0.85), (0.5, -0.78)):
        s.ball((x, -0.66, z), (0.08, 0.05, 0.14), m["red"], line=0.04)


@tilted(10)
def borrowed_time(s, m):
    for z in (-1.0, 1.0):
        s.lathe([(0.004, -0.1), (0.75, -0.1), (0.78, 0.0), (0.75, 0.1), (0.004, 0.1)], m["grip"], (0, 0, z), line=0.085)
    s.lathe([(0.004, -0.92), (0.55, -0.88), (0.56, -0.5), (0.1, 0.0), (0.56, 0.5), (0.55, 0.88), (0.004, 0.92)], m["ice"], line=0.08)
    s.lathe([(0.004, -0.6), (0.46, -0.6), (0.3, -0.36), (0.004, -0.2)], m["red"], (0, -0.2, 0), line=0)
    s.lathe([(0.004, 0.08), (0.36, 0.42), (0.004, 0.44)], m["red"], (0, -0.24, 0), line=0)
    for x in (-0.68, 0.68):
        s.limb((x, 0, -0.95), (x, 0, 0.95), 0.08, 0.08, m["gold"], line=0.06)
    s.ball((0, -0.72, 1.0), (0.17, 0.08, 0.13), m["red"], line=0.045)


@tilted(0)
def greedy_idol(s, m):
    s.lathe([(0.75, -1.1), (0.72, -0.9), (0.55, -0.85)], m["dark"], line=0.08)
    s.ball((0, 0, -0.38), (0.72, 0.62, 0.58), m["gold"], line=0.09)
    s.ball((0, -0.05, 0.42), (0.6, 0.55, 0.52), m["gold"], line=0.09)
    for x in (-1, 1):
        s.ball((x * 0.24, -0.52, 0.55), (0.15, 0.1, 0.15), m["red"], line=0.05)
        s.ball((x * 0.24, -0.61, 0.55), (0.05, 0.04, 0.1), m["dark"], line=0)
        s.lathe([(0.15, 0), (0.004, 0.42)], m["gold"], (x * 0.42, 0, 0.78), (0, x * 28, 0), line=0.065)
        s.limb((x * 0.68, -0.15, -0.2), (x * 0.3, -0.6, -0.4), 0.17, 0.14, m["gold"], line=0.07)
    s.box((0, -0.52, 0.22), (0.6, 0.12, 0.16), m["dark"], bevel=0.05, line=0.05)
    for x in (-0.18, 0, 0.18):
        s.box((x, -0.6, 0.24), (0.11, 0.05, 0.12), m["cord"], bevel=0.01, line=0)
    _gem(s, (0, -0.72, -0.42), 0.18, 0.26, m["green"], line=0.055)


@tilted(-8)
def soul_contract(s, m):
    paper = s.mat("#e9d5b0", 0.8)
    s.plate([(-0.72, 0.85), (0.72, 0.85), (0.7, -0.75), (0.35, -0.62), (0.0, -0.82), (-0.38, -0.64), (-0.7, -0.8)], 0.08, paper, bevel=0.02, line=0.085)
    s.limb((-0.85, -0.02, 0.9), (0.85, -0.02, 0.9), 0.15, 0.15, paper, line=0.08)
    for z, w in ((0.5, 0.95), (0.26, 0.8), (0.02, 0.9)):
        s.box((-0.02, -0.08, z), (w, 0.03, 0.06), m["dark"], bevel=0, line=0)
    s.ball((0.3, -0.12, -0.42), (0.27, 0.08, 0.27), m["red"], line=0.06)
    s.ball((0.3, -0.2, -0.38), (0.13, 0.04, 0.13), m["dark"], line=0)
    s.lathe([(0.004, -0.1), (0.05, 0), (0.12, 0.3), (0.05, 0.95), (0.004, 1.15)], m["violet"], (-0.15, -0.35, -0.55), (0, -38, 0), squash=0.3, line=0.06)


@tilted(0)
def hollow_heart(s, m):
    s.ball((0, 0, -0.05), (1.05, 0.9, 1.0), m["iron"], shape=_heart, line=0.09)
    s.ball((0.05, -0.55, -0.02), (0.5, 0.42, 0.5), m["dark"], shape=_heart, line=0.06)
    s.ball((0.05, -0.86, -0.05), (0.2, 0.12, 0.2), m["violet"], shape=_heart, line=0)
    for path in ([(-0.55, -0.62, 0.62), (-0.42, -0.72, 0.4), (-0.58, -0.7, 0.2)], [(0.62, -0.6, 0.5), (0.5, -0.72, 0.22), (0.66, -0.6, 0.02)], [(-0.1, -0.6, -0.68), (-0.2, -0.66, -0.5), (-0.02, -0.72, -0.42)]):
        s.tube(path, [0.03, 0.045, 0.02], m["violet"], line=0)
    chain = [math.radians(d) for d in range(-38, 40, 13)]
    for k, a in enumerate(chain):
        s.ball((1.12 * math.sin(a), -0.92 * math.cos(a) - 0.05, -0.42 + 0.12 * math.sin(a)), (0.13, 0.06, 0.08), m["steel"], (0, 0, math.degrees(a)), line=0.045)


@tilted(12)
def forbidden_book(s, m):
    s.box((0, 0.05, 0), (1.5, 0.5, 1.95), m["cord"], bevel=0.05, line=0.06)
    for y in (-0.24, 0.34):
        s.box((0, y, 0), (1.66, 0.12, 2.1), m["violet"] if y > 0 else s.mat("#3d2470", 0.5), bevel=0.05, line=0.085)
    s.ball((0.02, -0.34, 0.12), (0.42, 0.14, 0.32), m["cord"], line=0.06)
    s.ball((0.02, -0.45, 0.12), (0.2, 0.08, 0.22), m["red"], line=0)
    s.ball((0.02, -0.52, 0.12), (0.06, 0.03, 0.17), m["dark"], line=0)
    for x in (-0.7, 0.7):
        for z in (-0.92, 0.92):
            s.ball((x, -0.32, z), 0.14, m["gold"], line=0.05)
    for z in (-0.5, 0.72):
        s.box((0.0, -0.33, z), (1.0, 0.06, 0.09), m["gold"], bevel=0.02, line=0.035)


RELICS = [
    hasty_coin, blood_fury, lone_wolf, glass_blade, opening_bell, golden_hide, echo_shell, vengeance, winter_crown, twin_banner,
    mana_flask, phoenix_feather, giant_brew, treasure_map, war_horn,
    tyrant_crown, borrowed_time, greedy_idol, soul_contract, hollow_heart, forbidden_book,
]  # fmt: skip
RELIC_NAMES = (
    "hasty_coin blood_fury lone_wolf glass_blade opening_bell golden_hide echo_shell vengeance winter_crown twin_banner mana_flask phoenix_feather giant_brew treasure_map war_horn "
    "tyrant_crown borrowed_time greedy_idol soul_contract hollow_heart forbidden_book"
).split()
PICTURES.update({f"relic_{name}": thing(build, 128, 3.0, yaw=14) for name, build in zip(RELIC_NAMES, RELICS)})
