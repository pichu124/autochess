---
name: autochess-sound
description: Make, replace or tune sounds of the Cờ Tự Động (autochess) game with Stable Audio 3 and the built-in synthesizer. Use it when the user dislikes a sound ("tiếng này chưa ưng", "to quá", "nhỏ quá", "âm thanh đánh nhau"), wants a new effect, or a new skill, boss or feature needs a sound.
---

# Sounds

Every sound has a recipe in `src/data/sounds.json` that the game renders itself. Fight sounds also have recordings in `src/game/audio/<sound>.<take>.mp3` that take over once loaded. So a new sound always starts with a recipe; a recording is optional and must cover all `takes` of its recipe.

**Too loud or too quiet:** change `level` (dB) in the recipe. It holds for the recording too, nothing has to be made again.

**Different character, short UI or melodic sound:** change the recipe's `parts`.

**New or better recording:**

1. Write the prompt in `art/sound/prompts.json`: what hits what, "single", close up, dry. `mode: "mix"` keeps the punch of the made sound under a short blow, `"new"` uses the recording alone for big ones. `keep` is the length in seconds.
2. Fetch the models once. `generate.py` and `finish.py` name the files in their first lines. Everything runs on the CPU, about 4 seconds a clip.
3. Run in this order, with the raw recordings of a changed prompt deleted first:
   ```bash
   python art/sound/generate.py <model dir> <raw dir> <sound>
   node art/sound/made.mjs <made dir>
   python art/sound/finish.py <raw dir> <made dir> <clap dir> <sound>
   ```
   `finish.py` lets a listening model choose the takes. "nothing fits" means a better prompt is needed: name plain, real things ("Rocks breaking and crumbling") instead of fantasy ones.
4. Check: the tests want every take to exist, and the sound must start within about 45 ms or it lags behind the picture.

You cannot hear. Say so, and send the user a small HTML page with "Cũ" and "Mới" buttons (sounds embedded as data URLs) to judge by. "Powered by Stability AI" stays in the settings; the licence asks for it.
