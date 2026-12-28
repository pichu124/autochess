"""Draws the icons of the installable website and of the Android app.

    .venv/bin/python art/blender/app_icon.py
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import kit  # noqa: E402,F401  (loads bpy first)
import lords  # noqa: E402
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

ROOT = HERE.parents[1]
PWA = ROOT / "src" / "pwa"
RES = ROOT / "android" / "app" / "src" / "main" / "res"
SIZE = 768
BACK = ("#5b3fd6", "#141a3a")


def backdrop():
    """Violet light behind the head, fading to night blue."""
    y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    k = np.clip(np.hypot(x - 0.5, y - 0.42) / 0.72, 0, 1)[..., None]
    a, b = (np.array([int(c[i : i + 2], 16) for i in (1, 3, 5)]) for c in BACK)
    return Image.fromarray((a * (1 - k) + b * k).astype("uint8")).convert("RGBA")


def masked(image, radius):
    mask = Image.new("L", (SIZE * 2, SIZE * 2))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, SIZE * 2 - 1, SIZE * 2 - 1), radius * 2, fill=255)
    out = Image.new("RGBA", (SIZE, SIZE))
    out.paste(image, mask=mask.resize((SIZE, SIZE), Image.LANCZOS))
    return out


def main():
    full = backdrop()
    full.alpha_composite(lords.portrait(2.35, SIZE))
    # Launchers may cut everything outside the middle 80 %.
    safe = backdrop()
    safe.alpha_composite(lords.portrait(2.95, SIZE))
    # The adaptive icon shows the middle 72 of 108 units.
    layer = lords.portrait(3.6, SIZE)

    def save(image, path, size):
        path.parent.mkdir(parents=True, exist_ok=True)
        image.resize((size, size), Image.LANCZOS).save(path, optimize=True)

    save(full, PWA / "icon-192.png", 192)
    save(full, PWA / "icon-512.png", 512)
    save(safe, PWA / "icon-maskable-512.png", 512)
    for name, unit in (("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)):
        folder = RES / f"mipmap-{name}"
        save(masked(full, 150), folder / "ic_launcher.png", round(48 * unit))
        save(masked(full, SIZE // 2), folder / "ic_launcher_round.png", round(48 * unit))
        save(layer, folder / "ic_launcher_foreground.png", round(108 * unit))


main()
