"""Cuts painted characters into the moving parts of the old ones, so the joints in the game's JSON files still fit.

    $PAINT_DIR/env/bin/python art/paint/cut.py --look sheet.png unit_frost_fox_1 enemy_stone_golem_1
    $PAINT_DIR/env/bin/python art/paint/cut.py --into src/game/art/baked            # everything that is painted

--look saves a picture to judge the cuts by: one colour per part, and next to it the parts put together again.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from common import BACKDROP, HERE, MODEL, PAINTED, POSES, SCENERY, SCENES, SIZE, WORK, is_ground, old_picture, parts, split, standing
from PIL import Image
from scipy import ndimage as ndi
from skimage.segmentation import random_walker

PORTRAIT = 224
# White things on the pale backdrop get holes: whatever their border goes round belongs to them.
# The number is the widest gap in that border, in pixels.
WITHOUT_HOLES = {
    'prop_forest_mushroom': 5, 'prop_sky_puff': 31,
    'item_spring_towel': 1, 'relic_echo_shell': 1, 'skill_blood_pact': 1, 'skill_dark_curse': 1, 'skill_soul_drain': 1,
}
GROUND_DAYLIGHT = 0.3  # 0: as dark as the old ground, 1: as bright as painted
GROUND_CONTRAST = 0.8
# Parts drawn round by hand where the old pose is too far off: bone -> corners in the painted picture. Later ones lie on top.
# What lies in 'nothing' goes away: a shadow on the floor, a speck. What lies in 'solid' stays.
OUTLINES = json.loads((HERE / 'outlines.json').read_text())
HUES = np.array([[230, 60, 60], [60, 200, 60], [70, 110, 250], [240, 200, 40], [200, 70, 220], [40, 210, 220], [250, 140, 30], [150, 150, 150], [120, 60, 20]])


def closest(where):
    """For every pixel, the nearest one where the mask holds."""
    return tuple(ndi.distance_transform_edt(~where, return_distances=False, return_indices=True))


def lift(rgb, finder):
    """The colours without any backdrop in them, and how solid each pixel is."""
    x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_CUBIC) / 255.0
    x = ((x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]).transpose(2, 0, 1)[None].astype(np.float32)
    mask = finder.run(None, {finder.get_inputs()[0].name: x})[-1][0, 0]
    if mask.min() < 0 or mask.max() > 1.01:
        mask = 1 / (1 + np.exp(-mask))
    alpha = np.clip(cv2.resize(mask, (SIZE, SIZE)) * 1.2 - 0.1, 0, 1).astype(np.float32)
    solid = alpha > 0.97
    return np.where(solid[..., None], rgb, rgb[closest(solid)]).astype(np.float32), alpha


def lifted(name, rgb, finder):
    """Finding the figure is the slow half: keep it for the next cut of the same picture."""
    kept, source = WORK / 'lifted' / f'{name}.npz', PAINTED / f'{name}.png'
    if kept.exists() and kept.stat().st_mtime > source.stat().st_mtime:
        found = np.load(kept)
        return found['colour'], found['alpha']
    colour, alpha = lift(rgb, finder)
    kept.parent.mkdir(exist_ok=True)
    np.savez(kept, colour=colour, alpha=alpha)
    return colour, alpha


def sweep(labels, body):
    """Crumbs join their neighbours."""
    labels = labels.copy()
    for i in np.unique(labels[labels >= 0]):
        bits, count = ndi.label(labels == i)
        if count > 1:
            sizes = ndi.sum(bits > 0, bits, range(1, count + 1))
            for j, area in enumerate(sizes, 1):
                if area < max(120, sizes.max() * 0.06):
                    labels[bits == j] = -1
    return np.where(body, labels[closest(labels >= 0)], -1)


def assign(rgb, body, covers):
    """Which part every pixel of the new picture belongs to; -1 outside."""
    old = np.full(body.shape, -1)
    for i, cover in enumerate(covers):
        old[cover > 0.5] = i
    near = old[closest(old >= 0)]
    # Pixels deep inside an old part are certain; between them the border follows the lines of the new picture.
    half = SIZE // 2
    small = cv2.resize(cv2.bilateralFilter(rgb, 7, 35, 7), (half, half), interpolation=cv2.INTER_AREA)
    tones = cv2.cvtColor(small, cv2.COLOR_RGB2LAB).astype(np.float32) / 255.0
    near2, old2, body2 = near[::2, ::2], old[::2, ::2], body[::2, ::2]
    seeds = np.zeros((half, half), int)
    for i in range(len(covers)):
        depth = ndi.distance_transform_edt(np.pad(old2 == i, 1))[1:-1, 1:-1]
        if depth.any():
            seeds[(depth > min(7, 0.45 * depth.max())) & body2] = i + 1
    seeds[~body2] = -1
    islands, count = ndi.label(body2)
    for j in range(1, count + 1):
        island = islands == j
        if not (seeds[island] > 0).any():
            seeds[island] = near2[island] + 1
    sure = np.unique(seeds[seeds > 0])
    spread = random_walker(tones, seeds, beta=900, mode='cg_j', channel_axis=-1, tol=1e-3) if len(sure) > 1 else np.where(body2, sure[0], 0)
    mine = cv2.resize(np.maximum(spread, 0).astype(np.uint8), (SIZE, SIZE), interpolation=cv2.INTER_NEAREST).astype(int) - 1
    return sweep(np.where(body, mine, -1), body)


def cut(name, finder):
    key, star = split(name)
    rig, sheet_size, pieces = parts(key, star)
    _, (scale, dx, dy) = standing(key, star)
    cell, across = rig['cell'], sheet_size[0] // rig['cell']
    rgb = np.array(Image.open(PAINTED / f'{name}.png').convert('RGB'))
    colour, alpha = lifted(name, rgb, finder)
    shapes = dict(OUTLINES.get(name, {}))
    if 'nothing' in shapes:
        gone = cv2.fillPoly(np.zeros((SIZE, SIZE), np.uint8), [np.array(shapes.pop('nothing'))], 1) > 0
        alpha = np.where(gone, 0, alpha)
    back = (1 / scale, 0, -dx / scale, 0, 1 / scale, -dy / scale)
    covers = [np.array(p.getchannel('A').transform((SIZE, SIZE), Image.AFFINE, back, Image.BILINEAR)) / 255.0 for p in pieces]
    labels = assign(rgb, alpha > 0.35, covers)
    if shapes:
        bones = [layer['bone'] for layer in rig['layers']]
        known = np.where(np.isin(labels, [i for i, bone in enumerate(bones) if bone in shapes]), -1, labels)
        for bone, corners in shapes.items():
            inside = cv2.fillPoly(np.zeros((SIZE, SIZE), np.uint8), [np.array(corners)], 1) > 0
            known[inside & (labels >= 0)] = max(i for i, other in enumerate(bones) if other == bone)
        labels = sweep(np.where(labels >= 0, known[closest(known >= 0)], -1), alpha > 0.35)
    every = labels[closest(labels >= 0)]

    sheet, together = Image.new('RGBA', sheet_size), Image.new('RGBA', (cell, cell))
    for i, cover in enumerate(covers):
        seen = (every == i) & (alpha > 0.02)
        if seen.sum() < 30:
            continue
        # What others hide comes to light when they move: carry the colours on a little way under them.
        # That is where the old part went on, and wherever the border of the new one has a bite taken out of it.
        disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (91, 91))
        room = np.pad(seen.astype(np.uint8), 60)
        bitten = cv2.morphologyEx(room, cv2.MORPH_CLOSE, disc)[60:-60, 60:-60] > 0
        reach = ndi.binary_dilation(cover > 0.5, iterations=2) | bitten
        hidden = (every > i) & reach & (alpha > 0.6) & (ndi.distance_transform_edt(~seen) < 46)
        firm = seen & (alpha > 0.8)
        fill = cv2.GaussianBlur(colour[closest(firm if firm.any() else seen)], (0, 0), 3) * 0.93
        solid = np.maximum(np.where(seen, alpha, 0), hidden).astype(np.float32)
        solid = np.maximum(cv2.GaussianBlur(solid, (0, 0), 0.7), np.where(seen, alpha, 0))
        tone = np.where(seen[..., None], colour, fill)
        layer = np.dstack([tone * solid[..., None], solid * 255]).astype(np.float32)
        if scale > 1.15:
            layer = cv2.GaussianBlur(layer, (0, 0), 0.38 * scale - 0.1)
        layer = cv2.warpAffine(layer, np.float32([[1 / scale, 0, -dx / scale], [0, 1 / scale, -dy / scale]]), (cell, cell), flags=cv2.INTER_LINEAR)
        flat = np.clip(layer[..., :3] / np.maximum(layer[..., 3:], 1e-3) * 255, 0, 255)
        piece = Image.fromarray(np.dstack([flat, layer[..., 3]]).astype(np.uint8), 'RGBA')
        sheet.paste(piece, (i % across * cell, i // across * cell))
        together.alpha_composite(piece)

    full = Image.fromarray(np.dstack([colour, alpha * 255]).astype(np.uint8), 'RGBA')
    full = full.crop(full.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox())
    full.thumbnail((PORTRAIT * 0.94, PORTRAIT * 0.94), Image.LANCZOS)
    portrait = Image.new('RGBA', (PORTRAIT, PORTRAIT))
    portrait.paste(full, ((PORTRAIT - full.width) // 2, int(PORTRAIT * 0.97) - full.height))
    marked = np.where((labels >= 0)[..., None], rgb * 0.45 + HUES[labels % len(HUES)] * 0.55, rgb).astype(np.uint8)
    return sheet, portrait, Image.fromarray(marked), together


def seamless(name):
    """Repeats without a visible edge: near its border it fades into itself, moved by half."""
    rgb = np.array(Image.open(PAINTED / f'{name}.png').convert('RGB'))
    if 'nothing' in OUTLINES.get(name, {}):
        # A single pebble shows as a pattern when repeated.
        rgb = cv2.inpaint(rgb, cv2.fillPoly(np.zeros((SIZE, SIZE), np.uint8), [np.array(OUTLINES[name]['nothing'])], 255), 5, cv2.INPAINT_TELEA)
    rgb = rgb.astype(np.float32)
    # The painter loves daylight. Figures must stand out, so the ground keeps close to the tone of the old one.
    old = np.array(Image.open(POSES / f'{name}.webp').convert('RGB')).reshape(-1, 3).mean(0)
    new = rgb.mean((0, 1))
    calm = new + (rgb - new) * GROUND_CONTRAST
    rgb = calm * (old / new) ** (1 - GROUND_DAYLIGHT)
    # Large light and dark areas would show as a pattern when repeated.
    rgb += rgb.mean((0, 1)) - cv2.GaussianBlur(np.tile(rgb, (3, 3, 1)), (0, 0), 70)[SIZE : 2 * SIZE, SIZE : 2 * SIZE]
    inward = np.minimum(np.arange(SIZE), np.arange(SIZE)[::-1]) / (SIZE * 0.14)
    keep = np.clip(np.minimum.outer(inward, inward), 0, 1)
    keep = (keep * keep * (3 - 2 * keep))[..., None]
    moved = np.roll(rgb, (SIZE // 2, SIZE // 2), (0, 1))
    return Image.fromarray(np.clip(rgb * keep + moved * (1 - keep), 0, 255).astype(np.uint8))


def lone(name, finder):
    """A thing in one piece, standing where the old one stood."""
    old = Image.open(POSES / f'{name}.webp')
    _, (scale, dx, dy) = old_picture(name)
    rgb = np.array(Image.open(PAINTED / f'{name}.png').convert('RGB'))
    colour, alpha = lifted(name, rgb, finder)
    if name in WITHOUT_HOLES:
        disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (WITHOUT_HOLES[name],) * 2)
        room = np.pad((alpha > 0.4).astype(np.uint8), 40)
        filled = ndi.binary_fill_holes(cv2.morphologyEx(room, cv2.MORPH_CLOSE, disc))[40:-40, 40:-40]
        inner = filled & (alpha < 0.97) & (ndi.distance_transform_edt(filled) > 3)
        colour = np.where(inner[..., None], rgb, colour)
        alpha = np.where(inner, 1, alpha).astype(np.float32)
    for what, corners in OUTLINES.get(name, {}).items():
        # `solid` stays, `nothing` goes, and `backdrop` goes only where it has the colour of the backdrop.
        for shape in corners if isinstance(corners[0][0], list) else [corners]:
            inside = cv2.fillPoly(np.zeros((SIZE, SIZE), np.uint8), [np.array(shape)], 1) > 0
            if what == 'backdrop':
                pale = (np.abs(rgb.astype(int) - BACKDROP).max(-1) < 30).astype(np.uint8)
                inside &= cv2.dilate(pale, np.ones((3, 3), np.uint8)) > 0
            colour = np.where(inside[..., None], rgb, colour) if what == 'solid' else colour
            alpha = np.where(inside, what == 'solid', alpha).astype(np.float32)
    layer = np.dstack([colour * alpha[..., None], alpha * 255]).astype(np.float32)
    layer = cv2.GaussianBlur(layer, (0, 0), max(0.01, 0.38 * scale - 0.1))
    layer = cv2.warpAffine(layer, np.float32([[1 / scale, 0, -dx / scale], [0, 1 / scale, -dy / scale]]), old.size, flags=cv2.INTER_LINEAR)
    flat = np.clip(layer[..., :3] / np.maximum(layer[..., 3:], 1e-3) * 255, 0, 255)
    return Image.fromarray(np.dstack([flat, layer[..., 3]]).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    ask = argparse.ArgumentParser()
    ask.add_argument('names', nargs='*')
    ask.add_argument('--into', type=Path, default=WORK / 'cut')
    ask.add_argument('--look', type=Path)
    args = ask.parse_args()
    calm = ort.SessionOptions()
    calm.enable_cpu_mem_arena = False
    finder = ort.InferenceSession(str(MODEL / 'backdrop.onnx'), calm)
    names = args.names or sorted(p.stem for p in PAINTED.glob('*.png'))
    args.into.mkdir(parents=True, exist_ok=True)
    tiles = []
    for name in names:
        if name in SCENES:
            Image.open(PAINTED / f'{name}.png').convert('RGB').save(args.into / f'{name}.webp', quality=84, method=6)
            continue
        if name in SCENERY:
            done = seamless(name) if is_ground(name) else lone(name, finder)
            done.save(args.into / f'{name}.webp', quality=88, method=6)
            continue
        sheet, portrait, marked, together = cut(name, finder)
        sheet.save(args.into / f'{name}.webp', quality=90, method=6)
        portrait.save(args.into / f'{name}_portrait.webp', quality=88, method=6)
        print(name, flush=True)
        if args.look:
            again = Image.new('RGB', (300, 300), (60, 80, 70))
            small = together.resize((300, 300), Image.LANCZOS)
            again.paste(small, (0, 0), small)
            tiles += [marked.resize((300, 300)), again]
    if tiles:
        table = Image.new('RGB', (1800, 300 * -(-len(tiles) // 6)))
        for i, tile in enumerate(tiles):
            table.paste(tile, (i % 6 * 300, i // 6 * 300))
        table.save(args.look)
