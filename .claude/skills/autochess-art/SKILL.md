---
name: autochess-art
description: Paint characters, foes, bosses and scenery of the Cờ Tự Động (autochess) game with the free Z-Image Turbo model on this machine and cut them into moving parts. Use it whenever the user wants the game prettier, a character redrawn ("vẽ lại con này", "hình chưa ưng", "làm đẹp hơn"), a new hero or foe needs a picture, or several sessions share the drawing.
---

# Pictures

The look the user chose: polished chibi 3D with hand-painted textures and rim light. The style text is in `art/paint/common.py`; do not write another one, or the pictures stop fitting together.

A character is painted **over the pose of its old Blender picture**. So arms, weapon and feet stay where the joints in `src/game/art/baked/<key>.json` expect them, and cutting it into parts works by itself.

```bash
export PAINT_DIR=<a folder with 21 GB free>      # e.g. in the scratchpad
bash art/paint/setup.sh                          # once, a few minutes
$PAINT_DIR/env/bin/python art/paint/paint.py     # paints what is missing, run it in the background
$PAINT_DIR/env/bin/python art/paint/cut.py --look look.png <name> <name>     # about 15 s each
```

Names are `<key>_<star>`: heroes (`unit_*`) have stars 1–3, everyone else only 1.

- **Speed:** 45–60 s a picture on a processor with AMX (`lscpu | grep amx`), many times slower without. Nothing else heavy beside it: the model takes 12 of 15 GB. Sharing among machines: `paint.py --share 1/3`, `2/3`, `3/3`.
- **Look at every picture** before it goes into the game: side by side with the old one, ten or so on a sheet. Wrong animal, extra limbs, lost weapon, wrong face or a shadow on the ground → better words in `art/paint/characters.json` or another `--seed`, then `--again`. Use words that mean one thing: "gear" once gave heroes cogwheels.
- **Scenery** (`prop_*`, `ground_*`, described in `scenery.json`) and **things** (icons, gear, relics, village, tactics, in `things.json`) go through the same two scripts; ground tiles are made seamless. **Whole scenes** (`scenes.json`: the story, the village's land) keep their own shape and composition and are not cut. The white masks and frames `fx_blast fx_puff fx_slash fx_vortex fx_wave fx_leaf fx_plus fx_rock fx_shard` stay as they are, because the game dyes them.
- **Look at the cuts** with `--look`: one colour per part. A weapon in two colours will break apart in the fight.
- **A part takes a piece of its neighbour along** (an eye flies off with the hand): draw that part round by hand in `art/paint/outlines.json`, picture -> bone -> corners in the 512 px painted picture. Lay a grid over the picture first to read the corners off. Name every bone that is wrong, body and head included, not only the arm. Cutting again takes seconds, because the found figure is kept in `$PAINT_DIR/lifted`.
- **White things lose pieces** on the pale backdrop (a plate, a cloud): name them in `WITHOUT_HOLES` in `cut.py`, or draw a `solid` outline. A `nothing` outline wipes away a floor shadow or a lone pebble; `backdrop` wipes only what has the backdrop's colour, for a gap inside a ring or between notes. Each takes one outline or a list of them.
- **Two pictures that must match** (gate whole and broken, tower dark and lit): paint the first, change it roughly by hand, then `paint.py --over that.png --strength 0.4 --again second`, and lay only the changed area over the first.
- **Grounds are painted far too bright.** `cut.py` pulls them back to the tone of the old one (`GROUND_DAYLIGHT`), so that figures stand out. Look at every stage after changing one.
- **Memory:** one cutting process grows to 5-6 GB. Run at most two at a time, about twelve pictures each, never beside the painter, and no more than one browser beside them. A process killed for lack of memory says nothing: count the results.
- **In the game:** `cut.py --into src/game/art/baked <names>`, then the moves picture of the `autochess-playtest` skill.
- **A new character** needs a Blender figure first (`art/blender/`, see `build.py`) for pose and joints, and a line in `characters.json`.

Show the user a sheet of old and new before replacing pictures many players know. Model licence: Apache 2.0, the pictures are free to use.
