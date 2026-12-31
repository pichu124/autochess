---
name: autochess-playtest
description: Try the Cờ Tự Động (autochess) game in a real browser, take pictures of any screen, check that characters move well and measure how hard stages are. Use it after every change a player can see, for questions like "game khó quá", "cân bằng lại", "chụp màn hình", "chạy thử xem", "tướng cử động có đẹp không", and before saying a feature works.
---

# Playtest

Unit tests do not see a panel covering a hero or a stage nobody can win. Look at the game itself.

Scripts are in `.claude/skills/autochess-playtest/scripts/`. They need `export NODE_PATH=$(npm root -g)` for the preinstalled Playwright.

## Start the game

`bash .../serve.sh` serves a steerable copy at `localhost:5199`. **Run it again after every source change**, or you test the old game. `PORT` and `PLAY_DIR` allow a second one beside it.

## Look at something

Copy `shot.cjs` to the scratchpad and change it (keep `require` pointing at `lib.cjs`). `open(save(progress, commander))` starts the game with a made-up save; the page then has:

| Name | What |
|---|---|
| `u.getState()` | the store: every action and all state |
| `E.emit(name, payload)` | the typed event bus, the way the UI talks to the scene |
| `D` | everything exported by `src/data` |
| `__g.scene.getScene('ExploreCombatScene')` | the running scene: `camps`, `squad`, `commander`, `combat`, `runEnded` |
| `walk(x, y)` | walks the Commander there |

Features open by fights won, so set `fightsWon: 1000` to see all of them, or `0` for a newcomer. Many save fields may be left out, the game fills them in.

Always read the picture you took, and the `errors` list: it should be empty. Portrait 390×693 is the size that matters. Also look at the newcomer's first fight when a change could reach it.

## Characters in motion

`node .../moves.cjs out.png unit_iron_vanguard:2 enemy_stone_golem` draws seven poses each. Look for limbs that come off and pieces left behind.

## How hard is it

`node .../balance.cjs <stage> <pro|casual> <seconds> <commander level> [tier]` plays whole runs without drawing. Stages: `stage_1`…, `journey`, `tower`, `q:stage_1` (quick), `ch:<rule>:<stage>`.

- `casual` buys at random and casts now and then: the family. `pro` casts everything at once. `FOCUS=4` in front makes a player who collects four heroes, which is closest to somebody good.
- Other switches: `LOSS=2` (help after losing), `LEAD=frost` (commander), `WON=0` (nothing unlocked), `PARRY=0.7`, `ROUTE=hard`, `FIRE=1` (uses the campfire), `PLAIN=1` (no tempers).
- It prints wins/runs, health lost per camp, and where runs ended. About 20 runs fit in 40 seconds, and with 20 runs a win rate is only good to ±10 points. For a comparison use 60 seconds or more, the same settings before and after, and start both in parallel only if nothing else is running.
- What to aim for: `casual` at a fitting level wins stage 1 nearly always and later stages about half the time; the first camp should never end a run.
