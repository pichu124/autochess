import json
import os
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
WORK = Path(os.environ.get('PAINT_DIR', Path.home() / '.cache' / 'autochess-paint'))
MODEL, POSES, PAINTED = WORK / 'model', WORK / 'poses', WORK / 'painted'
BAKED = HERE.parent.parent / 'src' / 'game' / 'art' / 'baked'
SIZE = 512
BACKDROP = (214, 216, 222)

STYLE = (
    ', stylized mobile strategy game character, chibi proportions, big head, polished 3D render with hand-painted textures, '
    'soft studio light, strong rim light, saturated colors, clean readable silhouette, full body, plain solid light gray '
    'background, no shadow, no text'
)
STARS = {1: ', plain simple outfit', 2: ', outfit with golden trim', 3: ', magnificent legendary outfit with rich golden ornaments'}
THING = (
    ', single object, stylized mobile strategy game asset, polished 3D render with hand-painted textures, soft studio light, '
    'saturated colors, clean readable silhouette, plain solid light gray background, no shadow, no text'
)
GROUND = (
    ', seamless game ground texture seen straight from above, flat, evenly lit, stylized hand-painted mobile game art, soft shapes, '
    'low contrast, uniform, no objects, no shadows, no text'
)
SCENE = (
    ', wide shot, stylized mobile strategy game key art, chibi proportions, polished 3D render with hand-painted textures, '
    'dramatic soft light, saturated colors, detailed background, no text'
)
SCENES = json.loads((HERE / 'scenes.json').read_text())  # whole pictures without a cut: the story, the village's land
SCENERY = {**json.loads((HERE / 'scenery.json').read_text()), **json.loads((HERE / 'things.json').read_text())}
WHO = json.loads((HERE / 'characters.json').read_text())


def looks():
    """Every picture there is, as `<character>_<star>` with its prompt. Characters with their first star come first, scenery last."""
    for star in (1, 2, 3):
        for key, text in WHO.items():
            hero = key.startswith('unit_')
            if hero or star == 1:
                yield f'{key}_{star}', text[0].upper() + text[1:] + (STARS[star] if hero else '') + STYLE
    for name, text in SCENERY.items():
        yield name, text[0].upper() + text[1:] + (GROUND if is_ground(name) else THING)
    for name, text in SCENES.items():
        yield name, text[0].upper() + text[1:] + SCENE


def is_ground(name):
    return name.startswith('ground_')


def old_picture(name):
    """What the painter starts from, and where it was placed."""
    if is_ground(name):
        return Image.open(POSES / f'{name}.webp').convert('RGB').resize((SIZE, SIZE)), (1, 0, 0)
    if name in SCENES:
        return Image.open(POSES / f'{name}.webp').convert('RGB'), (1, 0, 0)
    if name in SCENERY:
        return place(Image.open(POSES / f'{name}.webp').convert('RGBA'))
    return standing(*split(name))


def split(name):
    key, star = name.rsplit('_', 1)
    return key, int(star)


def parts(key, star):
    rig = json.loads((POSES / f'{key}.json').read_text())
    cell = rig['cell']
    sheet = Image.open(POSES / f'{key}_{star}.webp').convert('RGBA')
    across = sheet.width // cell
    spots = [(i % across * cell, i // across * cell) for i in range(len(rig['layers']))]
    return rig, sheet.size, [sheet.crop((x, y, x + cell, y + cell)) for x, y in spots]


def standing(key, star):
    _, _, pieces = parts(key, star)
    whole = Image.new('RGBA', pieces[0].size)
    for piece in pieces:
        whole.alpha_composite(piece)
    return place(whole)


def place(whole, fill=0.92):
    """The old picture as large as fits, and how it was placed: scale and shift from its own pixels."""
    x0, y0, x1, y1 = whole.getchannel('A').point(lambda a: 255 * (a > 20)).getbbox()
    scale = SIZE * fill / max(x1 - x0, y1 - y0)
    dx, dy = (SIZE - (x1 + x0) * scale) / 2, (SIZE - (y1 + y0) * scale) / 2
    big = whole.transform((SIZE, SIZE), Image.AFFINE, (1 / scale, 0, -dx / scale, 0, 1 / scale, -dy / scale), Image.BICUBIC)
    out = Image.new('RGBA', (SIZE, SIZE), (*BACKDROP, 255))
    out.alpha_composite(big)
    return out.convert('RGB'), (scale, dx, dy)
