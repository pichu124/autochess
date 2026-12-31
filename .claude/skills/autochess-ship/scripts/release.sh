#!/bin/bash
# Puts the current commit on main and checks what players get. Only after the user agreed to this release.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 1
HERE=.claude/skills/autochess-ship/scripts
[ -z "$(git status --porcelain)" ] || { echo "There is unsaved work:"; git status --short; exit 1; }
git fetch -q origin main || exit 1
git merge-base --is-ancestor origin/main HEAD || { echo "main has commits this branch lacks; merge them first"; exit 1; }
echo "Going out:"; git log --oneline origin/main..HEAD
git push origin HEAD:main 2>&1 | tail -1
[ "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/main | cut -f1)" ] || { echo "main did not take it"; exit 1; }
SHA=$(git rev-parse HEAD); STATE=
for _ in $(seq 60); do
  STATE=$(gh api "repos/{owner}/{repo}/actions/runs?head_sha=$SHA&branch=main&per_page=5" -q '.workflow_runs[0] | .status + " " + (.conclusion // "")' 2>/dev/null)
  case $STATE in completed*) break ;; esac
  sleep 8
done
echo "Pages: ${STATE:-no run seen}"
[ "$STATE" = "completed success" ] || exit 1
python3 $HERE/check_updates.py & U=$!
NODE_PATH=$(npm root -g) node $HERE/open_live.cjs; O=$?
wait $U && exit $O
