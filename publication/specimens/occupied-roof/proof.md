# Read the three sections at paper size

Use **A4 for design review**. The 1:8 north detail makes the two beds, sole and shallow heel easiest to distinguish. At B5 the 1:10 seat still shows the 10 mm beds at 1 mm each. Keep the larger drawing for the 2.6 mm surplus, which is only 0.26 mm on B5. Read the numerical note in either format. A stroke cannot establish that clearance.

The west stair section works at both sizes. The important mark is the black wedge where the upright package enters the roof. In the small secondary view read the landing against the window, with no inference about a moving sash. At B5 the two court drips are 2 mm apart. The vertical projections and wet tray interval remain distinguishable. Dry travel and the separate normal and lost-north routes are schematic.

The [section producer](produce.mjs) and [calculation checks](../../../project/str/studies/north-roof-fit.test.ts) use the same [occupied study](../../../project/str/studies/north-roof-fit.ts). The numeric [comparison](README.md) and SVGs are generated together. The identified house, water and ordinary steel/precast case travel in each SVG. Nothing is added to the book or website register.

## Local digital proof

Replay from the repository root. The existing drawing exporter needs Inkscape, PyMuPDF, pdffonts and the pinned Source Sans 3 regular and bold faces available through fontconfig. It checks both source hashes before exporting. Put the six PDF and raster proofs in a temporary directory.

```sh
node --import tsx --test project/str/studies/north-roof-fit.test.ts
node --import tsx publication/specimens/occupied-roof/produce.mjs --check
proof_dir="$(mktemp -d)"
python3 -B publication/specimens/drawing-offensive/proof/export.py publication/specimens/occupied-roof/*.svg --output "$proof_dir"
python3 -B publication/specimens/occupied-roof/measure.py "$proof_dir"
```

Inkscape 1.4 and PyMuPDF 1.26.6 reproduced six single pages, 210 × 297 and 176 × 250 mm. Both Source Sans 3 faces were embedded. Minimum measured type was 7.512 pt. No text boxes overlapped or crossed the tested margins. The [measurement check](measure.py) compares the actual PDF paths with the carton, stair width and nose height, 140 × 150 receiver section, bedding, sole, gutter and wet interval within 0.025 mm on paper. It checks that each frozen source matches the SVG being assessed.

A high-magnification review also found the dashed roof crossing the A4 solid ridge label. The new PDF check clips every straight stroke against the label boxes, including the full line behind each dash pattern. It rejects the original ridge position on both formats. A separate leader now identifies that level.

Initial renders put several leaders across text, and the Inkscape export mapped the ft ligature in “loft” to a control character in extracted text. The producer now separates those labels and disables discretionary and standard ligatures. The proof rejects substituted fonts, control characters and the loss of the permanent-access brief. The final digital views were inspected for hierarchy and line crossings. No physical print, binding or construction trial was performed. Neither the design nor the drawing standard is accepted by this study.
