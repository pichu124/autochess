"""Small modelling kit on top of Blender's Python module.

Models stand on z=0 and face -y; `Stage.yaw` then turns them towards the right of the picture.
Everything built inside `stage.part("head", pivot)` becomes one separately moving part.
"""

import math
from contextlib import contextmanager

import bpy  # first: it makes the next two importable
import addon_utils
from mathutils import Matrix, Vector, noise

# Drawing units match the game's SVG art: a 128x128 box with the feet at 92% of its height.
BOX = 128
PADDING = 6
UNITS = 41.5  # drawing units per metre
FEET = BOX * 0.92
PITCH = math.radians(20)
OUTLINE = 0.062
INK = "#0b1220"


def linear(hex_color):
    channels = [int(hex_color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1]


def project(point):
    """Where a point of the turned model lands in the drawing."""
    x, y, z = point
    return BOX / 2 + UNITS * x, FEET - UNITS * (z * math.cos(PITCH) + y * math.sin(PITCH))


class Stage:
    def __init__(self, yaw=27, samples=32):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        addon_utils.enable("cycles")
        self.scene = bpy.context.scene
        self.yaw = Matrix.Rotation(math.radians(yaw), 4, "Z")
        self.parts = {}
        self.current = None
        self._materials = {}
        render = self.scene.render
        render.engine = "CYCLES"
        self.scene.cycles.device = "CPU"
        self.scene.cycles.samples = samples
        self.scene.cycles.use_denoising = True
        self.scene.cycles.max_bounces = 4
        render.film_transparent = True
        render.image_settings.file_format = "PNG"
        render.image_settings.color_mode = "RGBA"
        self.scene.view_settings.view_transform = "Standard"
        self.ink = self._ink()

    # ---- parts -------------------------------------------------------------
    @contextmanager
    def part(self, name, pivot=(0, 0, 0)):
        """`name` is a bone, or "bone.2" for a second layer of the same bone."""
        self.parts.setdefault(name, {"pivot": Vector(pivot), "objects": []})
        before, self.current = self.current, name
        yield
        self.current = before

    # ---- materials ---------------------------------------------------------
    def mat(self, color, rough=0.55, metal=0.0, glow=0.0):
        key = (color, rough, metal, glow)
        if key not in self._materials:
            material = bpy.data.materials.new(color)
            material.use_nodes = True
            shader = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            shader.inputs["Base Color"].default_value = linear(color)
            shader.inputs["Roughness"].default_value = rough
            shader.inputs["Metallic"].default_value = metal
            shader.inputs["Emission Color"].default_value = linear(color)
            shader.inputs["Emission Strength"].default_value = glow
            self._materials[key] = material
        return self._materials[key]

    def _ink(self):
        """Dark shell seen only from inside, only by the camera: a drawn outline that blocks no light."""
        material = bpy.data.materials.new("ink")
        material.use_nodes = True
        tree = material.node_tree
        tree.nodes.clear()
        new, link = tree.nodes.new, tree.links.new
        output, mix = new("ShaderNodeOutputMaterial"), new("ShaderNodeMixShader")
        color, clear = new("ShaderNodeEmission"), new("ShaderNodeBsdfTransparent")
        side, path = new("ShaderNodeNewGeometry"), new("ShaderNodeLightPath")
        other, either = new("ShaderNodeMath"), new("ShaderNodeMath")
        color.inputs[0].default_value = linear(INK)
        other.operation, either.operation = "SUBTRACT", "MAXIMUM"
        other.inputs[0].default_value = 1
        link(path.outputs["Is Camera Ray"], other.inputs[1])
        link(other.outputs[0], either.inputs[0])
        link(side.outputs["Backfacing"], either.inputs[1])
        link(either.outputs[0], mix.inputs[0])
        link(color.outputs[0], mix.inputs[1])
        link(clear.outputs[0], mix.inputs[2])
        link(mix.outputs[0], output.inputs[0])
        return material

    # ---- shapes ------------------------------------------------------------
    def add(self, verts, faces, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, line=OUTLINE, smooth=True, thick=0.0):
        mesh = bpy.data.meshes.new("m")
        mesh.from_pydata([tuple(v) for v in verts], [], faces)
        mesh.validate()
        ob = bpy.data.objects.new("o", mesh)
        self.scene.collection.objects.link(ob)
        mesh.materials.append(mat)
        mesh.materials.append(self.ink)
        turn = rot if isinstance(rot, Matrix) else Matrix.LocRotScale(None, _euler(rot), None)
        ob.matrix_world = Matrix.Translation(loc) @ turn.to_4x4()
        if thick:
            solid = ob.modifiers.new("thick", "SOLIDIFY")
            solid.thickness, solid.offset = thick, 0
        if bevel:
            edge = ob.modifiers.new("bevel", "BEVEL")
            edge.width, edge.segments, edge.limit_method = bevel, 3, "ANGLE"
            edge.harden_normals = True
        mesh.shade_smooth() if smooth else mesh.shade_flat()
        if line:
            shell = ob.modifiers.new("line", "SOLIDIFY")
            shell.thickness, shell.offset, shell.use_rim = line, 1, False
            shell.use_flip_normals, shell.material_offset = True, 1
        self.parts[self.current]["objects"].append(ob)
        return ob

    def ball(self, loc, size, mat, rot=(0, 0, 0), shape=None, **kw):
        size = (size,) * 3 if not hasattr(size, "__len__") else size
        rings, seg = 16, 32
        verts, faces = [(0, 0, -1)], []
        for i in range(1, rings):
            a = math.pi * i / rings
            verts += [(math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), -math.cos(a)) for b in _circle(seg)]
        verts.append((0, 0, 1))
        for j in range(seg):
            k = (j + 1) % seg
            faces.append((0, 1 + k, 1 + j))
            for i in range(rings - 2):
                a, b = 1 + i * seg, 1 + (i + 1) * seg
                faces.append((a + j, a + k, b + k, b + j))
            top = 1 + (rings - 2) * seg
            faces.append((top + j, top + k, len(verts) - 1))
        verts = [Vector(v) for v in verts]
        if shape:
            verts = [Vector(shape(v)) for v in verts]
        return self.add([(v.x * size[0], v.y * size[1], v.z * size[2]) for v in verts], faces, mat, loc, rot, **kw)

    def box(self, loc, size, mat, rot=(0, 0, 0), bevel=0.07, taper=1.0, **kw):
        x, y, z = (s / 2 for s in size)
        t = taper
        verts = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z)]
        verts += [(-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        return self.add(verts, faces, mat, loc, rot, bevel=bevel, **kw)

    def lathe(self, profile, mat, loc=(0, 0, 0), rot=(0, 0, 0), seg=32, squash=1.0, wave=None, **kw):
        """Turns (radius, height) pairs, bottom to top, around z. `wave(angle, i)` shifts (radius factor, height)."""
        verts, faces = [], []
        for i, (r, z) in enumerate(profile):
            for a in _circle(seg):
                f, dz = wave(a, i) if wave else (1, 0)
                verts.append((r * f * math.cos(a), r * f * math.sin(a) * squash, z + dz))
        for i in range(len(profile) - 1):
            for j in range(seg):
                k = (j + 1) % seg
                faces.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
        faces.append(tuple(range(seg - 1, -1, -1)))
        last = (len(profile) - 1) * seg
        faces.append(tuple(range(last, last + seg)))
        return self.add(verts, faces, mat, loc, rot, **kw)

    def limb(self, a, b, ra, rb, mat, **kw):
        """A capsule from a to b."""
        a, b = Vector(a), Vector(b)
        length = (b - a).length
        steps = [math.pi / 2 * i / 6 for i in range(1, 7)]
        profile = [(ra * math.sin(s), -ra * math.cos(s)) for s in steps]
        profile += [(rb * math.cos(s), length + rb * math.sin(s)) for s in [0, *steps[:-1]]]
        return self.lathe(profile, mat, a, aim(b - a), seg=24, **kw)

    def tube(self, points, radii, mat, seg=14, steps=6, **kw):
        """A bent, tapering branch, tail or lock of hair through the points."""
        points = [Vector(p) for p in points]
        path, sizes = [], []
        for i in range(len(points) - 1):
            p0, p1 = points[max(i - 1, 0)], points[i]
            p2, p3 = points[i + 1], points[min(i + 2, len(points) - 1)]
            for s in range(steps):
                t = s / steps
                path.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t**3))
                sizes.append(radii[i] + (radii[i + 1] - radii[i]) * t)
        path.append(points[-1])
        sizes.append(radii[-1])
        verts, faces, normal = [], [], None
        for i, p in enumerate(path):
            along = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            normal = along.orthogonal().normalized() if normal is None else (normal - along * normal.dot(along)).normalized()
            side = along.cross(normal)
            verts += [p + sizes[i] * (normal * math.cos(a) + side * math.sin(a)) for a in _circle(seg)]
        for i in range(len(path) - 1):
            for j in range(seg):
                k = (j + 1) % seg
                faces.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
        faces.append(tuple(range(seg - 1, -1, -1)))
        last = (len(path) - 1) * seg
        faces.append(tuple(range(last, last + seg)))
        return self.add(verts, faces, mat, **kw)

    def plate(self, outline, thick, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.03, dome=0.0, **kw):
        """A flat shape given as (x, z) points counter-clockwise seen from the front, facing -y."""
        n = len(outline)
        cx, cz = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
        h = thick / 2
        verts = [(x, -h, z) for x, z in outline] + [(x, h, z) for x, z in outline]
        verts += [(cx, -h - dome, cz), (cx, h, cz)]
        faces = []
        for i in range(n):
            j = (i + 1) % n
            faces += [(i, j, 2 * n), (n + j, n + i, 2 * n + 1), (j, i, n + i, n + j)]
        return self.add(verts, faces, mat, loc, rot, bevel=bevel, smooth=False, **kw)

    def cloth(self, surface, mat, nu=14, nv=10, thick=0.05, **kw):
        """`surface(u, v)` for u, v in 0..1."""
        verts = [surface(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
        w = nu + 1
        faces = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
        return self.add(verts, faces, mat, thick=thick, **kw)

    def rock(self, loc, size, mat, seed=0, rough=0.3, detail=2, rot=(0, 0, 0), bevel=0.03, **kw):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
        source = bpy.context.object
        verts = [v.co.copy() for v in source.data.vertices]
        faces = [tuple(p.vertices) for p in source.data.polygons]
        bpy.data.objects.remove(source)
        verts = [v * (1 + rough * noise.noise(v * 1.2 + Vector((seed * 7.3, seed, 0)))) for v in verts]
        size = (size,) * 3 if not hasattr(size, "__len__") else size
        verts = [(v.x * size[0], v.y * size[1], v.z * size[2]) for v in verts]
        return self.add(verts, faces, mat, loc, rot, bevel=bevel, smooth=False, **kw)

    def leaf(self, loc, length, width, mat, rot=(0, 0, 0), **kw):
        """Grows up along z from loc, slightly cupped towards -y."""

        def surface(u, v):
            half = width * math.sin(math.pi * min(1, v * 0.93 + 0.07)) ** 0.8
            x = (u * 2 - 1) * half
            return x, -abs(x) * 0.5 + 0.25 * length * v * v, v * length

        ob = self.cloth(surface, mat, nu=4, nv=7, thick=0.035, line=kw.pop("line", 0.045), **kw)
        turn = rot if isinstance(rot, Matrix) else Matrix.LocRotScale(None, _euler(rot), None)
        ob.matrix_world = Matrix.Translation(loc) @ turn.to_4x4()
        return ob

    def on(self, center, radii, az, el, size, mat, out=0.0, roll=0.0, **kw):
        """A flattened button on an egg: az degrees towards +x from the front, el degrees up. size = (w, h, depth)."""
        a, e = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        at = Vector([center[i] + d[i] * radii[i] for i in range(3)])
        normal = Vector([d[i] / radii[i] for i in range(3)]).normalized()
        turn = facing(normal) @ Matrix.Rotation(math.radians(roll), 4, "Y")
        return self.ball(at + normal * out, (size[0], size[2], size[1]), mat, turn, **kw)

    # ---- picture -----------------------------------------------------------
    def light(self, key=3.9, rim=2.8, sky=0.74):
        def sun(rot, energy, color, angle):
            data = bpy.data.lights.new("sun", "SUN")
            data.energy, data.color, data.angle = energy, linear(color)[:3], angle
            ob = bpy.data.objects.new("sun", data)
            ob.rotation_euler = [math.radians(r) for r in rot]
            self.scene.collection.objects.link(ob)

        sun((46, 0, -38), key, "#fff0d2", 0.3)
        sun((-58, 0, -35), rim, "#8fd0ff", 0.3)
        world = bpy.data.worlds.new("sky")
        self.scene.world = world
        world.use_nodes = True
        sky_node = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
        sky_node.inputs[0].default_value = linear("#b4c4e4")
        sky_node.inputs[1].default_value = sky

    def camera(self, width=(BOX + PADDING * 2) / UNITS, middle=FEET - BOX / 2, pitch=PITCH):
        """Frames the padded drawing box."""
        data = bpy.data.cameras.new("camera")
        data.type, data.ortho_scale = "ORTHO", width
        ob = bpy.data.objects.new("camera", data)
        up = Vector((0, math.sin(pitch), math.cos(pitch)))
        ob.location = up * (middle / UNITS) + Vector((0, -math.cos(pitch), math.sin(pitch))) * 20
        ob.rotation_euler = (math.pi / 2 - pitch, 0, 0)
        self.scene.collection.objects.link(ob)
        self.scene.camera = ob

    def turn(self, scale=1.0):
        place = self.yaw @ Matrix.Scale(scale, 4)
        for part in self.parts.values():
            part["pivot"] = place @ part["pivot"]
            for ob in part["objects"]:
                ob.matrix_world = place @ ob.matrix_world

    def render(self, path, size, only=None):
        """Draws one part, or everything when `only` is None."""
        for name, part in self.parts.items():
            for ob in part["objects"]:
                ob.hide_render = only is not None and name != only
        render = self.scene.render
        render.resolution_x, render.resolution_y = size if hasattr(size, "__len__") else (size, size)
        render.filepath = str(path)
        bpy.ops.render.render(write_still=True)


def _euler(degrees):
    from mathutils import Euler

    return Euler([math.radians(d) for d in degrees])


def _circle(n):
    return [2 * math.pi * i / n for i in range(n)]


def aim(direction):
    """Turns z towards the direction."""
    return Vector(direction).to_track_quat("Z", "Y").to_matrix().to_4x4()


def facing(normal):
    """Turns -y towards the normal, keeping z up."""
    y = -Vector(normal).normalized()
    x = y.cross(Vector((0, 0, 1)))
    x = x.normalized() if x.length > 1e-4 else Vector((1, 0, 0))
    z = x.cross(y)
    return Matrix((x, y, z)).transposed().to_4x4()
