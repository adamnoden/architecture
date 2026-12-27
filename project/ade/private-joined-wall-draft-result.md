# Private Study–Cloak joined-wall draft

On 27 December 2026 the private editor retained a move of the GROUND/cloak-south host from 1200 to 1300 mm through save, reload, undo, redo and portable import. The opening stayed 800 mm wide at 1700–2500 mm. Its native cutout, remote host end, FIRST design, assembly reservations and coverage holds stayed unchanged. The ordinary edit parser still refuses this joined move.

## What was verified

The source commit `e2ab45cdc7ef97fd62d376af288a4b8738b58e00` on main `100f8871a1b2cb6fda8860332ddc3cf5eb8cf742` has tree `1fb5bf43501d655af27627dee25b78982429c1fb`. It adds only the 14 private files from the two changes ending at `f34f4f94c472664e278bb8391bf41c209c5ae21c`. Their modes and blobs also match the same selected paths at `4bdf24446034b91f7511e39f80dc000597782ba6`. The two review notes describe historical work. Neither the mixed draft nor the projected Plant comparison was imported.

The loader recomputed revision `6768396b0a642c8da8a125c147ab5912850d86a9d16a04d4c1b135c359e2822a` from the design and nine pinned inputs. This identifies the selected inputs only. The current source account at Git blob `c79570172f3c1d99d842ef239eab9a014d71516e` produced the same audit as the integrated scheduler, with zero findings. The private comparison has no accepted discipline bindings.

Fresh HeadlessChrome 159.0.8154.112 and independent cold native replay agreed for initial, moved, reloaded, undo, redo and imported documents. Host coordinates in that order were 1200, 1300, 1300, 1200, 1300 and 1300 mm. Pending edits cleared the receipt, both plans, dimensions, changes, holds and diagnostics. Reversing an edit did not lift any hold.

The browser refused malformed and duplicate JSON, stale source, mixed operations, a forged document and invalid hidden redo. A separate 1,048,577-byte file import hit the 1 MiB limit and preserved the document, receipt and checkpoint. Two tabs exercised a queued save superseded before lock acquisition, the other tab’s winning save, conflict and Restore. Both history cursors survived reload. Real history navigation recovered the latest checkpoint. Chrome reported trusted pageshow with persisted=false, BrowsingInstanceNotSwapped and BackForwardCacheDisabledForDelegate. BFCache restoration remains unverified. No historical portable file was supplied to the optional history comparison.

Family Bath and room-use storage keys retained their sentinel values. A separate production Family Bath build passed the ordinary staging checks for all four pinned files. The private build went outside the website. No route, public gate or production workflow changed.

## Reproduction and receipts

Run from the repository root with a fresh external directory in OUT and a compatible Chrome executable in PUPPETEER_EXECUTABLE_PATH. The private tests require explicit invocation. Ten private tests, four joined-wall engine tests and twelve source-coverage controls passed with no skips. Typecheck passed.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
d=project/ade/private-study
node --import tsx --test "$d/persistent-joined-wall-contract.test.ts" "$d/persistent-joined-wall-persist.test.ts"
node --import tsx --test compiler/reference-house/current-design-joined-wall.test.ts
node --import tsx --test project/ccr/studies/source-coverage.test.mjs
node --import tsx project/ccr/studies/source-coverage.ts
npm run typecheck
node node_modules/vite/bin/vite.js build --config "$d/vite.persistent-joined-wall.config.ts" --outDir "$OUT/build"
node "$d/persistent-joined-wall-browser-replay.mjs" "$OUT/build" "$OUT/browser"
node --import tsx "$d/persistent-joined-wall-cold.ts" "$OUT/browser" "$OUT/cold"
node "$d/persistent-joined-wall-history-browser-replay.mjs" "$OUT/build" "$OUT/history" "$(git rev-parse HEAD)"
```

These SHA-256 values identify this run. Fresh sessions and navigation IDs can change receipt bytes.

| Output | SHA-256 |
| --- | --- |
| HTML | `a31f51973ac595531a58dc691f5b9b7519438085c25ee6437b260e37ced839ca` |
| JavaScript | `587840dd9fca69aebba79d382723e558220059d833c073894237ce49e15cd21e` |
| CSS | `a4cf4081facd5fd582cdcbdbef386b2d741178b8509b3b046a77816dcc13b7bc` |
| browser/browser-proof.json | `c596d028680b2abd86007553f907083eb54b732364f50d61b99e28eb156e9515` |
| cold/cold-manifest.json | `154e0c78f0f2c58305e653ee771bdeaaea44dcb14fbe2b13dd4d0b5adde9bde6` |
| history/focused-proof.json | `91c8e885cab31048558ad7e0c875920ea6753ff5335aa8af701771ba28e39cf2` |

This completes the private nominal draft only. Occupied services, the selected water event, stair correspondence, fitted Study and Cloak installation evidence remain held. No technical, physical, site or public admission follows. The mixed draft and Plant projection each require separate eligibility, ownership and fresh evidence.
