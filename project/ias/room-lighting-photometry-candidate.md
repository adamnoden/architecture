# Room-lighting photometric comparison — conditional design

This is a direct-light **parametric requirement**, not a photometric model of a
selected product and not a domestic lighting standard. A portable shaded,
adjustable desk source and switched ambient lamp remain first choices. Kitchen
task light is localised over the table, sink and hob because an ambient room
lamp behind the worker cannot itself establish work-plane coverage. No ceiling
fixture or kitchen mounting/feed/support is accepted by this comparison.

## Method and selection hypothesis

The compiler consumes the occupied room lighting comparison (native room bands,
furniture identities/footprints, emitter and task positions, route findings) and
`studies/room-lighting-photometry-inputs.json`. Its input is independently hashed.
A blocked/missing preferred lamp, moved task beyond its source support, withdrawn
occupied room, or unknown aim withholds applicable calculations. Room union and
ray segments are screened in plan, with actual clear height only where known.
Kitchen clear height is not established. Source supports provide XY footprints
only; work-plane elevation and usable surface are case assumptions.

For each task, sample a rectangular regular grid around the authored task point
(Study 300 × 200 mm, table prep 300 × 400 mm, sink and hob 400 × 200 mm). For
every sample, assume a point source emitting into one hemisphere,
`I(theta) = I0 cos(theta)^n` cd for 0–90° from its aim (zero otherwise).
Direct horizontal illuminance is `E=I(theta) cos(alpha)/r²` lux, where alpha is
incidence to the upward plane normal and r is in metres. Use the preferred task
source(s) only; no credit for general light, sunlight or interreflection.
A source-to-receiver segment intersecting an authored body/hand solid or leaving
the room contributes zero. Source movement, task movement, room boundary edits,
source intensity, and occluder geometry are real recalculation inputs.

Hypothetical emitter intensity and one-hemisphere integrated luminous flux
`2π I0/(n+1)`:

| Candidate | Peak cd | Exponent | Integrated lm | Aim |
|---|---:|---:|---:|---|
| Study desk | 360 | 4 | 452 | re-aimed manually toward task centre |
| Study arrival / kitchen ambient (each) | 120 | 1 | 377 | down |
| Kitchen table | 2500 | 8 | 1745 | down |
| Kitchen sink / hob (each) | 1900 | 8 | 1326 | down |

These values are **selection requirements to test**; no catalogue fixture,
lamp wattage, housing size, source luminance, shielding or price is asserted.
The point approximation is especially weak near a physically extended emitter;
selected photometric distribution and geometry must replace it at product
selection. Manual re-aiming of the desk lamp on task moves is an assumption,
not an automatic adjustment of an installed device.

Study reading and kitchen fine prep use a common design trial of at least 500 lx
equally weighted sample mean and 200 lx sample minimum, no daylight reliance.
The numerical targets are project choice, informed by [HSE HSG38, table 1
(p.28)](https://books.hse.gov.uk/gempdf/hsg38.pdf#page=28), where fine-detail
**workplace** lighting is given as 500 lx average and 200 lx minimum. Neither
table nor [HSE lighting human factors guidance](https://www.hse.gov.uk/Humanfactors/topics/lighting.htm)
establishes a legal domestic target. Grid mean and minimum describe only sampled
points, not maintained illuminance or every point on the entire furniture top.

## Results and design consequences

The existing candidate geometry screens as follows under the full-output
assumptions (rounded sample mean / minimum lux; precise samples emitted by the
compiler):

| Task | Clear / ordinary occupant | Half output | Deliberate masking |
|---|---:|---:|---:|
| Study desk | 804 / 364 | 402 / 182 | 308 / 0 |
| Kitchen table prep | 591 / 544 | 296 / 272 | 112 / 0 |
| Kitchen sink | 559 / 528 | 279 / 264 | 377 / 0 |
| Kitchen hob | 559 / 528 | 279 / 264 | 377 / 0 |

The normal-occupant solids are declared test shapes, not a measured ergonomic
envelope; the adverse cases are a hand over the desk task, a person leaning on
the table, and a person leaning over each work station. Both half-output and all
deliberate masking cases fail the selected 500/200 hypothesis. Switching the
sole preferred task light off yields zero direct task contribution; this is
not a claim of total darkness. A second desk source from the opposite side or
an adjustable shade/position can reduce hand shadow. Kitchen needs a task source
located forward of the standing user rather than behind them, and actual
occlusion review with the likely working posture; if lean masking is serious
during use, compare an independently fed second oblique source before accepting
one overhead source per task. No fixture is justified simply by the nominal
room's beauty or a positive point sample.

Glare output is geometric: assumed eye location relative to actual furniture or
task, direction to emitter relative to task gaze, and conditional directional
source intensity toward that eye. It is **not** glare, UGR, contrast,
reflected-glare or comfort verification. Source luminance/apparent area, optics,
shield geometry, actual user's eye/gaze, worktop/screen gloss and reflectance
are unknown. A shaded desk source, indirect/diffuse ambient light and separately
controlled task light remain preferable; do not allow direct sight of a bare
bright source. The kitchen's high-intensity sources require actual optic/size
and observer-position tests. Existing daylight aperture geometry is separate;
no daylight factors, sun position, glazing transmission or ambient luminance
are claimed by this calculation. Check finish/reflectance, dark corners,
adjacent contrast, shadowing by normal furniture/persons, and direct/reflected
glare at scale with measured selected luminaire data before physical acceptance.

This file, case inputs and mathematical model do not change protected source
geometry, feed rejection, fit/renewal requirements, or construction status.
