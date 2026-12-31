# Private mixed plan comparison

For [#1948](https://github.com/adamnoden/architecture/issues/1948), source `03544637a95615c1722ded1cd03afdb032ca054c` on `2a7c301030ca6ec8bedffc307a2978e4a259993a` applies only the four reviewed files. The two cards share a centred scale limited by the narrower panel and a 600 CSS pixel height cap. Their original plan SVG strings stay intact. When either panel is hidden, both drawings shrink to zero width. A viewer failure clears both and reports its own diagnostic independently of the nominal compiler receipt.

## Reproduction and evidence

Build with `node node_modules/vite/bin/vite.js build --config project/ade/private-study/vite.mixed-draft.config.ts --outDir "$OUT"` into an empty external directory. Open mixed-draft.html from a private loopback server. Change the Plant opening from 1400 to 1200 mm and the Study–Cloak wall from 1200 to 1300 mm in each order. Compare the same outer and courtyard wall vertices relative to each drawing centre. The Plant edit changes the paper margin by 2 mm per side.

On Node 24.24.0 the rebuilt HTML, JS and CSS matched the qualified V3 products byte for byte. In headless Chromium 154.0.8037.57 the largest displacement among eight fixed subpath starts at 1240 px fell from 6.187 to 0.01642 CSS pixels. Measurements used the SVG screen transform. Across 320, 375, 600, 760, 761, 900 and 1240 px, swapped unequal columns, 150% pinch and 125% CSS zoom, displacement stayed below 0.017 px. This measures layout coordinates in one browser. Toolbar zoom and hardware display latency remain unverified.

Both edit orders, undo, save with hidden redo, redo, reload and explicit restore passed. A trusted persisted pageshow recovered the unsaved redo. Nine held digest completions and an old resize callback could not overwrite a later review. Each card recovered after hiding. Observer failure and reparenting withdrew both drawings. The original editor restored a V3 checkpoint after V3 had restored the original save. Separate joined, projected, room and Bath storage controls stayed unchanged.

Run `node --import tsx --test project/ade/private-study/{mixed-draft*test,persistent-joined-wall*test,plant-projection-native.test}.ts` in Bash. All 27 tests passed. The mixed, persistent joined and projected source records matched the unmodified base. Eight native states reproduced exact documents, GROUND scenes and GROUND/FIRST SVG bytes. Browser GROUND strings and both receipt digests agreed with the native results.

Private qualification archive SHA-256 `0ebfb02399fb4ad6fc3303bab502472d3ba356b9637324bfb6b5f765f25ca514`, patch `36abb169e89da18e0f6eb482fa226b82b5fd6fdf811e13eabf980524ba19e578`. The integration replay log SHA-256 is `5d33fa95755608d2563eabbf40653f8474adada1d1d48f2aaeb4f9685d1d707e`.

The private Vite entry has publicDir disabled. The public site excludes project/** and no public entry imports this viewer. No shared stylesheet, checkpoint schema, release surface or engineering input changed. Mixed technical assessment and physical acceptance remain withheld.
