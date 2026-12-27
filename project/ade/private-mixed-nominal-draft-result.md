# Private mixed nominal draft

On 27 December 2026 the private editor reproduced the same nominal design in either edit order. It retains the actual ordered history in one editor state. The only operations are moving the registered Study–Cloak wall and resizing the Plant opening. The browser supplies no technical calculation or projection.

## Source and checks

Source commit `2f4c4db8059ea47db3794c3dcb979fb053ffcffe`, tree `76f7b05fb53b5d083b07c4ec8466bf09e3585fd6`, adds eleven files from `ce68298cba9ff232908f9f2a51a0398935acdaf1` to #1900 main `20f2a569d9db1fbafe8af9c405b34e26e5497605`. The fourteen joined-wall files remain unchanged. The accepted design and twelve selected inputs give revision `d63d2ac0208f81b5d86c10aadfb807d614f5f0937c5a047663e41a195c7f9ea3`. Separately, the current source audit found zero issues across twenty families. No source-account or saved engineering document changed.

Node 24.19.0 passed the five explicit private contract tests, four compiler joined-wall tests, twelve source-coverage tests and full typecheck. The private tests require explicit invocation. On a clean checkout with locked dependencies, set OUT to an empty external directory, BATH to the four pinned Family Bath release files at their original relative paths, and PUPPETEER_EXECUTABLE_PATH to Chrome. Use the source commit above for SOURCE.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
d=project/ade/private-study
node --import tsx --test "$d/mixed-draft-contract.test.ts"
npm run typecheck
node --import tsx --test compiler/reference-house/current-design-joined-wall.test.ts
node --import tsx --test project/ccr/studies/source-coverage.test.mjs
node --import tsx project/ccr/studies/source-coverage.ts
node node_modules/vite/bin/vite.js build --config "$d/vite.mixed-draft.config.ts" --outDir "$OUT/build"
node --import tsx "$d/mixed-draft-native-proof.mjs" "$PWD" "$OUT/native"
node "$d/mixed-draft-browser-replay.mjs" "$OUT/build" "$BATH" "$OUT/browser" "$SOURCE"
node --import tsx "$d/mixed-draft-cold-replay.mjs" "$PWD" "$OUT/browser" "$OUT/cold"
```

## Current proof

The private review archive retains the original bytes. SHA-256 identities for this run follow.

| Record | SHA-256 |
| --- | --- |
| Direct native manifest | bed1f351d3a4d7852f010901c9a51522dc5755583c4ca35bdab41c9eae45e7b4 |
| HeadlessChrome 159.0.8154.112 proof | 7fcceedbbeae72c031caec0abafd6400605c574d4f645e62f6a5d6b9f528b769 |
| Cold native manifest | 0aecbb1423712bf0c017574aa2ee1cbc06c49cc9e62762f98f49929f39285079 |
| Browser mixed document | 1dd2f9edb390435f51c166ab07fb7a532475043e1e06c22f367a1bb1431c62f5 |
| Cold mixed GROUND | 0cc70a970e261096a8aae46886717e5218a7b465fc20243732c66344f9bca262 |
| Cold mixed FIRST | eaa31ffbcac10e68cb20b50601bb608a3e24144826da3f5d11564146d5b2dde3 |

The three Vite products and direct native manifest match the historical review. Browser sessions generate fresh identifiers. Independent native and browser-derived mixed documents and both raw plan SVGs differ only in candidate ID. Cold replay checked initial, Plant-only, mixed, reload, undo, redo, import, wall-only and reversed order. The ordered journal, hidden redo and saved document must agree on replay. Stale, malformed, forged and unsupported inputs failed. Nine delayed digest completions could not restore old results. Two tabs exercised a queued Web Lock and competing save. The four pinned Bath products and separate Bath, room-use and joined storage were preserved. No prior mixed portable artifact was provided. BFCache restoration remains unverified.

At wall Y 1300 mm instead of 1200, Study area rose from 10.69 to 10.83 m² and Cloak fell from 2.03 to 1.89 m². The 800 mm door cutout remained intact. Plant width fell from 1400 to 1200 mm at Y 4000–5200. Separate native Plant-only comparison gave 270 mm sleeve margins and 200 mm cargo surplus at 1200, raw geometry only. At 600 the margins were −30 mm and cargo deficit 400 mm, with projection withheld. Both mixed orders, joined-only and cold mixed requests refused with “Only the Plant door width may change”. No prior technical reply transfers to an edited state.

This closes only the private nominal journal. Projected Plant evidence requires separate work. Fitted, occupied, technical, site, physical and public admission remain withheld.
