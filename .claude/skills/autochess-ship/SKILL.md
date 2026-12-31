---
name: autochess-ship
description: Check, save and release the Cờ Tự Động (autochess) game. Use it whenever work in this repo is about to be called done, committed or pushed, and whenever the user says "đưa vào main", "lên main", "cập nhật app", "deploy", "kiểm tra lại đi", or asks whether the phone app or the public site has the newest version.
---

# Check, save, release

Three steps, each with a script. Run them from the repo root.

## 1. Check, before every commit

```bash
bash .claude/skills/autochess-ship/scripts/check.sh
```

Typecheck, all tests and the build side by side; it fails when any of them fails and prints only the failures. A partial test run is no substitute: many tests check that data files, texts, sounds and pictures fit together, so a change in one place breaks them somewhere else.

## 2. Save to the working branch

Commit and push to the session's working branch, with the attribution lines the session asks for. The message says what the player now gets, in one line of plain English ("A daily placing puzzle, and a campfire in the middle of every stage"). Leave nothing untracked.

## 3. Release to `main`

Pushing to `main` publishes the site **and** updates the app on every phone within a day, so it needs a yes from the user for this very change. "Đưa vào main" is that yes; an earlier one is not. Then:

```bash
bash .claude/skills/autochess-ship/scripts/release.sh
```

It refuses when there is unsaved work or when `main` has commits the branch lacks (merge those first, never force), pushes, waits for GitHub Pages, opens the live site in a browser and compares every file phones will download with its checksum.

Good looks like: `completed success`, `good` equal to `files`, `errors []`. `needs 0` means nobody has to install a new APK; a higher number means the native part changed and the user must be told to install the new one.

## Report

In Vietnamese, plain words: what changed for the player, what was checked, what was not (a real phone usually was not), the link https://pichu124.github.io/autochess/. When the work is only on the branch, end by asking whether to put it on `main`.
