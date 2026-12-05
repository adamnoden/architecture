# Held pre-site Reference House folio

This private reading set is not the owner-accepted nominal layout, a construction drawing set, or a new house selection. Pages 1–3 draw the source-bound occupied development (HAD-SERVICES-02). These are two furnished plans, the south front, and the cross-court envelope section with a compressed vertical datum. Chapter figures from the nominal layout must not be relabelled as these views. The nominal plan remains an accepted, separate comparator. Its stair is 600 mm south of the occupied one; the coordinate origin and floor levels agree, not the stair position. Pages 4–5 show the distinct local SW200 Crafted Study comparison, not a full-house pilaster/geometry selection. The former pantry opening remains a held source discrepancy, not a counted load-bearing infill or working doorway.

[Source map](source-map.json) pins the independently sampled nominal plan digest, the native occupied binding and model, all seventeen occupied input receipts, and the Study request, producer and drawings. A source or projection change requires reviewing the affected source identities and captions together, not changing a golden value alone. No full-height building section, safe access, roof installation, structural or water qualification, owner aesthetic verdict, real plot, print approval or site-specific performance follows from the folio. See the [occupied service decision](../../inhabited-services-selection.md) and [applicability hold](../../service-structural-applicability.md).

From a checkout with repository dependencies and standard Node (see `.nvmrc`):

```sh
node --import tsx --test project/had/studies/presite-reference/folio.test.mjs
node --import tsx project/had/studies/presite-reference/folio.mjs --check
node --import tsx project/had/studies/presite-reference/folio.mjs --render /path/to/a/new/private-directory
```

The second command runs the actual HAD and saved Study owner checks; the first exercises the same admission and adverse controls. Rendering additionally needs Inkscape, Python 3 with ReportLab and PyMuPDF, and DejaVu Serif / Sans in the standard Linux font directory. It writes no tracked output and requires a new directory outside the checkout. After input checks, it emits one six-page PDF and the verified source map with its PDF digest. Different font/rendering builds can emit different PDF bytes; the independently hashed source identities are the review anchor. Neither a successful command nor any PDF changes the public design or acceptance state.
