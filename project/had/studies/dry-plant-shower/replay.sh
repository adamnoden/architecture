#!/usr/bin/env bash
set -euo pipefail
HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
ROOT=$(git -C "$HERE" rev-parse --show-toplevel)
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT
python3 "$HERE/compare-layouts.py" "$ROOT" > "$TMP/layout.json"
python3 "$HERE/family-ventilation-hold.py" "$ROOT" > "$TMP/ventilation.json"
python3 "$HERE/render-layout.py" "$TMP/layout.json" "$TMP/plan.svg"
cmp "$TMP/plan.svg" "$HERE/wet-layout-comparison.svg"
printf '%s\n' 'Occupied RC layout, adverse cases, Family ventilation and authored dry-port review sheet replayed. No selected geometry.'
