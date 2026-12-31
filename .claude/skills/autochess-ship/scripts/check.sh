#!/bin/bash
# Typecheck, tests and build at the same time. Fails when any of them fails.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 1
[ -d node_modules ] || npm ci --silent
T=$(mktemp -d)
npm run -s typecheck >"$T/types" 2>&1 & A=$!
npx vitest run >"$T/tests" 2>&1 & B=$!
npx vite build >"$T/build" 2>&1 & C=$!
wait $A; a=$?; wait $B; b=$?; wait $C; c=$?
tail -12 "$T/types"
grep -E "FAIL|Error:|Tests |Test Files" "$T/tests" | head -30
[ $c = 0 ] || tail -20 "$T/build"
echo "typecheck $a, tests $b, build $c (0 is good; full output in $T)"
[ $((a + b + c)) = 0 ]
