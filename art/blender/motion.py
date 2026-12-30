"""Moves the models: a small skeleton bends the parts, and every pose is rendered as one picture of a film strip.

A pose is a dict of joints in degrees (metres for shifts). Anything left out is at rest.

    turn    whole figure turns towards where it walks     x, z    shift along the picture / up from the ground
    lean, side, twist       chest: forwards, sideways, around          squash  taller (+) or flatter (-)
    nod, tilt, look         head: down, sideways, around               roll    topples over in the picture, -90 = on its back
    armF, armB              (forwards, outwards, around) at the shoulder
    elbowF, elbowB, handF, handB                          bend upwards
    legF, legB, kneeF, kneeB                              swing forwards, bend backwards
    cloak                   lifts away from the back
    tail, wing              tail swings sideways, wings beat (+ = up)     jaw   opens
    draw, string            metres the bow hand pulls back, and the string on its own
    arrow                   0 = not in the hand (pieces marked by the model with `ob["prop"] = "arrow"`)
"""

import math

import numpy as np

EMPTY3 = (0, 0, 0)
SIDES = ("F", "B")


def rot(axis, degrees):
    a = math.radians(degrees)
    c, s = math.cos(a), math.sin(a)
    return np.array({
        "x": [(1, 0, 0), (0, c, -s), (0, s, c)],
        "y": [(c, 0, s), (0, 1, 0), (-s, 0, c)],
        "z": [(c, -s, 0), (s, c, 0), (0, 0, 1)],
    }[axis])


def around(points, pivot, matrix):
    return (points - pivot) @ matrix.T + pivot


def ease(p):
    return p * p * (3 - 2 * p)


def smooth(low, high, value):
    return ease(np.clip((value - low) / (high - low), 0, 1))


def blended(points, pivot, turns, weight):
    """Turns each point by its own share of the angles, so the mesh bends instead of breaking."""
    out = points
    for axis, degrees in turns:
        if not degrees:
            continue
        a = np.radians(degrees) * weight
        c, s, d = np.cos(a), np.sin(a), out - pivot
        x, y, z = d.T
        out = pivot + np.stack({
            "x": (x, y * c - z * s, y * s + z * c),
            "y": (x * c + z * s, y, z * c - x * s),
            "z": (x * c - y * s, x * s + y * c, z),
        }[axis], 1)
    return out


class Puppet:
    """Remembers a finished model at rest and bends copies of it. Build it before `Stage.turn`."""

    def __init__(self, stage, scale=1.0, hands=None, knee=0.55, upright=(), nock=None, follow=None):
        """`upright` hands keep what they hold pointing up however the arm turns. `nock` is where a bow's string is held.
        `follow` says what a part hangs on when its name would mislead: {"cloak": "head"} for long hair, "body" for a shell."""
        self.follow = follow or {}
        self.stage, self.scale, self.knee, self.upright = stage, scale, knee, upright
        self.nock = None if nock is None else np.array(nock, float)
        self.hands = {side: np.array(at, float) for side, at in (hands or {}).items()}
        self.pivots = {name: np.array(part["pivot"], float) for name, part in stage.parts.items()}
        self.objects = []
        for name, part in stage.parts.items():
            for ob in part["objects"]:
                if name.startswith(("arm", "leg", "body")):
                    self._refine(ob)
                self.objects.append((name, ob, self._world(ob)))

    @staticmethod
    def _world(ob):
        mesh = ob.data
        flat = np.empty(len(mesh.vertices) * 3)
        mesh.vertices.foreach_get("co", flat)
        turn = np.array(ob.matrix_world)
        return flat.reshape(-1, 3) @ turn[:3, :3].T + turn[:3, 3]

    @staticmethod
    def _refine(ob):
        """Long smooth pieces get rings to bend at."""
        import bmesh

        if not ob.data.polygons or not ob.data.polygons[0].use_smooth:
            return
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        long = [e for e in bm.edges if e.calc_length() > 0.16]
        if long:
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=2, use_grid_fill=True)
            bm.to_mesh(ob.data)
        bm.free()

    def _arm(self, points, side, pose, name):
        shoulder = self.pivots.get(f"arm{side}", self.pivots[name])
        hand = self.hands.get(side)
        if hand is not None:
            along = hand - shoulder
            length = np.linalg.norm(along)
            along = along / length
            share = (points - shoulder) @ along / length
            middle = points.mean(0)
            m = np.clip((middle - shoulder) @ along, 0, length)
            held = np.linalg.norm(middle - shoulder - along * m) > 0.2 or share.mean() > 0.9 or self._pole(points, shoulder, along)
            grip = np.ones(len(points)) if held else smooth(0.85, 1.0, share)
            fore = np.ones(len(points)) if held else smooth(0.4, 0.62, share)
            wrist, elbow = pose.get(f"hand{side}", 0), pose.get(f"elbow{side}", 0)
            if side in self.upright:
                wrist -= 0.92 * (pose.get(f"arm{side}", EMPTY3)[0] + elbow)
            points = blended(points, hand, [("x", -wrist)], grip)
            points = blended(points, shoulder + along * length * 0.5, [("x", -elbow)], fore)
        fwd, out, about = pose.get(f"arm{side}", EMPTY3)
        # Past level, outwards is the other way round.
        away = (-out if side == "F" else out) * math.cos(math.pi * min(1, max(0, fwd / 90)))
        return around(points, shoulder, rot("z", about) @ rot("y", away) @ rot("x", -fwd))

    @staticmethod
    def _pole(points, shoulder, along):
        """A shaft through the fist: long, and most of it nowhere near the arm."""
        off = points - shoulder
        return np.linalg.norm(off - np.outer(off @ along, along), axis=1).max() > 0.75

    def _leg(self, points, side, pose, drop):
        hip = self.pivots[f"leg{side}"]
        knee = np.array((hip[0], hip[1], hip[2] * self.knee))
        points = blended(points, knee, [("x", pose.get(f"knee{side}", 0))], smooth(knee[2] + 0.07, knee[2] - 0.07, points[:, 2]))
        points = around(points, hip, rot("x", -pose.get(f"leg{side}", 0)))
        # Crouching presses the legs together; a jump takes them along.
        squeeze = 1 + min(0, drop) / hip[2]
        return points * (1, 1, max(0.35, squeeze)) + (0, 0, max(0, drop))

    def _bent(self, name, points, pose):
        bone = name.split(".")[0]
        bone = self.follow.get(bone, bone)
        drop = pose.get("z", 0)
        if bone in ("legF", "legB"):
            return self._leg(points, bone[-1], pose, drop)
        waist = self.pivots["body"]
        if bone in ("armF", "armB"):
            points = self._arm(points, bone[-1], pose, name)
        elif bone in ("wingF", "wingB"):
            beat = pose.get("wing", 0) * (-1 if bone == "wingF" else 1)
            points = around(points, self.pivots[bone], rot("y", beat) @ rot("z", -beat * 0.4))
        elif bone == "tail":
            root = self.pivots["tail"]
            far = smooth(0, 1.1, np.linalg.norm(points - root, axis=1))
            points = blended(points, root, [("z", pose.get("tail", 0))], far)
        elif bone in ("head", "jaw"):
            if bone == "jaw":
                points = around(points, self.pivots["jaw"], rot("x", pose.get("jaw", 0)))
            points = around(points, self.pivots["head"], rot("z", pose.get("look", 0)) @ rot("y", pose.get("tilt", 0)) @ rot("x", pose.get("nod", 0)))
        elif bone == "cloak":
            top = self.pivots["cloak"]
            depth = np.clip((top[2] - points[:, 2]) / max(0.4, top[2]), 0, 1)
            points = blended(points, top, [("x", pose.get("cloak", 0))], 0.35 + 0.65 * depth)
            points = points + np.stack([0 * depth, 0.06 * depth * np.sin(depth * 6 + math.radians(pose.get("flutter", 0))), 0 * depth], 1)
        chest = max(p[2] for n, p in self.pivots.items() if n.startswith(("head", "arm"))) - 0.05
        weight = smooth(waist[2] - 0.1, chest, points[:, 2]) if bone == "body" else np.ones(len(points))
        turns = [("x", pose.get("lean", 0)), ("y", pose.get("side", 0)), ("z", pose.get("twist", 0))]
        return blended(points, waist, turns, weight) + (0, 0, drop)

    def pose(self, yaw, pose):
        grow = pose.get("squash", 0)
        size = np.array((1 - grow * 0.5, 1 - grow * 0.5, 1 + grow)) * self.scale
        turn = rot("y", pose.get("roll", 0)) @ rot("z", yaw + pose.get("turn", 0))
        shift = np.array((pose.get("x", 0), 0, pose.get("lift", 0)))
        for name, ob, rest in self.objects:
            if self.nock is not None and (name == "armB" or ob.get("prop") == "string"):
                pull = pose.get("draw", 0) + (0 if name == "armB" else pose.get("string", 0))
                near = smooth(0.95, 0, np.linalg.norm(rest - self.nock, axis=1)) if name != "armB" else smooth(-0.3, 0.1, rest[:, 0])
                rest = rest + np.outer(near, np.array((-0.97, 0.23, 0)) * pull)
            points = (self._bent(name, rest, pose) * size) @ turn.T + shift
            if pose.get(ob.get("prop"), 1) < 0.5:
                points = points * 0 + (0, 0, -99)
            ob.matrix_world = _identity()
            ob.data.vertices.foreach_set("co", points.ravel())
            ob.data.update()


def _identity():
    from mathutils import Matrix

    return Matrix.Identity(4)


# ---- clips -----------------------------------------------------------------
def mix(a, b, p):
    out = {}
    for key in {*a, *b}:
        zero = EMPTY3 if key in ("armF", "armB") else 0
        zero = 1 if key == "arrow" else zero
        x, y = a.get(key, zero), b.get(key, zero)
        out[key] = tuple(i + (j - i) * p for i, j in zip(x, y)) if key in ("armF", "armB") else x + (y - x) * p
    return out


def film(keys, count, first=0.0, last=1.0):
    """`count` poses spread over keys of (time, pose)."""
    poses = []
    for i in range(count):
        t = first + (last - first) * i / max(1, count - 1)
        after = next((k for k in keys if k[0] >= t - 1e-6), keys[-1])
        before = keys[max(0, keys.index(after) - 1)]
        span = after[0] - before[0]
        poses.append(mix(before[1], after[1], ease((t - before[0]) / span) if span else 1))
    return poses


WALK_TURN = 26


def walk(count=8, stride=34, swing=20, carry=()):
    """`carry` sides hold something heavy and hardly swing."""
    poses = []
    for i in range(count):
        a = math.tau * i / count
        s, c = math.sin(a), math.cos(a)
        reach = {side: 0.35 if side in carry else 1 for side in SIDES}
        poses.append({
            "turn": WALK_TURN, "z": 0.05 * abs(c) - 0.045, "lean": 7, "twist": 7 * s, "side": 2.5 * s, "look": -5 * s, "nod": 2 * abs(s),
            "legF": stride * s, "legB": -stride * s, "kneeF": 46 * max(0, c), "kneeB": 46 * max(0, -c),
            "armF": (-swing * s * reach["F"], 0, 0), "armB": (swing * s * reach["B"], 0, 0),
            "elbowF": 6 * reach["F"], "elbowB": 6 * reach["B"], "cloak": 20 + 6 * s, "flutter": 360 * i / count,
            "tail": 16 * s, "wing": 9 * c,
        })
    return poses


def idle(count=4):
    poses = []
    for i in range(count):
        s = math.sin(math.tau * i / count)
        poses.append({"z": -0.012 - 0.012 * s, "lean": 1.2 * s, "nod": -1.6 * s, "armF": (2.5 * s, 1.5 * s, 0), "armB": (-2.5 * s, 1.5 * s, 0), "cloak": 3 + 2.5 * s, "flutter": 360 * i / count, "tail": 9 * s, "wing": 5 * s})
    return poses


def glide(count=8):
    """Moving along without touching the ground."""
    poses = []
    for i in range(count):
        s, c = math.sin(math.tau * i / count), math.cos(math.tau * i / count)
        poses.append({
            "turn": 18, "z": 0.07 + 0.06 * s, "lean": 13 + 2 * c, "side": 2 * c, "nod": -5, "tail": 14 * c, "wing": 24 * s,
            "armF": (-14 + 5 * s, 6 + 3 * c, 0), "armB": (-18 - 5 * s, 8 + 3 * c, 0), "elbowF": 6, "elbowB": 8, "cloak": 26 + 6 * s, "flutter": 360 * i / count,
        })
    return poses


def hover(count=4):
    poses = []
    for i in range(count):
        s, c = math.sin(math.tau * i / count), math.cos(math.tau * i / count)
        poses.append({"z": 0.05 + 0.05 * s, "lean": 1.5 * c, "nod": -1.6 * c, "armF": (4 * c, 3 + 2 * s, 0), "armB": (-4 * c, 3 + 2 * s, 0), "cloak": 5 + 3 * s, "flutter": 360 * i / count, "tail": 9 * c, "wing": 14 * s})
    return poses


HURT = [(0, {"lean": -17, "nod": -14, "twist": -10, "armF": (-20, 18, 0), "armB": (-12, 22, 0), "x": -0.05, "cloak": -4}), (1, {"lean": -7, "nod": -5, "armB": (-5, 8, 0)})]

FALL = [
    (0, {"lean": -14, "nod": -16, "armF": (24, 20, 0), "armB": (24, 26, 0), "z": 0.05}),
    (0.3, {"lean": -10, "nod": -22, "armF": (50, 30, 0), "armB": (44, 34, 0), "roll": -26, "x": 0.12, "legF": 24, "kneeF": 20, "z": 0.06, "cloak": 24}),
    (0.75, {"lean": -4, "nod": -14, "armF": (64, 38, 0), "armB": (50, 44, 0), "roll": -80, "x": 0.95, "lift": 0.34, "legF": 34, "kneeF": 30, "legB": 14, "cloak": 8}),
    (1, {"nod": -8, "armF": (40, 48, 0), "armB": (30, 54, 0), "roll": -86, "x": 0.98, "lift": 0.3, "legF": 16, "kneeF": 22, "legB": 4}),
]

CHEER = [
    (0, {"z": -0.1, "lean": 8, "nod": 6}),
    (0.5, {"z": 0.22, "lean": -8, "nod": -14, "armF": (56, 26, 0), "armB": (72, 26, 0), "elbowB": 16, "legF": 18, "kneeF": 40, "legB": -12, "kneeB": 34, "cloak": 26}),
    (1, {"z": -0.06, "lean": 2, "armF": (24, 10, 0), "armB": (30, 10, 0)}),
]

# Attack: pulled back at the end of the first part, then the blow. `ultimate` is the big version.
ATTACKS = {
    "mace": {
        "windup": [(0, {"turn": 10}), (1, {"turn": 34, "twist": -34, "lean": -10, "side": -5, "nod": -4, "z": -0.05, "armB": (118, 24, 0), "elbowB": 34, "handB": 20, "armF": (8, 0, 0), "legF": 20, "legB": -16, "kneeB": 14, "x": -0.07, "cloak": 8})],
        "strike": [
            (0, {"turn": 38, "twist": 4, "lean": 6, "z": -0.02, "armB": (104, 6, 0), "elbowB": 14, "handB": -8, "armF": (-16, 6, 0), "legF": 30, "kneeF": 26, "legB": -20, "x": 0.02, "cloak": 22}),
            (0.22, {"turn": 42, "twist": 40, "lean": 24, "nod": 6, "z": -0.13, "armB": (26, -26, 0), "elbowB": 4, "handB": -52, "armF": (-34, 12, 0), "legF": 30, "kneeF": 8, "legB": -30, "x": 0.1, "cloak": 34}),
            (0.5, {"turn": 38, "twist": 36, "lean": 20, "nod": 4, "z": -0.11, "armB": (10, -22, 0), "handB": -58, "armF": (-26, 10, 0), "legF": 26, "kneeF": 8, "legB": -26, "x": 0.08, "cloak": 16}),
            (1, {"turn": 14, "twist": 6, "lean": 4, "z": -0.03, "armB": (4, 0, 0), "handB": -12, "legF": 8, "legB": -8, "cloak": 6}),
        ],
        "ultimate": [
            (0, {"z": -0.16, "lean": 16, "nod": 8, "turn": 14, "armB": (-10, 10, 0)}),
            (0.35, {"z": 0.34, "lean": -14, "nod": -14, "turn": 24, "armB": (150, 14, 0), "elbowB": 24, "armF": (30, 30, 0), "legF": 30, "kneeF": 60, "legB": -10, "kneeB": 50, "cloak": 36}),
            (0.6, {"z": -0.2, "lean": 30, "nod": 8, "turn": 34, "twist": 24, "armB": (18, -14, 0), "handB": -62, "armF": (-30, 26, 0), "legF": 34, "kneeF": 10, "legB": -34, "x": 0.08, "cloak": 40}),
            (1, {"z": -0.06, "lean": 8, "turn": 12, "armB": (6, 0, 0), "handB": -16}),
        ],
    },
    "bow": {
        "windup": [(0, {"turn": 14, "armB": (0, -4, 0)}), (1, {"turn": 30, "twist": -14, "lean": -4, "nod": 2, "tilt": -5, "draw": 0.24, "armF": (4, 0, 6), "legF": 16, "legB": -16, "z": -0.03, "cloak": 6})],
        "strike": [
            (0, {"arrow": 0, "turn": 30, "twist": -20, "lean": -10, "nod": -4, "draw": 0.3, "string": -0.68, "armB": (-8, 14, -14), "armF": (10, 4, 4), "legF": 16, "legB": -16, "z": -0.03, "x": -0.06, "cloak": 26}),
            (0.3, {"arrow": 0, "turn": 28, "twist": -16, "lean": -7, "nod": -2, "draw": 0.26, "string": -0.6, "armB": (-10, 22, -22), "armF": (4, 2, 0), "legF": 14, "legB": -14, "z": -0.02, "x": -0.05, "cloak": 18}),
            (0.7, {"arrow": 0, "turn": 18, "twist": -8, "draw": 0.1, "string": -0.4, "armB": (-20, 10, 0), "cloak": 10}),
            (1, {"arrow": 1, "turn": 10, "twist": -3, "armB": (0, 0, 0), "legF": 4, "legB": -4, "cloak": 5}),
        ],
        "ultimate": [
            (0, {"z": -0.18, "lean": 14, "turn": 16, "armB": (0, 10, 0)}),
            (0.35, {"z": 0.4, "lean": -18, "nod": -14, "turn": 30, "twist": -18, "draw": 0.3, "armB": (6, 0, 0), "armF": (14, 0, 6), "legF": 34, "kneeF": 70, "legB": -20, "kneeB": 40, "cloak": 44}),
            (0.6, {"arrow": 0, "z": 0.32, "lean": -10, "turn": 30, "twist": -22, "draw": 0.32, "string": -0.7, "armB": (4, 18, -20), "armF": (18, 4, 4), "legF": 26, "kneeF": 60, "legB": -24, "kneeB": 50, "cloak": 56}),
            (1, {"z": -0.08, "lean": 6, "turn": 10, "cloak": 16}),
        ],
    },
    "staff": {
        "windup": [(0, {"turn": 8}), (1, {"turn": 16, "twist": 16, "lean": -9, "nod": -6, "z": 0.03, "armF": (38, 6, 0), "elbowF": 18, "handF": 20, "armB": (24, 16, 0), "elbowB": 14, "legF": -10, "legB": 12, "x": -0.05})],
        "strike": [
            (0, {"turn": 26, "twist": -8, "lean": 8, "nod": 2, "armF": (40, 0, 0), "elbowF": 6, "handF": -14, "armB": (40, 4, 0), "elbowB": 10, "legF": 18, "legB": -14, "x": 0.03}),
            (0.25, {"turn": 30, "twist": -18, "lean": 17, "nod": 4, "z": -0.05, "armF": (34, -4, 0), "handF": -52, "armB": (56, -6, 0), "elbowB": 4, "legF": 24, "legB": -22, "x": 0.08}),
            (0.55, {"turn": 26, "twist": -14, "lean": 13, "nod": 3, "z": -0.04, "armF": (26, -2, 0), "handF": -42, "armB": (46, -4, 0), "legF": 20, "legB": -18, "x": 0.06}),
            (1, {"turn": 8, "lean": 3, "armF": (6, 0, 0), "handF": -8, "armB": (8, 0, 0), "legF": 5, "legB": -5}),
        ],
        "ultimate": [
            (0, {"z": -0.12, "lean": 14, "nod": 10, "armF": (-6, 0, 0), "armB": (-6, 0, 0)}),
            (0.35, {"z": 0.26, "lean": -12, "nod": -18, "turn": 6, "armF": (58, 24, 0), "elbowF": 10, "handF": -4, "armB": (66, 52, 0), "elbowB": 12, "legF": -14, "kneeF": 36, "legB": -20, "kneeB": 44}),
            (0.65, {"z": 0.32, "lean": -14, "nod": -20, "turn": 6, "armF": (66, 32, 0), "elbowF": 12, "handF": -6, "armB": (74, 62, 0), "elbowB": 12, "legF": -16, "kneeF": 40, "legB": -22, "kneeB": 48}),
            (1, {"z": -0.05, "lean": 5, "armF": (10, 4, 0), "armB": (12, 4, 0)}),
        ],
    },
}


def mirrored(keys, turn=0.35):
    """The same move with the other hand. That hand is on the far side of a figure in profile, so it turns away less."""
    out = []
    for at, pose in keys:
        other = {}
        for name, value in pose.items():
            if name[:-1] in ("arm", "elbow", "hand", "leg", "knee"):
                name = name[:-1] + ("B" if name[-1] == "F" else "F")
            elif name in ("twist", "side", "tilt", "look"):
                value = -value
            elif name == "turn":
                value = value * turn
            other[name] = value
        out.append((at, other))
    return out


ATTACKS["slash"] = {name: mirrored(keys) for name, keys in ATTACKS["mace"].items()}
ATTACKS["hammer"] = {
    "windup": [(0, {"turn": 4}), (1, {"turn": -6, "twist": 26, "lean": -14, "side": 5, "nod": -6, "z": 0.03, "armF": (142, 16, 0), "elbowF": 26, "handF": 24, "armB": (30, 14, 0), "legB": 18, "legF": -14, "x": -0.08, "cloak": 8})],
    "strike": [
        (0, {"turn": 4, "twist": 0, "lean": 4, "z": 0.05, "armF": (118, 4, 0), "elbowF": 8, "handF": 0, "armB": (10, 10, 0), "legB": 28, "kneeB": 24, "legF": -18, "x": 0.02, "cloak": 26}),
        (0.22, {"turn": 16, "twist": -26, "lean": 28, "nod": -14, "z": -0.18, "armF": (22, -10, 0), "handF": -72, "armB": (-34, 16, 0), "legB": 34, "kneeB": 10, "legF": -32, "x": 0.12, "cloak": 40}),
        (0.55, {"turn": 16, "twist": -24, "lean": 25, "nod": -12, "z": -0.17, "armF": (16, -8, 0), "handF": -74, "armB": (-28, 14, 0), "legB": 32, "kneeB": 10, "legF": -30, "x": 0.11, "cloak": 14}),
        (1, {"turn": 5, "twist": -4, "lean": 6, "z": -0.04, "armF": (6, 0, 0), "handF": -14, "legB": 8, "legF": -8, "cloak": 6}),
    ],
    "ultimate": mirrored(ATTACKS["mace"]["ultimate"]),
}
ATTACKS["thrust"] = {
    "windup": [(0, {"turn": 4}), (1, {"turn": 6, "twist": 30, "lean": -8, "z": -0.05, "armF": (-6, 12, 0), "elbowF": 50, "handF": -40, "armB": (30, 40, 0), "elbowB": 40, "legB": 16, "legF": -16, "x": -0.1, "cloak": 8})],
    "strike": [
        (0, {"turn": 16, "twist": -14, "lean": 12, "z": -0.05, "armF": (58, 0, 0), "elbowF": 6, "handF": -58, "armB": (-20, 40, 0), "legF": 34, "kneeF": 26, "legB": -20, "x": 0.06, "cloak": 26}),
        (0.2, {"turn": 24, "twist": -34, "lean": 22, "z": -0.16, "armF": (66, -8, 0), "handF": -70, "armB": (-40, 50, 0), "legF": 44, "kneeF": 26, "legB": -38, "x": 0.2, "cloak": 40}),
        (0.5, {"turn": 22, "twist": -30, "lean": 19, "z": -0.14, "armF": (60, -6, 0), "handF": -66, "armB": (-34, 46, 0), "legF": 40, "kneeF": 26, "legB": -34, "x": 0.17, "cloak": 18}),
        (1, {"turn": 6, "twist": -4, "lean": 4, "z": -0.03, "armF": (8, 0, 0), "handF": -10, "legF": 8, "legB": -8, "cloak": 6}),
    ],
    "ultimate": [
        (0, {"z": -0.16, "lean": 14, "turn": 4, "twist": 26, "armF": (0, 10, 0), "elbowF": 50}),
        (0.3, {"z": 0.3, "lean": 10, "turn": 60, "twist": 0, "armF": (70, 30, 0), "handF": -50, "armB": (50, 60, 0), "legF": 30, "kneeF": 60, "legB": -20, "kneeB": 50, "cloak": 46}),
        (0.6, {"z": -0.18, "lean": 26, "turn": 24, "twist": -34, "armF": (64, -8, 0), "handF": -72, "armB": (-44, 50, 0), "legF": 46, "kneeF": 26, "legB": -40, "x": 0.16, "cloak": 44}),
        (1, {"z": -0.05, "lean": 6, "turn": 6, "armF": (8, 0, 0), "handF": -12}),
    ],
}
ATTACKS["twin"] = {
    "windup": [(0, {"turn": 6}), (1, {"turn": 10, "lean": -12, "nod": -4, "z": -0.04, "armF": (104, 34, 0), "elbowF": 26, "handF": 14, "armB": (104, 34, 0), "elbowB": 26, "handB": 14, "legF": 18, "legB": -16, "x": -0.07, "cloak": 8, "tail": -20})],
    "strike": [
        (0, {"turn": 14, "twist": -24, "lean": 12, "armF": (60, -10, 0), "handF": -30, "armB": (96, 24, 0), "elbowB": 20, "legF": 28, "kneeF": 22, "legB": -18, "x": 0.04, "cloak": 26, "tail": 26}),
        (0.25, {"turn": 18, "twist": -38, "lean": 22, "z": -0.1, "armF": (14, -26, 0), "handF": -56, "armB": (70, 10, 0), "elbowB": 12, "legF": 32, "kneeF": 14, "legB": -30, "x": 0.12, "cloak": 34, "tail": 34}),
        (0.55, {"turn": 28, "twist": 34, "lean": 24, "z": -0.12, "armF": (-20, 10, 0), "handF": -20, "armB": (18, -28, 0), "handB": -56, "legF": 34, "kneeF": 14, "legB": -30, "x": 0.13, "cloak": 30, "tail": -30}),
        (1, {"turn": 8, "twist": 4, "lean": 4, "z": -0.02, "armF": (0, 4, 0), "armB": (4, 0, 0), "handB": -10, "legF": 8, "legB": -8, "cloak": 6}),
    ],
    "ultimate": [
        (0, {"z": -0.18, "lean": 14, "turn": 0, "armF": (-20, 14, 0), "armB": (-20, 14, 0)}),
        (0.3, {"z": 0.3, "turn": 100, "lean": 6, "armF": (62, 62, 0), "armB": (62, 62, 0), "legF": 20, "kneeF": 60, "legB": -14, "kneeB": 50, "cloak": 50, "tail": 40}),
        (0.55, {"z": 0.32, "turn": 250, "lean": 6, "armF": (62, 62, 0), "armB": (62, 62, 0), "legF": 20, "kneeF": 60, "legB": -14, "kneeB": 50, "cloak": 54, "tail": 40}),
        (0.75, {"z": -0.14, "turn": 380, "lean": 24, "armF": (24, -20, 0), "handF": -50, "armB": (24, -20, 0), "handB": -50, "legF": 34, "kneeF": 14, "legB": -30, "x": 0.08, "cloak": 40}),
        (1, {"z": -0.04, "turn": 366, "lean": 6, "cloak": 12}),
    ],
}
ATTACKS["claws"] = {
    "windup": [(0, {"turn": 6}), (1, {"turn": -4, "twist": 24, "lean": -14, "nod": -8, "z": 0.02, "armF": (110, 34, 0), "elbowF": 24, "armB": (44, 26, 0), "elbowB": 20, "legB": 16, "legF": -14, "x": -0.07, "cloak": 6, "jaw": 12, "wing": 28, "tail": -24})],
    "strike": [
        (0, {"turn": 8, "twist": -10, "lean": 10, "armF": (74, 6, 0), "armB": (80, 30, 0), "elbowB": 20, "legF": 20, "legB": -14, "x": 0.04, "jaw": 24, "wing": 8, "tail": 16}),
        (0.25, {"turn": 16, "twist": -30, "lean": 24, "nod": -4, "z": -0.1, "armF": (18, -22, 0), "handF": -24, "armB": (96, 28, 0), "elbowB": 20, "legF": 28, "kneeF": 14, "legB": -24, "x": 0.12, "cloak": 24, "jaw": 28, "wing": -26, "tail": 28}),
        (0.6, {"turn": 24, "twist": 28, "lean": 24, "nod": -4, "z": -0.1, "armF": (-14, 14, 0), "armB": (22, -24, 0), "handB": -24, "legF": 28, "kneeF": 14, "legB": -24, "x": 0.13, "cloak": 18, "jaw": 20, "wing": -14, "tail": -24}),
        (1, {"turn": 6, "twist": 2, "lean": 4, "z": -0.02, "armF": (0, 4, 0), "armB": (4, 0, 0), "legF": 6, "legB": -6, "jaw": 2}),
    ],
    "ultimate": [
        (0, {"z": -0.14, "lean": 18, "nod": 12, "armF": (-20, 16, 0), "armB": (-20, 16, 0), "wing": -30, "tail": -10}),
        (0.4, {"z": 0.1, "squash": 0.04, "lean": -18, "nod": -20, "turn": 8, "armF": (50, 62, 0), "elbowF": 26, "armB": (50, 62, 0), "elbowB": 26, "cloak": 18, "jaw": 34, "wing": 40, "tail": 26}),
        (0.75, {"z": 0.06, "squash": 0.04, "lean": -15, "nod": -18, "turn": 8, "armF": (56, 66, 0), "elbowF": 26, "armB": (56, 66, 0), "elbowB": 26, "cloak": 22, "jaw": 36, "wing": 24, "tail": -26}),
        (1, {"z": -0.04, "lean": 6, "armF": (6, 4, 0), "armB": (6, 4, 0), "jaw": 4}),
    ],
}
ATTACKS["smash"] = {
    "windup": [(0, {"turn": 6}), (1, {"turn": 6, "lean": -16, "nod": -8, "z": 0.05, "armF": (150, 8, 0), "armB": (150, 8, 0), "elbowF": 16, "elbowB": 16, "legF": 12, "legB": -12, "x": -0.06, "cloak": 6, "jaw": 14, "tail": -14})],
    "strike": [
        (0, {"turn": 10, "lean": 6, "z": 0.03, "armF": (116, 0, 0), "armB": (116, 0, 0), "legF": 20, "legB": -14, "x": 0.03, "cloak": 20, "jaw": 24}),
        (0.22, {"turn": 16, "lean": 28, "nod": -14, "z": -0.18, "squash": -0.05, "armF": (26, -10, 0), "armB": (26, -10, 0), "legF": 28, "kneeF": 14, "legB": -26, "x": 0.1, "cloak": 34, "jaw": 26, "tail": 18}),
        (0.55, {"turn": 16, "lean": 25, "nod": -12, "z": -0.17, "squash": -0.03, "armF": (22, -8, 0), "armB": (22, -8, 0), "legF": 26, "kneeF": 14, "legB": -24, "x": 0.09, "cloak": 14, "jaw": 14, "tail": -12}),
        (1, {"turn": 5, "lean": 6, "z": -0.04, "armF": (6, 0, 0), "armB": (6, 0, 0), "legF": 6, "legB": -6}),
    ],
    "ultimate": [
        (0, {"z": -0.18, "squash": -0.05, "lean": 18, "nod": 8, "armF": (-16, 12, 0), "armB": (-16, 12, 0)}),
        (0.38, {"z": 0.36, "squash": 0.05, "lean": -14, "nod": -14, "turn": 10, "armF": (156, 14, 0), "armB": (156, 14, 0), "legF": 24, "kneeF": 50, "legB": -8, "kneeB": 40, "cloak": 34, "jaw": 30, "wing": 34}),
        (0.62, {"z": -0.22, "squash": -0.08, "lean": 36, "nod": -6, "turn": 14, "armF": (24, 4, 0), "armB": (24, 4, 0), "legF": 28, "kneeF": 16, "legB": -26, "x": 0.06, "cloak": 38, "jaw": 30, "wing": -24}),
        (1, {"z": -0.05, "lean": 8, "armF": (6, 0, 0), "armB": (6, 0, 0)}),
    ],
}
ATTACKS["gun"] = {
    "windup": [(0, {"turn": 4}), (1, {"turn": 12, "lean": 9, "nod": 4, "z": -0.07, "armF": (4, 0, 0), "legF": 18, "legB": -20, "kneeB": 8, "x": 0.03})],
    "strike": [
        (0, {"turn": 8, "lean": -12, "nod": -10, "z": -0.02, "armF": (16, 0, 0), "legF": 20, "legB": -24, "x": -0.09}),
        (0.25, {"turn": 4, "lean": -17, "nod": -13, "z": -0.05, "armF": (22, 0, 0), "legF": 16, "legB": -28, "kneeB": 14, "x": -0.13}),
        (0.6, {"turn": 6, "lean": -8, "nod": -5, "z": -0.04, "armF": (10, 0, 0), "legF": 14, "legB": -20, "x": -0.07}),
        (1, {"turn": 3, "lean": 1, "legF": 5, "legB": -5}),
    ],
    "ultimate": [
        (0, {"z": -0.12, "lean": 14, "turn": 10, "nod": 6}),
        (0.3, {"z": -0.08, "lean": -12, "turn": -10, "nod": -10, "armF": (30, 0, 0), "legF": 22, "legB": -26, "x": -0.06}),
        (0.55, {"z": -0.12, "lean": -8, "turn": 12, "nod": -8, "armF": (18, 0, 0), "legF": 22, "legB": -28, "x": -0.1}),
        (0.8, {"z": -0.08, "lean": -16, "turn": 26, "nod": -12, "armF": (26, 0, 0), "legF": 20, "legB": -28, "x": -0.12}),
        (1, {"z": -0.03, "lean": 3, "turn": 4}),
    ],
}
ATTACKS["shield"] = {
    "windup": [(0, {"turn": 4}), (1, {"turn": 0, "twist": 26, "lean": -8, "z": -0.08, "armF": (-14, 0, 0), "elbowF": 8, "armB": (34, 18, 0), "legB": 18, "legF": -16, "kneeF": 10, "x": -0.09, "cloak": 6})],
    "strike": [
        (0, {"turn": 16, "twist": -10, "lean": 16, "z": -0.06, "armF": (16, 0, 0), "armB": (-20, 14, 0), "legF": 32, "kneeF": 26, "legB": -20, "x": 0.06, "cloak": 24}),
        (0.22, {"turn": 26, "twist": -26, "lean": 26, "nod": -6, "z": -0.13, "armF": (26, -6, 0), "armB": (-40, 22, 0), "legF": 36, "kneeF": 16, "legB": -34, "x": 0.17, "cloak": 34}),
        (0.55, {"turn": 24, "twist": -22, "lean": 22, "nod": -4, "z": -0.11, "armF": (20, -4, 0), "armB": (-30, 18, 0), "legF": 32, "kneeF": 14, "legB": -30, "x": 0.14, "cloak": 14}),
        (1, {"turn": 6, "twist": -4, "lean": 5, "z": -0.02, "legF": 8, "legB": -8, "cloak": 6}),
    ],
    "ultimate": [
        (0, {"z": -0.18, "lean": 16, "nod": 8, "armF": (-10, 0, 0), "armB": (-16, 10, 0)}),
        (0.35, {"z": 0.32, "lean": -12, "nod": -14, "turn": 14, "armF": (62, 18, 0), "armB": (110, 24, 0), "legF": 28, "kneeF": 56, "legB": -10, "kneeB": 46, "cloak": 34}),
        (0.62, {"z": -0.2, "lean": 20, "nod": -4, "turn": 18, "armF": (6, 4, 0), "armB": (-24, 30, 0), "legF": 32, "kneeF": 18, "legB": -30, "x": 0.06, "cloak": 34}),
        (1, {"z": -0.05, "lean": 6, "turn": 6}),
    ],
}
ATTACKS["strum"] = {
    "windup": [(0, {"turn": 2}), (1, {"turn": -6, "lean": -8, "side": -6, "tilt": 8, "nod": -4, "z": 0.02, "armB": (34, 12, 0), "elbowB": 20, "legB": 8, "legF": -8, "cloak": 6})],
    "strike": [
        (0, {"turn": 10, "lean": 5, "side": 4, "tilt": -6, "armB": (-4, -4, 0), "armF": (5, 0, 0), "legF": 14, "legB": -10, "cloak": 18}),
        (0.3, {"turn": 16, "lean": 13, "side": 7, "tilt": -10, "nod": 6, "z": -0.07, "armB": (-18, 4, 0), "armF": (9, 0, 0), "legF": 20, "legB": -18, "x": 0.05, "cloak": 26}),
        (0.65, {"turn": 10, "lean": 6, "side": -4, "tilt": 8, "armB": (16, 4, 0), "armF": (5, 0, 0), "legF": 10, "legB": -10, "x": 0.03, "cloak": 14}),
        (1, {"turn": 3, "lean": 1, "cloak": 5}),
    ],
    "ultimate": [
        (0, {"z": -0.14, "lean": 14, "nod": 10}),
        (0.35, {"z": 0.32, "lean": -14, "nod": -18, "tilt": 8, "turn": 10, "armF": (22, 0, 0), "armB": (60, 20, 0), "elbowB": 20, "legF": 26, "kneeF": 60, "legB": -16, "kneeB": 50, "cloak": 40}),
        (0.65, {"z": 0.1, "lean": -10, "nod": -14, "tilt": -8, "turn": 14, "armF": (18, 0, 0), "armB": (-10, 8, 0), "legF": 16, "kneeF": 30, "legB": -12, "kneeB": 24, "cloak": 40}),
        (1, {"z": -0.05, "lean": 5, "turn": 4, "cloak": 12}),
    ],
}
# A chest: `nod` is its lid.
ATTACKS["bite"] = {
    "windup": [(0, {}), (1, {"squash": -0.08, "lean": -6, "nod": -26, "z": -0.04, "x": -0.1, "legF": -12, "legB": 12})],
    "strike": [
        (0, {"squash": 0.08, "lean": 6, "nod": -44, "jaw": -30, "z": 0.16, "x": 0.06, "turn": 14, "legF": 20, "legB": 10, "kneeB": 20}),
        (0.25, {"squash": -0.06, "lean": 16, "nod": 16, "jaw": 6, "z": 0.02, "x": 0.18, "turn": 22, "legF": 20, "legB": -20}),
        (0.55, {"squash": 0.02, "lean": 10, "nod": -10, "x": 0.14, "turn": 18, "legF": 14, "legB": -14}),
        (1, {"nod": 2, "turn": 4}),
    ],
    "ultimate": [
        (0, {"squash": -0.12, "nod": 14}),
        (0.4, {"squash": 0.12, "nod": -50, "lean": -12, "jaw": -46, "z": 0.24, "legF": 16, "kneeF": 40, "legB": 16, "kneeB": 40}),
        (0.75, {"squash": 0.06, "nod": -44, "lean": -8, "jaw": 20, "z": 0.05, "turn": 10}),
        (1, {"squash": -0.05, "nod": -4, "lean": 4}),
    ],
}

LENGTHS = {"windup": 3, "strike": 6, "ultimate": 7, "hurt": 2, "fall": 5, "cheer": 5}


def strip(attack, carry=(), stride=34, flies=False, lie=0.0):
    """Every clip of one character: name -> list of poses. `lie` lifts broad ones so that they lie on the ground, not in it."""
    moves = ATTACKS[attack]
    clips = {"idle": hover(), "walk": glide()} if flies else {"idle": idle(), "walk": walk(carry=carry, stride=stride)}
    clips |= {name: film(moves[name], LENGTHS[name]) for name in ("windup", "strike", "ultimate")}
    clips |= {"hurt": film(HURT, 2), "fall": film([(at, {**pose, "lift": pose.get("lift", 0) + lie * at}) for at, pose in FALL], 5), "cheer": film(CHEER, 5)}
    return clips
