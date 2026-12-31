#!/bin/bash
# Serves a copy of the game at localhost:${PORT:-5199} that scripts can steer. Run again after every source change.
# A copy, because it exposes the running game as window.__g and switches off what depends on the speed of the machine.
R=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); D=${PLAY_DIR:-/tmp/autochess-play}; PORT=${PORT:-5199}
[ -d "$R/node_modules" ] || (cd "$R" && npm ci --silent)
mkdir -p "$D"; [ -f "$D/pid" ] && kill "$(cat "$D/pid")" 2>/dev/null && sleep 0.7
rm -rf "$D/src"; cp -r "$R/src" "$R/index.html" "$R/package.json" "$R/tsconfig.json" "$R/vite.config.ts" "$D/"; ln -sfn "$R/node_modules" "$D/node_modules"
[ -d "$R/public" ] && ln -sfn "$R/public" "$D/public"
cd "$D" || exit 1
sed -i 's/const game = new Phaser.Game(config)/const game = ((window as any).__g = new Phaser.Game(config))/' src/game/PhaserConfig.ts
grep -q __g src/game/PhaserConfig.ts || { echo "PhaserConfig.ts changed: expose the game as window.__g again"; exit 1; }
sed -i 's/MIN_SHARP_FPS = 38/MIN_SHARP_FPS = 0/' src/game/scenes/ExploreCombatScene.ts; sed -i 's/"minFps": 40/"minFps": 0/' src/data/moments.json
[ -d .git ] || (git init -q . && git -c user.name=x -c user.email=x@x commit -q --allow-empty -m x)
nohup node node_modules/vite/bin/vite.js --port "$PORT" --strictPort >log 2>&1 & echo $! >pid
for _ in $(seq 60); do curl -s -o /dev/null "localhost:$PORT" && echo "http://localhost:$PORT" && exit 0; sleep 0.25; done; tail -5 log; exit 1
