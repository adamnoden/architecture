# Principal shower waste: reject both routes compared

**Reject both registered routes as complete dry, maintainable routes. No replacement is selected.** The west gallery trial fails at the service spine and the occupied E-01 working position. The trial retaining the outdoor drop cannot provide a dry withdrawal operation with its fixed weather enclosure. These are pre-site rejections of the drawn proposals, not a claim that all layouts fail. Keep the accepted house, both rear-east openings, the established downstream comparator and its conditional receiver requirements unchanged.

The [registered comparison](../pco/principal-foul-host-registration.md) asks this question without adopting a design. This study uses occupied reinforced concrete only: ground FFL 0, first FFL +3450 and slab +3170 to +3370 mm. The raised steel/precast family is not a source here. The [authored station table](studies/principal-foul-host-inputs.json) records proposed centre lines and trial working positions that are not part of the occupied house. The existing sources do not establish a formed new port, a fitted joint, a support, or a dry service operation.

## Plan and cut

![Paired plan of the rejected gallery and retained-drop routes](studies/principal-foul-host-plan.svg)

**Plan, 1:50 at original size.** Viewed on the occupied ground plan with the upper route projected. The cross-marked working positions in A are separate failed trials, not rooms or available stances. S–S is the same Y6810 cut through both shower points. The line east of E-01 is a retained downstream comparator, not an approved outfall.

![Section S–S at Y6810 showing the upper and lower trial lines and unchanged reference datums](studies/principal-foul-host-section.svg)

**Section S–S, 1:25 at original size.** Both branch projections are rejected; no formed opening or connection is shown. Reference lines do not assert that the slab extends continuously across this cut; no new opening, fitted traveller, pod body or structural restraint is depicted.

## What fails

| Route | Source-bound finding |
| --- | --- |
| Inherited collector | The X10800 leg crosses both weather separators and the outdoor Y6300–7500 passage. The old hatch projects 360 × 600 mm into the water-clear strip; the original shower aperture is also outside the dry working area. Infill at the former pantry does not solve either problem. |
| A: relocate west | The trial runs 1250 mm above with 31.25 mm fall and 2460 mm below with 61.5 mm fall. The 440 mm frame fits the dry face by 33 mm; moving the same frame 100 mm east gives a 67 mm incursion, even though the shortened lower trial still has 59 mm of fall at the assumed 1:40 gradient. Its west-to-east approach at Y5200 crosses a solid service spine. The only existing spine opening is Y2750–3650. The east R300 working position clashes with the retained complete buffer by about 405 mm; the north position reaches 269.5 mm beyond the warm room. A fitted joint shape or a passing frame check cannot supply a supported dry first release. |
| B: retain the source drop | The 2010 mm horizontal comparison falls by 50.25 mm, then drops a further 64.5 mm at the endpoint. It starts outdoors and the line reaches across the intact southern weather separator. A pod must reach 1029.5 mm from the dry face merely to meet the drop. Fixing its underside at +2645 blocks the existing removal envelope, which descends to +2294.75 to +2600 mm. Opening it below repeats maintenance over the water strip. This rules out this fixed-underside proposal, not every possible enclosure. |

A still needs an actual compatible raised outlet. Its trial axis runs from +3475 to +3443.75 against +3450 FFL; it is not a route that can be assumed to fit within the floor finish. The proposed lower spool sequence, 50 mm north and 50 mm down, then 500 mm further down, does not supply supported capture, tools, space or reinstatement. The inherited 400 mm subsequent lowering at the original position cannot be transferred. B likewise has no candidate authority for two genuinely separate fittings or operating space.

## Sources and replay

The comparison is pinned to [occupied source baseline 9cffc5ed](https://github.com/adamnoden/architecture/commit/9cffc5ed1c9d172758cdc3f006960263bc8bad89). Its consumed geometry and the 17 occupied compositor data inputs are byte-identical on [verified base 46325ef8](https://github.com/adamnoden/architecture/commit/46325ef85562b7a0f5178f8b39edcebc4b920611). The principal direct Git blobs are:

| Owning input | Git blob |
| --- | --- |
| [HAD water replan](studies/water-replan.json) | `089f0dac2f2e89272dc2ea85a10c2208f2fd797d` |
| [HAD occupied compositor](studies/current-house.mjs) | `58bf1a6248af8268de70d838cce23f249ce30b91` |
| [HAD occupied service input receipt](studies/current-house-services.json) | `a6bd16642da10406f74bbd0d4cabb8224525a60b` |
| [MAT E-02 inventory](../mat/studies/services-b-joined-inventory.json) | `4680446018e2e530caf09e29bd8c90cbe26d3e5c` |

From the repository root:

```sh
node --import tsx project/had/studies/principal-foul-host-study.mjs
node project/had/studies/current-house-service-outputs.mjs --check
python3 -B project/mat/studies/east-water-foul-join.py
```

The first check binds the current source bytes, asserts the inherited failure, the two drawn rejections and the adverse eastward frame shift, and checks exact regeneration of the two drawings. It is a study witness using the current occupied compositor, not a new principal-foul compiler operation. The other two checks concern only the unchanged house and downstream route. A historical inventory generator has a stale current-house basis binding; no green check of that old generator is claimed. The east receiver crown remains conditional at ≤−2400 mm. These lines and falls do not establish an outfall, service capacity or physical transfer.

## What remains separate

The [over-Plant private annex withdrawal](principal-shower-family-frontage.md) is a distinct landed study ([#1717](https://github.com/adamnoden/architecture/pull/1717)). Its most generous soil-only comparison still misses the required 600 mm crossing at 593.5 mm; with the retained shaft and the annex moved fully east it reaches only 476.5 mm. Do not use that result in place of either registered route rejection, or mistake it for a change to Family Bath.

A later route needs a located dry release with a lawful opening, separate connector envelopes and supports, and a complete dry capture, withdrawal and reinstatement operation with the retained buffer or an independently authorised change. HAD owns the occupied layout and boundary, MAT the assembly, IAS the maintenance operation and STR any formed structure. TRIAD, external review, site and physical qualification remain separate. This finding changes no house, compiler default, lifecycle or proof gate.
