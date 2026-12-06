# Drawing offensive — digital proof result

Starting main: `fd28d0c56b6627352e990ebddee0397fd8c913f3`.

This lane checked exported representation independently of the plate makers. Source and visual verdicts belong to their separate reviews. No physical printing, binding test, final manuscript pagination, owner aesthetic acceptance or mechanical performance is claimed.

## Method and reproducibility

`export.py` exports whole SVG pages through Inkscape, without fit scaling. It preserves source bytes, SHA256 identities, PDF identity, fonts, MediaBox, text and stroke diagnostics. Source Sans3 Regular/Bold bytes match the existing TYP-06C pins; exported PDFs embed/subset those faces with Unicode mapping. System fallback is rejected. `measure.py` reads actual exported PDF vector extents and compares them against independently supplied world spans and scale. `replay.py` compares repeated-export page geometry, extracted text and exact150dpi raster SHA256, excluding irrelevant PDF timestamp/object-number differences.

The environment used Inkscape1.4, Poppler and PyMuPDF. Exact exporter version and per-file results accompany each manifest. The active pinned font files were recovered from an existing publication cache and installed in executor fontconfig. The repository's publication machinery, font supplier and shared tokens were not modified.

## Measured results

- BOOK pages:176×250mm; WALL pages:420×594mm. Measured PDF dimensions deviate by less than0.00002mm.
- New plan/detail annotations: minimum6.49984pt (plan rounding) or6.5pt(detail); no routine annotation below6.49pt. Plan baseline retains its actual6.00095pt minimum and0.14mm secondary line; those historical differences are recorded rather than silently corrected.
- New candidates retain0.18/0.25/0.35/0.50mm semantic physical strokes where used. A palette member need not occur in every drawing.
- Nominal plan shell:120mm on BOOK at1:100;240mm on WALL at1:50. Actual measured plan extents agree within0.001mm.
- Detail first proof measured rail6.349997mm, complete face10.49937mm and local pocket20.00074mm at1:1. The first sequence's four faces each measured1.05022×72.85002mm at1:10; WALL measured2.10009×145.70006mm at1:5. These results prove projection only; they do not qualify the mechanism.
- Selected ground/FIRST pair retains equal1:100 scale, common vertical registration and mirrored shell32mm from the fold. Nearest first-floor text is17.507mm from the inner edge, exceeding the12mm exclusion. Ground's outer vertical dimension was moved from1.507mm to9.507mm clear of the edge without moving geometry or dimension endpoints.
- Final pair export is two176×250mm pages plus one352×250mm facing proof, assembled with translation only and no page shrinking.

## Useful negatives and changes

The initial opening/stair inset montage exported nested SVG viewports without effective clipping. Complete enlarged plans bled over the page. PDF page dimensions and shell scale still passed; the raster and cold review correctly rejected it. One clipped label was independently reported outside page bounds. The failed PDF and rasters are retained as negative evidence. After repeated failures the maker abandoned that composition rather than hiding the export defect.

Cold review selected the complete-plan cut reading for successor transfer. The first detail sequence's small motions were weak at normal size; its revised2×2 local-head fragments explicitly change the subview scale to1:2 and use break marks. The fixed comparator became a drawn adjacent comparison. A return heading/dimension collision was removed. These are visual revisions, not new mechanical facts.

Repeated export of the selected plan WALL and frozen revised detail cut matched exactly at150dpi, including text and page size. An attempted replay of an actively changing detail source differed; this exposed a revision-identity weakness, so all later exports copy frozen SVG bytes before rendering.

## Limits and next step

The digital checks do not establish paper line survival, ink spread, real binding loss, across-room physical experience or final book rhythm. Review96/150dpi pages at known magnification and300dpi crops; do not label a zoom-to-fit screenshot actual-size proof. The final successor and detail source bindings must be regenerated at the submitted candidate head; rerun affected proof checks if that source changes. The independent cold visual verdict remains distinct from these diagnostics.

## Final combined-source export

The final seven SVG exports were frozen after combined-source regeneration. Ground/FIRST BOOK and WALL pages and the detail cut exactly match the reviewed rasters. The final sequence and detail WALL subtract only the unsupported dashed first-rest support line and state that its position and hand access are unspecified. Their local head scale is 1:2: measured face 5.25 mm, upper fragment 6.75 mm. The final 1:1 rail, complete face and pocket remain 6.35 / 10.5 / 20 mm. This source-fidelity subtraction is recorded separately from the earlier visual verdict.
