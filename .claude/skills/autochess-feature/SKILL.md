---
name: autochess-feature
description: Think up improvements for the Cờ Tự Động (autochess) game and build them one after another. Use it for "nghĩ thêm ý tưởng improve game nhé", "làm tất theo thứ tự", "làm đi", "làm hết đi", and for any new mode, hero, foe, stage, rule or screen in this repo, even when the user names only one small thing.
---

# Ideas, then features

## When the user asks for ideas

Read the README's feature list and `git log --oneline -40` first: the game has a lot already, and an idea that exists is wasted. Offer 5–8, ordered by what the family would feel most. Per idea: a name, one or two sentences on what the player sees and does, and what it needs (server table, new pictures) if anything. Vietnamese, no jargon. Say which you would do first and why. Then wait for a choice.

Good sources: what breaks after an hour of play, the numbers players leave behind, a feature nobody opens, two systems that do not touch each other yet.

## When the user says to build them

"Làm tất theo thứ tự" means all of them, in that order, without asking between them. One commit per idea, each checked and pushed, a short word to the user after each.

For every idea:

1. **Rules first.** A failing test in `src/tests/`, then pure logic in `src/core/` (no Phaser there; randomness and time are passed in, so tests are repeatable).
2. **Numbers in `src/data/*.json`**, typed in `src/core/types.ts` and exported by `src/data/index.ts`. No balance numbers in code: the owner tunes by editing data.
3. **Words in `src/data/i18n.ts`**, Vietnamese, short. No text in components.
4. **Scene and UI** talk only through the typed `EventBus`. State lives in `src/ui/store/useGameStore.ts`, saving goes through `SaveAdapter`. A new save field needs a default in `src/core/saveManager.ts`, because old saves on family phones lack it.
5. **When it opens:** add it to `src/data/features.json` and `FeatureId` when a newcomer should not see it on day one. New modes also go to `src/data/modes.json`.
6. **README:** one line in the feature list, with the data file that tunes it.
7. **Look and measure** with `autochess-playtest`. A rule that helps or hurts the player needs balance runs before and after.
8. **Check and save** with `autochess-ship`.

Portrait 9:16, played with one thumb: main buttons in the lower half, nothing important behind the notch.

Pictures come from `autochess-art`, sounds from `autochess-sound`.

## Things the server is involved in

The game shares a Supabase project with other things of the user. Reading is fine. For a new table or function, add the SQL to `server/autochess.sql`, build the feature so it stays hidden until the server has it, and ask before applying anything.

## At the end

A list: per idea one line on what is new and how to try it, what was measured, what is untested. Then ask whether to put it on `main`; releasing needs its own yes.
