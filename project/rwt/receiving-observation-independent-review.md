# Independent challenge: east ground observation

11 December 2026. Separate internal verifier; no candidate geometry, compiler,
test or drawing authorship. Starting main:
`bed78169f6e509ba472f02a313d95fafaf35047e`. This review concerns the receiving
comparison under RWT-FAILURE-REPLAY, not the roof connection or construction
admission. The final reviewed comparison source is
[`studies/east-ground-observation.json`](studies/east-ground-observation.json),
revision 3, Git blob `ea9ce68ca56487e286517e01c9dc6e90f4e77d1f`.
Its predecessor identities remain explicit in that document. The independent
direct regression and geometric probes were rerun after this source froze.

## Judgement

The raised exposed target is a better pre-site observation arrangement than
either a concealed mouth or the initially proposed depressed target. It has a
specific upper-deck approach, standing envelope, open guard and view. The
depressed target was 165 mm below the old allowed mouth water level and could
be wet without blockage. That counterexample invalidates its use as a
blockage indicator, regardless of a clear optical ray.

The replacement target is the entire 600 mm lip from
`(16800, 6125, -1515)` to `(16800, 6725, -1515)`; feet are at
`(16935, 7725, 0)`. The profile explicitly changes the high lane; it does not
change the ordinary low lane or silently replace the native source schedule.
Its declared local normal-water boundary is a **new requirement**, not a
measurement or a level transferred from X16000. The nominal separation is
85 mm, reduced to 75 mm by the two authored 5 mm comparison allowances.

**Revision 3 earns a geometric view of that lip and an occupied-volume
comparison. A reliable warning before damage is not earned.** The local blocked water stage, visible-depth
criterion and actual connected first harmful opening remain unknown. The
replay must preserve `actualFirstHarm:null` and
`observationBeforeHarmProved:false`, including when a hypothetical threshold
is supplied.

Both sidewalls finish at X16750, 50 mm before the projected lip. This makes
the geometric view possible without pretending to see through a retaining
wall. The unconfined projection can also permit side release. Neither a clear
view of the lip nor its 600 mm breadth proves that every possible high flow
crosses the observed lip. That stronger signal claim remains expressly held.

## Independently observed challenges

The original four native east-ground tests passed on the starting main.
The following direct evaluator probes were independently executed against
the candidate; they are not inferred from the implementer's report.

The candidate's direct focused regression was also independently executed
and passed:

```sh
node --import tsx --test --test-name-pattern='continuous sight fan' \
  compiler/reference-house/current-design-east-ground-observation.test.ts
```

| Perturbation | Observed result |
| --- | --- |
| Authored raised target and closed upper approach | Optical and occupied-volume comparisons pass; warning remains withheld. |
| Add a 16 mm bar exactly between the original corner rays | Continuous sight fan rejects the bar. |
| Replace open guard infill with opaque infill | Optical comparison rejects. |
| Remove the return landing from floor coverage | Approach rejects. |
| Put a 100 × 100 × 2000 post at `(15900,7600,0)` | Approach rejects. |
| Lower the approach and feet to Z−1400 | Approach rejects; the landing also obstructs the view. |
| Move the target to X16000 | Profile recomputes target Z−1475; view rejects against actual deck/guard/support geometry. |
| Enlarge eye XY uncertainty to ±100 | Guard/toe obstruction rejects. |
| Hypothetical connected harmful threshold Z−1325 | Level-order comparison rejects, 25 mm below high-crest activation; actual first harm remains null. |
| Raise bed-level tolerance from 5 to 85 mm | Normal-water residual becomes −5 mm and rejects the local-level comparison. |
| Remove the bed-level tolerance | Normal-water residual becomes null and the local-level comparison is withheld. |

For the frozen revision 3 source, an independent calculation over all eye-box
corners, both lip endpoints and both faces of the inflated guard slab gives:

| Quantity at guard Y7310–7340 | Independent value, mm |
| --- | ---: |
| Complete ray fan X minimum / maximum | 16862.780 / 16923.429 |
| Complete ray fan Z minimum / maximum | 177.220 / 849.429 |
| Reserve to left / right inflated bar faces | 9.780 / 9.571 |
| Reserve above inflated toe top Z105 | 72.220 |

The walls are included in the same optical solid list. None intersects the
complete fan. The eyes span X16910–16960, Y7700–7750 and Z1450–1550;
the calculation is not a single central ray.

Two real implementation defects were found during review and corrected before
this judgement: corner rays alone missed a centre bar; and the opaque-guard
mutation missed uppercase guard IDs. Both negative controls were then rerun
independently and rejected. Earlier optical passes for those two defective
implementations are withdrawn.

An additional revision 3 stress probe used seed `123456789`, 1000 random
solid boxes and 875 rays per box: 125 sampled eye positions × seven lip
positions. A separately implemented segment/slab test found intersections in
71 boxes. The continuous fan rejected all 71: zero false passes in this
bounded probe. This is adversarial evidence, not a general proof of the
algorithm. The earlier revision 2 point-view probe separately found 42
intersected boxes among 1000, with zero false passes; it does not substitute
for the final full-cross-section probe.

The occupied predecessor's outboard deck rectangle and Z−180..0 thickness
match the candidate floor patch. A 305 mm body radius including tolerance
leaves 95 mm between the observer envelope and the landing's south edge.
Along the declared approach, the hoist reservation is at least 70 mm from the
inflated body; the cartridge-stage reservation is at least 95 mm away. The
entire conservative body sweep, rather than just its centreline, is checked
against floor coverage and occupied conflicts. The observation state excludes
active maintenance. Unknown footings are not represented by bare post sizes.

## Hydraulic boundary

The existing exported `lane()` was independently replayed using the final
comparison's bed−1400, end bed−1725, tail−1600 and 2900 mm length:

| Remaining width, mm | Head at 3.60375 L/s | Head at 4.43895 L/s | Larger-event separation below adverse crest−1305 |
| --- | ---: | ---: | ---: |
| 600 | −1341.213229 | −1335.896759 | 30.896759 |
| 300 | −1318.785145 | −1310.125089 | 5.125089 |
| 270 | −1314.205283 | −1304.862459 | **−0.137541** |

The 270 mm adverse screen fails. The previous 550 mm endpoint comparison
is withdrawn for this narrowed throat; the final adverse comparison uses
300 mm remaining, half of the new 600 mm clear throat.

Those numbers do not establish the full new profile's hydraulics. Its 150 mm
free drop and final 60 mm fall over 600 mm, contraction, side release,
transition, impact, air and splash are outside that conditional endpoint
arithmetic screen. Its head is not a necessary physical head for this
profile. The native reach-loss method's subcritical assumptions
must not become a capacity claim for an unqualified rapidly varied reach.
Both blocked mouths or common inundation remain unavailable/out of domain;
there is no invented safe stage or response time.

The updated first-boundary ledger was checked against the located sources.
The main chute lip `(12750,6900,-1200)` is the first *known hydraulic
submergence boundary* in that ledger as an E pool rises; it is not a proved
harmful opening. The local catch outlet `(13500,6900,-1175)` nominally ties
the basin rims. Its purported distinct receiver has no drawn partition or
join to the main basin. Installed tolerances and connected susceptible
fabric remain unknown, so neither that tie nor an ordinary pipe invert can
be promoted to first harm.

## Final ordinary-compiler reproduction

All four frozen saved inputs were independently run sequentially through the
ordinary CLI with a 512 MiB heap. Each command exited 0. Those exits mean the
result was computed, including explicit rejected and withheld outcomes.

```sh
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/current.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/proposed.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/hidden.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/lower-threshold.json
```

| Saved input | Observed result | Measured CLI wall time |
| --- | --- | ---: |
| Current | Missing target, observer and approach: observation withheld. | 4.956 s |
| Proposed | Complete lip optical and approach comparisons pass; warning withheld. | 3.935 s |
| Hidden | Opaque guard rejects the observation comparison. | 4.000 s |
| Lower threshold | Geometry stays unchanged; hypothetical harm at−1325 is 25 mm below high-crest activation and explicitly rejects that level order. | 3.879 s |

The four results have identical native hydraulic schedules and identical
nominal plans. Every result retains null actual first harm and local water,
false observation-before-harm proof, and withheld whole-route admission.
All twelve returned observation section, plan and longitudinal scenes have
unique primitive IDs. A previous duplicate ray/support ID defect was fixed
before these final executions; its earlier scenes are withdrawn.

The ordinary saved-document implementation bindings include the final kernel
`cc938073af8ae4ad35c99e7761eaebcbd99a0969` and renderer
`a270b0178aed039d6af284e19fee28a63b81437f`. Both are also explicit current RWT
watch inputs. Independently replacing either saved implementation identity
with `stale-independent-review` rejects with `Stale engineering source`.
The helper cannot silently change while reusing a saved document's green
evidence. The legacy top-level comparison is expressly scoped to native
hydraulics and three rims; the separate observation aggregate rejects hidden
geometry, and neither aggregate admits a warning before harm.

The three committed proposed SVGs were independently regenerated in memory
from this same ordinary bundle using `renderDrawingSceneV2Svg` and compared
byte-for-byte: all matched. Their SHA256 values are:

| Drawing | SHA256 |
| --- | --- |
| Section | `03ee99a34a4661a6e76ef4f5648bf6b69ab344d32806697a803e9fb6f8930ae2` |
| Plan | `9e0de13408ec1cf5eaa3a27e27256823f43040002a08e247dc6d465e11cd72bb` |
| Longitudinal | `e594c0ab7782057a5fec8628e8bb6c99f527ca4b0b8a8a9ef6f445ee47c03518` |

All three were also rasterised and visually inspected. The section labels
the projected finite fan, complete lip, eye envelope and unknown actual
wetting. The longitudinal distinguishes source basin heads, the old low-port
boundary and the new high-route profile/settled boundary. The plan shows the
610 mm inflated standing envelope and route against support and service
reservations; the projected wet footprint is explicitly not a walking-level
water surface. Short labels, leaders and a coordinate key now occupy reserved
margins; below-deck supports are unfilled dashed outlines. The earlier cramped
beam/pier labels are withdrawn. This is an engineering review drawing; no
owner print approval is implied.

The final presentation continuation was independently compared with the
preceding renderer `3666ee015397d3d2353fb9221238e98c25871856`. All four ordinary
bundles were rerun after rebinding. For each result, outside the three
observation drawings, the exhaustive difference is exactly eight identity
leaves: `observation.method.rendererGitBlob`, five existing native-section
primitive `bindingDigest`/`caseDigest` metadata leaves, and the result's own
`source.bindingDigest` and `source.caseDigest`. The nominal plans differ only
in the renderer identity and resulting RWT discipline-binding digest. Every
model coordinate, hydraulic schedule, containment value, optical/approach
result, diagnostic, status and qualification remains exact. All twelve
observation scenes still have unique IDs. The section and plan presentation
change; the longitudinal SVG remains byte-identical. No geometric stress
test was repeated for this presentation-only continuation.
Replacing the final saved renderer binding with its real predecessor identity
`3666ee015397d3d2353fb9221238e98c25871856` was also independently executed and
rejected with `Stale engineering source`.

## Remaining decisions and holds

1. Supply the same-datum receiver-to-house flood-path section identifying every
   connected susceptible entry by stable ID, XYZ and adverse tolerance. Rank
   only connected harmful entries. A door centre, ordinary drain invert or
   court threshold from another event cannot substitute.
2. Demonstrate the actual ordinary and blocked event through the raised
   profile and settled endpoint. Check reliable visible wetting against normal
   rainfall, splash, deposits and tailwater before crediting detection.
3. Resolve complete guard/support/foundation volumes, ratings, reactions,
   movement and erosion without occupying the view, wet corridor, approach or
   goods territory. The current spatial reservations are not member selections.
4. Keep actual site disposal, common flood and low-ground access separate from
   this bounded upper-deck observation comparison.

The proposed arrangement can be compared and rejected or advanced before a
plot is selected. None of these digital findings is drainage approval,
physical-event evidence or construction admission.

## Ground interface continuation: independent source audit

Starting published candidate `d79b25435f457e1f43a445f19710333b0cd17841`.
The earlier optical review remains valid; this continuation tests the actual
catch/chute interfaces and nominal rim alternatives without authoring a new
receiver connection or first-harm threshold.
The earlier final CLI/drawing identities describe that published checkpoint;
the following continuation records the new method and additional result.

The source chain was independently read and checked: MAT
`upper-access-renewal.json` blob `213e122e6c9244d82178feee836cf04ed27fef0d`
owns `preferredJoint.capture`; it is imported exactly into HAD
`water-replan.json` blob `089f0dac2f2e89272dc2ea85a10c2208f2fd797d`, whose
`renewal.maintenanceCatchDrain` and passage limit are consumed by the existing
RWT event. The main receiving interface remains blob
`847eecc74b95fc189dab3f45e02f54cdb41c6d29`. MAT and HAD capture objects are
deep-equal; the world-coordinate drain inlet/outlet reproduce their authored
values. The earlier generator-local−1250 maintenance default is superseded
by the MAT import's actual−1300 receiving limit.

There is a second, source-derived interface at the west basin boundary.
The catch pipe runs from `(10250,6900,-1125)` to `(13500,6900,-1175)`.
At the existing west boundary X12500, linear interpolation gives
invert−1159.615385. The source's 3 mm pipe wall puts the outer bottom at
−1162.615385; its additional 10 mm support reservation reaches−1172.615385.
No wall thickness, collar or installed tolerance is specified.

| Trial lowest rim | Nominal ascending level order | Catch support reservation above west rim |
| --- | --- | ---: |
| Existing−1175 | Chute lip−1200, then catch outlet/rim nominal tie−1175 | 2.384615 mm |
| Higher−1150 | Chute lip−1200, catch outlet−1175, rim−1150 | **−22.615385 mm** |
| Low−1300 | Rim−1300, chute lip−1200, catch outlet−1175 | 127.384615 mm |

Thus raising a rim can introduce a potential pipe/support interface conflict
even while improving the three-rim level comparison. This is a boundary-plane
reservation comparison; it does not invent a wall solid, a leak path or first
harm. The low rim cannot be credited with retaining the declared−1250 fault
pool. Unequal or unknown rim levels must be treated separately rather than
retaining this illustrative common-rim ordering.

The catch outlet lies inside the main basin rectangle **in plan**. That does
not locate its purported distinct receiver or establish hydraulic connection.
Only under an explicit shared-pool hypothesis does the main declared fault
level−1250 exceed the catch receiver's−1300 requirement by 50 mm. The actual
shared/distinct state, installed tolerances and first harmful fabric remain
unknown. Neither the observation's 5 mm tolerance nor a saved rim comparison
allowance can substitute for those missing interface tolerances.

The actual source geometry also contains a stronger, independent collision.
MAT's `upper-access-renewal.py` uses linear pipe-invert interpolation and a
pipe crown at `invert + OD − wall`. At Y6900, the catch outer envelope is
therefore bounded by `invert−3` and `invert+77`. The main chute's authored
continuous bed falls from `(12250,-852.941176)` to `(12750,-1200)`.
Solving those lines independently gives:

| Intersection with the uncut chute bed | X | Z |
| --- | ---: | ---: |
| Catch pipe outer top | 12582.720000 | −1083.888000 |
| Catch pipe outer bottom | 12700.586667 | −1165.701333 |

The 117.866667 mm interval lies wholly inside the chute's authored length.
The pipe's Y6860–6940 envelope lies inside its 600 mm clear width. Even the
zero-thickness wet-bed line crosses the pipe envelope; the source's 1.5 mm
sheet budget cannot remove that conflict. This rejects the represented
unchanged joint arrangement. It does not assume an undocumented sheet hole,
pipe bend, shared receiver or first harmful entry. Any subsequent reroute or
opening must be authored in its owning source before a new fit claim.

Independent direct probes of the new helper reproduced the current, higher
and low-rim rows above. Its four contacts match the independent algebra. The
actual pipe-wall bands are X12582.720–12587.140 (upper wall) and
X12696.166667–12700.586667 (lower wall); the intervening bore is hollow and
is not incorrectly counted as solid pipe. A parallel bed through the upper
wall returns a coincident interval rather than inventing isolated roots. A
parallel bed through the bore reports no wall intersection **in the supported
centre section**, while retaining withheld admission. Moving the whole bed
200 mm upward removes the collision in the synthetic control; no actual
design change or capacity claim is made by that probe.

Additional direct perturbations confirmed:

- Unequal west rim−1225 sorts before the chute lip in the nominal ledger;
  qualified physical order remains false.
- A null west rim and null support depth propagate null crossing reserves
  and an explicit unknown interface; neither is converted to zero.
- The low-rim fault comparison lists all overtopped rims and explicitly
  declines to infer a retained pool.
- Missing or malformed source identities, missing chute bed, reversed X route
  or a non-coincident Y section reject; no historical geometry is substituted.
- Source connection, receiver footprint, partition, interface tolerances and
  actual first harm remain unknown throughout.

### Ordinary reproduction of the new interface result

Frozen helper `b3647bc9bcd3d3d5982aecd41112fe87922cb106` and renderer
`41af15d1b67e638fb7710fea4d0fa5c890d1cbcf` were independently exercised through
the ordinary CLI, sequentially with a 512 MiB heap:

```sh
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/existing.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/higher-rims.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/failure-replay/low-rims.json
node --max-old-space-size=512 --import tsx scripts/compile-current-design.ts --bundle project/rwt/studies/receiving-observation-replay/proposed.json
```

All four exited 0, in 4.764 / 3.747 / 4.364 / 3.939 seconds respectively.
Every result rejects the simultaneous uncut chute/direct catch assembly;
the same four wall-contact roots survive all rim alternatives. Raising the
rim additionally produces the potential pipe/reservation conflict. Lowering
it changes the nominal escalation order and lists the overtopped rims,
without inventing a retained pool.

Each of the eight conditional comparison rows was checked against that
case's actual native hydraulic schedule and event ID. The higher-rim case's
different far-end level recomputes its normal heads; no baseline stage is
copied into it. All interface tolerances stay null; actual connection,
separate receiver footprint/partition and first harm remain unknown. All 24
returned native/observation/interface scenes have unique primitive IDs.

The proposed observation result is byte-for-byte equal as a parsed object
to its preceding reviewed result except for its two implementation bindings.
Its narrow full-lip optical/approach comparison still passes, while warning
before harm and whole-route admission remain withheld. That local visibility
result does not cure the separately rejected receiving assembly.

Independent adapter probes removed or falsified the bound HAD and RWT source
identities; all four reject rather than reading an unbound fallback. Replacing
either saved implementation identity with its actual pre-continuation value
also rejects with `Stale engineering source`.

The new `receiving-known-ground-interfaces.svg` was independently regenerated
in memory from the proposed ordinary bundle and byte-compared with the
source writer's saved output. Its SHA256 is
`25b5862719942e5a247e264dbbe612712de8e386b91559a6ad39a5488604cdce`.
It has 112 unique primitives. Raster inspection confirms the Y6900/Z0
section, actual plan-point positions, unlocated distinct-receiver warning,
eight conditional event rows, nominal-only order and unknown tolerances.
The clash detail is explicitly 1:2 within a 1:25 context, keeps the pipe bore
hollow and labels the two real pipe-wall intervals; it invents neither a
sheet opening nor a replacement route. Its source keys match the same
HAD/RWT/native identities used by the diagnostic. The prior three observation
SVGs also remain byte-identical when rendered from this new ordinary bundle.

**Continuation verdict:** accept the new source-bound rejection and diagnostic
as an internally verified pre-site result. Reject any use of the known
interfaces as a qualified first-harm ledger or of the narrow optical pass as
acceptance of the current receiving assembly. The next actual design change
must separate the pipe and chute or author a genuine crossing, then locate
the catch receiver and its retaining join; the source does not yet do so.
