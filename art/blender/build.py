"""Renders the models into the game's art folder.

    python3 -m venv .venv && .venv/bin/pip install -r art/blender/requirements.txt
    .venv/bin/python art/blender/build.py                 # everything
    .venv/bin/python art/blender/build.py commander       # just one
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

from kit import BOX, Stage, project  # noqa: E402  (loads bpy, which the models need first)
import catalog  # noqa: E402

OUT = HERE.parents[1] / "src" / "game" / "art" / "baked"
CELL = 256
COLUMNS = 4
PORTRAIT = 160
QUALITY = 90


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


def main():
    args = argparse.ArgumentParser()
    args.add_argument("keys", nargs="*")
    args.add_argument("--preview")
    args = args.parse_args()
    keys = args.keys or [*catalog.CHARACTERS, *catalog.PICTURES]
    OUT.mkdir(parents=True, exist_ok=True)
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
