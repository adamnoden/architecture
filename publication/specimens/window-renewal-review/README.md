# North-window renewal — print review pair

Owner-directed presentation review, 11 December 2026. These standalone candidates
recompose the existing ground-floor window study for portrait paper. They are not
inserted into the book, registered as public routes, or adopted as construction
details. The original inspection drawings and the window design remain unchanged.

## Source and authority

Starting main: `bed78169f6e509ba472f02a313d95fafaf35047e`.

| Source | Git blob at starting main |
| --- | --- |
| `project/oas/studies/window-replacement-head-jamb-sill.svg` | `cab627cf3d2d50e7b8d25d81dcbafb4c04725af0` |
| `project/oas/studies/window-replacement-access.svg` | `a325613d31de5f163858f488b1fb8f1abe9d5582` |
| `project/oas/window-replacement-result.md` | `29f7fe1d4fa03d9dddeb30b4c5225fad79d5aef1` |
| `project/oas/studies/window-replacement-case.json` | `077a2ee10fc40bd760595296832a8b41890a2b13` |

The owning result is [the OAS window-replacement enquiry](../../../project/oas/window-replacement-result.md).
Its completed bounded digital investigation does not accept a product, installed
performance, safe handling operation or final house detail. The separate rejected
FIRST-floor north-export study is not an input to this pair.

The represented opening is occupied SAP-C1 `GROUND/north-window-0`, centre X2100,
raw width 1000 mm, sill 750 / spring 2550 / crown 2850 mm. Wall depth is 429.5 mm.
`q` increases roomward from the north weather face. Geometry comes from the existing
ordinary source reader and window-replacement compiler result; this folder owns
presentation only.

## Composition decision

Two alternatives were reviewed: a dominant section with a companion access view,
and an evenly divided evidence atlas. The section-led pair was selected because
the wall/frame joint and one consistent outward direction are readable before
the numerical evidence. The atlas repeated the original fragmentation.

Retained fabric and the removable frame must remain distinct in black-only
reproduction. A graphic scale belongs to each scaled crop; page size changes
recompose paper-space annotation and linework instead of reducing a finished A4
sheet. The drawing rules are DRW-01A–D. The Caruso St John reference informs
hierarchy and restraint, without supplying construction or design authority.

## Evidence limits

- The checked moving body is the **bare arched frame**, 922 mm wide, after separate
  supported sash/glazing and protruding-hardware release. No intact glazed-unit
  claim is made.
- The supported geometric operation is axis-normal outward translation, 600 mm;
  required draw is 460 mm and the declared reserve is 140 mm. No lift or tilt is
  credited. A translated outline is not a supported landing or rack.
- The 27 mm retained return leaves a nominal 12 mm reserve. The proposed tray
  upstand at q380 / z820 remains outside the outward frame sweep only.
- The room field, exterior stage, handling margin and delivery corridor are
  authored reservations, not surveyed or qualified access. The corridor's
  2400 mm dimension is **height**, not plan depth.
- Authored grade is −1800 mm: the sill is 2550 mm above that grade. A person
  standing on the ground cannot be inferred from the label “ground floor”.
- Product profiles, fixing capacity, head drainage, corner cuts, actual tool
  poses, support/capture apparatus, masses, sash/pane routes, lowering, platform
  capacity and reinstatement performance remain unqualified. No invented
  hardware or handling figure fills those gaps.

## Review and handoff

The source SVGs' smallest notes measure approximately 4.63 pt and 5.62 pt even at
the full 210 mm width of portrait A4 (3.48 / 4.23 pt at a 158 mm book field).
The review must inspect final A4, separately composed ISO B5 and a narrow Chrome
view, including font sizes, line widths, monochrome semantics, clipping and visual
hierarchy. Digital actual-size proofs do not record physical print acceptance.

The final composition uses a dominant 1:10 sill crop, 1:10 jamb allocation and
1:50 opening locator on plate 01, and a 1:20 access plan on plate 02. The scalar
return allocation is a clearance datum, not an invented full-depth finish layer.
The jamb retains the proposed fixing axis and tool dimensions without a tool
pose. The access wall crop ends before the neighbouring aperture. Cropped frame
outlines show an envelope, not a manufactured profile or solid glazed unit.

### Reproduce

Run from the repository root after the normal locked dependency installation:

```sh
node --import tsx publication/specimens/window-renewal-review/prepare.ts
node --import tsx publication/specimens/window-renewal-review/prepare.ts --check
python3 publication/specimens/drawing-offensive/proof/export.py \
  publication/specimens/window-renewal-review/window-retained-a4.svg \
  publication/specimens/window-renewal-review/window-sequence-a4.svg \
  publication/specimens/window-renewal-review/window-retained-b5.svg \
  publication/specimens/window-renewal-review/window-sequence-b5.svg \
  --output /tmp/window-renewal-proof
```

The existing exporter requires the exact Source Sans 3 Regular/Bold pins owned by
`publication/fonts.ts`. This review uses that shared candidate font family and
the ordinary DRW-01 paper-space line/type tokens, rather than the smaller B6
candidate tokens. Fonts are embedded in the exported PDFs.

### Observed checks, 11 December 2026

| Check | Observed result |
| --- | --- |
| Deterministic regeneration | `prepare.ts --check` passed against all generated candidate files |
| Source custody | Original studies, defaults, result, existing renderer and kernel unchanged; receipt matches current ordinary replay |
| Engineering authority | `KEEP_CANDIDATE_GEOMETRY` / `HOLD_ON_NAMED_EVIDENCE`; fixing, weather and handling remain `NOT_QUALIFIED` |
| A4 / ISO B5 PDF pages | 210 × 297 mm / 176 × 250 mm, within 0.02 mm |
| PDF text | Minimum 6.5 pt in all four PDFs; zero below-minimum or out-of-page spans |
| Required line hierarchy | 0.50 / 0.35 / 0.25 / 0.18 mm; monochrome with sparse retained-fabric hatch |
| Text collisions | Zero pairwise text-span intersections above 2 pt², plus rendered visual inspection |
| Independent critique | Final pair accepted for digital print review after a rejected first composition and a second composition/refinement pass; close and thumbnail views inspected |
| Source-consumer inventory / source coverage | Existing focused checks passed; their discovery roots exclude this standalone publication specimen, so this is not a claim of expanded inventory coverage |
| Repository / publication manifests | Repository integrity and publication manifest validation passed |
| Local full TypeScript / figure validation | Full TypeScript was killed with exit 137; figure browser launch unavailable. No local full-health pass claimed; exact-head hosted checks remain separate |
| Narrow Chrome | Gallery targets and image links resolve; actual browser render **not verified**. Official Chrome for Testing 151.0.7922.34 was obtained, but the executor denied `socket()` during `process_singleton_posix.cc` launch. The remote browser could not reach the local preview. No browser policy or OS restriction was changed |

The downloadable actual-size comparison keeps the original complete studies at
the generous full 210 mm A4 width and places labelled candidate excerpts at
native paper size, with a 50 mm check ruler. It is a digital comparison, not a
photograph or acceptance of a physical print.

This is a standalone presentation adjunct: no canonical node source, geometry,
compiler method, acceptance flag, old plate, book pagination or public route is
changed. Three design replays are already owned by the existing enquiry; this
presentation must consume their result without claiming new engineering proof.

Wick's handoff belongs in the normal private Work conversation, together with the
scoped draft PR. No private chat URL is published in this repository.

Remaining ordered review: (1) render the unchanged gallery at 390 px in a capable
Chrome environment; (2) inspect physical A4/B5 paper if print acceptance is later
requested; (3) make any subsequent admission to the book through its separate
publication decision. These are not permission to change the window design.
No further composition change is justified by the present source and digital
critique. The requested review PR remains a draft.
