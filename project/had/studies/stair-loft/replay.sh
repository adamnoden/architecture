#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
out=${1:-$(mktemp -d)}
mkdir -p "$out"
out=$(cd "$out" && pwd)
cd "$repo"
node --import tsx "$here/source.mts" "$out" > "$out/ordinary-source.log"
node --import tsx scripts/compile-current-design.ts --bundle "$out/native.json" > "$out/native-cli.json"
node --import tsx scripts/compile-current-design.ts --bundle "$out/north200.json" > "$out/north200-cli.json"
node --input-type=module - "$out" <<'JS'
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const p=process.argv[2], read=f=>JSON.parse(readFileSync(join(p,f),'utf8'));
const b=read('basis.json'), native=read('native-cli.json'), alt=read('north200-cli.json');
assert.deepEqual(native.engineering.stairRoute,b.baseline);
assert.deepEqual(alt.engineering.stairRoute,b.lower);
assert.deepEqual(alt.candidateViews.plan,b.lower.plan);
assert.deepEqual(alt.candidateViews.section,b.lower.section);
assert.ok(b.withheld.length);
assert.equal(native.engineering.stairRoute.headroom.walkingScreen,false);
assert.equal(alt.engineering.stairRoute.headroom.walkingScreen,true);
JS
node --import tsx "$here/loft-study.mts" "$out" > "$out/results.log"
python "$here/plates.py" "$out"
printf '%s\n' "$out"
