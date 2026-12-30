#!/bin/bash
# Checks simulated games against Karabast.   sim/referee/run.sh "Lando:Vader,HemRed:Vader" 3 [out.json]
# KARABAST is a built checkout of https://github.com/SWU-Karabast/forceteki (see README.md here); node must be the version it asks for.
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; REPO="$(cd "$HERE/../.." && pwd)"; K="${KARABAST:?set KARABAST to the forceteki checkout}"
mkdir -p "$K/build/test/server/zz" && cp "$HERE/referee.spec.js" "$K/build/test/server/zz/referee.spec.js"
cd "$K" && NODE_ENV=test REPO="$REPO" PAIRS="$1" GAMES="${2:-2}" OUT="${3:-/tmp/referee.json}" node node_modules/jasmine/bin/jasmine --config=./jasmine.json --random=false "build/test/server/zz/*spec.js" | grep "REFEREE\|failures"
node "$HERE/tally.js" "${3:-/tmp/referee.json}" 30
