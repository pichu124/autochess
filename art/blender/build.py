"""Renders the models into the game's art folder.

    python3 -m venv .venv && .venv/bin/pip install -r art/blender/requirements.txt
    .venv/bin/python art/blender/build.py                 # everything
    .venv/bin/python art/blender/build.py commander       # just one
    .venv/bin/python art/blender/build.py --film KEY      # its moving pictures
    .venv/bin/python art/blender/build.py --preview DIR   # assembled pictures only, to look at
"""

import argparse
import json
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from PIL import Image  # noqa: E402

from kit import BOX, UNITS, Stage, project  # noqa: E402  (loads bpy, which the models need first)
import catalog  # noqa: E402
import motion  # noqa: E402

OUT = HERE.parents[1] / "src" / "game" / "art" / "baked"
CELL = 256
COLUMNS = 4
PORTRAIT = 160
QUALITY = 90
FILMS = OUT / "films"
FILM_BOX = 200  # wider than the standing box: weapons swing out of it
FILM_CELL = 264


def save(image, name):
    image.save(OUT / f"{name}.webp", "WEBP", quality=QUALITY, alpha_quality=95, method=6)


def build_character(key, preview):
    spec = catalog.CHARACTERS[key]
    layers = []
    for star in spec.get("stars", (1,)):
        stage = Stage(yaw=spec.get("yaw", 27))
        spec["model"](stage, star)
        stage.turn(spec.get("scale", 1))
        stage.light()
        stage.camera()
        order = spec["order"]
        assert set(order) == set(stage.parts), (key, set(order) ^ set(stage.parts))
        with tempfile.TemporaryDirectory() as tmp:
            frames = []
            for i, part in enumerate(order):
                path = Path(tmp) / f"{i}.png"
                stage.render(path, CELL, part)
                frames.append(Image.open(path).convert("RGBA").copy())
        whole = Image.new("RGBA", (CELL, CELL))
        for frame in frames:
            whole.alpha_composite(frame)
            box = frame.getchannel("A").getbbox()
            if box and (box[0] == 0 or box[1] == 0 or box[2] == CELL or box[3] == CELL):
                print(f"  {key} {star}: a part touches the edge of its cell {box}")
        if preview:
            whole.save(Path(preview) / f"{key}_{star}.png")
            continue
        rows = 2 ** math.ceil(math.log2(math.ceil(len(frames) / COLUMNS)))
        sheet = Image.new("RGBA", (COLUMNS * CELL, rows * CELL))
        for i, frame in enumerate(frames):
            sheet.paste(frame, ((i % COLUMNS) * CELL, (i // COLUMNS) * CELL))
        save(sheet, f"{key}_{star}")
        save(whole.resize((PORTRAIT, PORTRAIT), Image.LANCZOS), f"{key}_{star}_portrait")
        layers = []
        for part in order:
            x, y = project(stage.parts[part]["pivot"])
            layers.append({"bone": part.split(".")[0], "pivotX": round(x, 1), "pivotY": round(y, 1)})
        print(f"{key} {star}")
    return {"viewBox": BOX, "cell": CELL, "stars": list(spec.get("stars", (1,))), "layers": layers}


def pack(frames, width):
    """Lays trimmed frames out in rows. Returns the sheet and where each frame went: x, y, w, h and its place in the full cell."""
    boxes = [frame.getchannel("A").getbbox() or (0, 0, 1, 1) for frame in frames]
    order = sorted(range(len(frames)), key=lambda i: boxes[i][1] - boxes[i][3])
    spots, x, y, row = [None] * len(frames), 0, 0, 0
    for i in order:
        left, top, right, bottom = boxes[i]
        w, h = right - left, bottom - top
        if x + w > width:
            x, y, row = 0, y + row + 2, 0
        spots[i] = [x, y, w, h, left, top]
        x, row = x + w + 2, max(row, h)
    sheet = Image.new("RGBA", (width, y + row))
    for frame, box, spot in zip(frames, boxes, spots):
        sheet.paste(frame.crop(box), tuple(spot[:2]))
    return sheet, spots


def build_film(key, preview, only=None):
    """Every pose of every clip, rendered from the bent model."""
    spec = catalog.CHARACTERS[key]
    film = spec["film"]
    clips = motion.strip(film["attack"], film.get("carry", ()), film.get("stride", 34), film.get("flies", False), film.get("lie", 0))
    if only:
        clips = {name: poses for name, poses in clips.items() if name in only}
    looks, cell = {}, film.get("cell", FILM_CELL)
    for star in spec.get("stars", (1,))[: 1 if preview else None]:
        stage = Stage(yaw=0, samples=6 if preview else 16)
        spec["model"](stage, star)
        puppet = motion.Puppet(stage, spec.get("scale", 1), film["hands"], upright=film.get("upright", ()), nock=film.get("nock"), follow=film.get("follow"))
        stage.light()
        stage.camera(width=FILM_BOX / UNITS)
        frames = []
        with tempfile.TemporaryDirectory() as tmp:
            for pose in [pose for poses in clips.values() for pose in poses]:
                puppet.pose(spec.get("yaw", 27), pose)
                path = Path(tmp) / "frame.png"
                stage.render(path, cell)
                frame = Image.open(path).convert("RGBA").copy()
                box = frame.getchannel("A").getbbox()
                if box and (box[0] == 0 or box[1] == 0 or box[2] == cell or box[3] == cell):
                    print(f"  {key} {star}: picture {len(frames)} touches the edge {box}")
                frames.append(frame)
        if preview:
            table = Image.new("RGBA", (cell * 9, cell * len(clips)), "#4a7a50")
            i = 0
            for row, poses in enumerate(clips.values()):
                for column in range(len(poses)):
                    table.alpha_composite(frames[i], (column * cell, row * cell))
                    i += 1
            table.save(Path(preview) / f"{key}_film.png")
            return
        sheet, looks[star] = pack(frames, 1024 if cell == FILM_CELL else 1536)
        sheet.save(FILMS / f"{key}_{star}.webp", "WEBP", quality=78, alpha_quality=85, method=6)
        print(f"{key} {star} film {sheet.size}")
    starts, start = {}, 0
    for name, poses in clips.items():
        starts[name] = [start, len(poses)]
        start += len(poses)
    (FILMS / f"{key}.json").write_text(json.dumps({"box": FILM_BOX, "cell": cell, "clips": starts, "frames": looks}) + "\n")


def main():
    args = argparse.ArgumentParser()
    args.add_argument("keys", nargs="*")
    args.add_argument("--preview")
    args.add_argument("--film", action="store_true", help="the moving pictures instead of the parts")
    args.add_argument("--clips", nargs="*", help="with --film --preview: just these clips")
    args = args.parse_args()
    keys = args.keys or [*catalog.CHARACTERS, *catalog.PICTURES]
    FILMS.mkdir(parents=True, exist_ok=True)
    if args.film:
        for key in args.keys or [key for key, spec in catalog.CHARACTERS.items() if "film" in spec]:
            build_film(key, args.preview, args.clips)
        return
    for key in keys:
        if key in catalog.PICTURES:
            catalog.PICTURES[key](key, (lambda image, name: image.save(Path(args.preview) / f"{name}.png")) if args.preview else save)
            print(key)
            continue
        rig = build_character(key, args.preview)
        if not args.preview:
            # One file each, so several builds can run side by side.
            (OUT / f"{key}.json").write_text(json.dumps(rig) + "\n")


main()
