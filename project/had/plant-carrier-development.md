# Plant pipe carriers: a conditional finite successor

Develop the eight-station map below as the next **prospective carrier detail**. It removes the large free tails in the stated linear comparison without using the wet pan, ceiling finish or apparatus ports as anchors. It does not select the receivers or replace the [rejected three-guide control](plant-branch-support-study.md). The [drawing](studies/inlet-plant-carriers.svg) and [receipt](studies/inlet-plant-carriers.results.json) show one new authored metalwork comparison, not an installed arrangement.

| Station | Pipe point XYZ, mm | Restrained translations | Carrier |
|---|---|---|---|
| F |11360,3975,1750|XYZ|Shared high wall rail|
| G |11360,3975,2000|XY; Z slide|Same rail|
| H |11100,3975,2260|YZ; X slide|Short east-pier cantilever|
| I |11510,3975,1000|YZ; X slide|Rail extending down from F/G; no low backing bolt|
| S |10450,3975,2260|YZ; X slide|Braced upper-store hanger|
| L |10210,3950,700|XY; Z slide|Offset carrier with removable lower post|
| C |11360,4860,2945|XZ; Y slide|Braced carrier before the outer tree bend|
| T |10550,5000,2945|YZ; X slide|Braced carrier near the tree cut|

Every pipe rotation remains free. C is derived from the **actual factory fitting box**, not clamped onto its elbow. Its90.516661mm axial reservation plus20mm collar half-width,20mm independent position loss and5mm clear target requires135.516661mm; the method rounds outward to140mm, leaving9.483339mm after the position loss. A125mm station would fail that stated comparison.

## Real geometry, explicit reference restraints

The fresh source supplies the Plant wall core3630–3770mm, finished room face3797mm, valve/fitting/pipe bodies, actual mainboard, cylinder and cargo paths. F/G/I share one rail; all its wall attachments remain high. A proposed40mm square post atY3844 fits between the wall and valve envelope with7/7.5mm after the retained20mm combined position loss. H remains on the solid east pier. Core fixing locations require local finish relief; the lining carries no frame load.

The overhead receiving geometry is the **occupied, unadopted RC200 reference**, top3370/soffit3170mm. Actual head footprints must lie within its source east-strip field. These coordinates supply neither RC anchor resistance nor floor stiffness. The optional steel/precast case needs a separate actual unit/receiver and datum; its nominal plank level cannot be substituted as a rated anchor surface.

S/C/T use paired braces, rather than giving an unbraced axial rod lateral stiffness. L is offset west/south of the drop, with its bracing above the vessel and a1300mm lower post released atZ2000. A rod placed directly above the low guide would coincide with the vertical pipe. The lower post and arm obstruct cylinder cargo: they **must be removed after the two removable pipe connections are captured/released and before goods transit**. The retained upper carrier clears the cylinder vertically and buffer in plan in this necessary envelope screen. Its bolted release, tooling and capture still need actual joint/handling proof.

The explicit [choice](studies/inlet-plant-carrier-choice.json) owns section sizes, plates, spacing, release height, clear target and stations. The drawing shows proposed member centrelines/widths and plate envelopes. It is not a manufactured collar, weld or anchor detail.

## Coupled calculation

The [native comparison](studies/plant_carrier_comparison.py) uses the existing `FrameModel` for both steel carrier flexibility and the condensed copper network. Seventeen selected translational receiver responses include the coupled F/G/I rail. Their flexibility matrix is inverted with the existing dense factor; positive Cholesky rank-one modes assemble its stiffness into the same pipe solve. Receiver gravity offsets and actual physical load arms are retained. No extra pipe rotation is fixed.

The steel law is the existing bare-stainless receiver reference E200000MPa/density8000kg/m³ and the authored shared-frame Poisson ratio0.3. Posts40×40×3 and braces20×20×2 use sharp-corner section geometry, thin-wall torsion and a declared half-area/two-wall shear reference. The **38.373869kg known RHS/plate stock** includes actual plate centroids and opposed backing plates once. Gross stock lengths are reference quantities; collars, anchors/bolts, weld stock, actual shop cuts and thermal closures remain incomplete. The original39.717499kg tube/valve reference remains separate and is included in the coupled gravity load.

For combined gravity, uniform9.2bar pressure pattern and uniform+40K copper, with steel temperature change0 and rigid reference attachment planes:

| Terminal comparison | Continuous translation upper bound, mm | Fixed-bore radial margin, mm |
|---|---:|---:|
| Free |2.158|+2.167|
| Translations fixed |2.623|+2.156|
| All six movements fixed |2.787|+2.202|

These are explicit comparison laws, not actual apparatus restraints or proven installed bounds. The unchanged10⁻⁷N/Nm whole-wrench and10⁻⁷N/Nmm free-node limits apply; selected carrier/pipe translations must agree within10⁻⁷mm. Original chord recovery and conservative Bernstein bounds remain in use. The ordinary finite receiver changes the result; it is not an inherited infinite restraint.

The geometry screen finds no **non-interface** body conflict below5mm after20mm position loss; its closest conservative reserve is about5.910mm beside the cylinder. Local collar/insulation bands, finish relief and tool-to-mount interfaces remain explicitly unqualified. Positive nominal geometry does not qualify operating deformation, contact/grip, heat flow, fire/material constituents, anchor groups or release handling.

## Finite carrier thermal continuation — 30 November 2026

The same source-bound carrier now calculates gravity, pressure and uniform copper temperature separately, then recombines them. The prior uniform combined motion and fixed-bore margins above are unchanged. Every physical steel member and plate retains its gravity in the gravity family alone; a thermal influence does not inherit steel selfweight or the valve load.

Each of the **202 represented copper chords** independently varies between −40 and +40 K in the authored comparison, with steel temperature and reference attachment movements held at zero. A unit-temperature solve for every chord gives exact linear component bounds at the selected collar DOFs and constrained terminal cuts. These are separate maxima: no simultaneous vector formed from all component maxima is an actual load state. The 30 November continuation did not compute anchor-group thermal envelopes, steel expansion or actual hot/cold operating combinations. The 2 December extension below computes reference attachment component envelopes; actual attachment resistance and operating acceptance remain separate.

| Terminal law | Governing collar component | Independent signed chord thermal bound, N | Same component under uniform +40 K, N |
| --- | --- | ---: | ---: |
| Free | F vertical | 69.070 | −24.681 |
| Translations fixed | C horizontal X | 203.459 | 169.269 |
| All six movements fixed | F vertical | 207.025 | 106.246 |

For each terminal law the producer actually replays the sign pattern attaining its largest collar bound. A second full solve adds gravity and pressure to that same pattern, recovers every original tube chord and the source-wall cut, and checks carrier compatibility and both pipe/full-system wrench closure. Those three sampled adverse combined cases have continuous translation bounds 2.092 / 2.163 / 1.731 mm and fixed-bore margins +2.201 / +2.319 / +2.210 mm. They are force-governing witnesses, **not a worst-case displacement or clearance envelope**. No thermal clearance pass or installed acceptance follows.

The request still takes the current branch geometry and finite authored carrier/stock laws, rather than importing the rejected rigid three-guide envelope. Changing the steel stiffness or density genuinely reruns these coupled families and influences. The ordinary driver and deterministic receipt retain source/method fingerprints. The optional saved-house/public-stage integration below now consumes those same mechanics; receiver and installed acceptance remain outstanding.

## Reference anchor-core thermal envelope — 2 December 2026

The same saved carrier now propagates each of the **202 independent copper-chord
unit-temperature influences to every reference attachment**. The carrier's
existing 17 unit contact-load solves supply its anchor reaction transfer as well
as its flexibility. No repeated house coordinates or second stiffness model are
introduced. Each thermal influence contains zero steel selfweight and zero
pressure; the separately solved gravity/pressure actions shift each thermal
component interval afterwards.

| Terminal law | Governing reference force component | Signed thermal bound, N | Governing reference moment component | Signed thermal bound, Nm | Uniform +40 K at that moment, Nm |
| --- | --- | ---: | --- | ---: | ---: |
| Free | H wall, Z | 57.349 | H wall, X | 15.771 | −15.764 |
| Translations fixed | C positive head, Z | 276.580 | H wall, X | 40.267 | +9.082 |
| All six fixed | C positive head, Z | 278.183 | H wall, X | 45.604 | +13.506 |

For a scalar component with chord influences `a_i`, the thermal range is
`±40 × sum(abs(a_i))`. The full result retains all six component bounds and
reference points for every attachment, plus each component's gravity/pressure
baseline and shifted minimum/maximum. These component intervals **are not one
simultaneous six-component wrench**. Force and moment have separate units and
separate governing sign patterns; no mixed force/moment maximum is used.

Reaction signs are **receiver-on-carrier** at the stated core reference. The
carrier-on-receiver demand has the opposite sign at the same point. The existing
frame solver returns forces in kN and moments in kNmm: forces multiply by 1000 to
become N, while kNmm already equals Nm. Wall reaction moments are shifted from
the actual face restraint to the core mid-plane with a metre-based `r × F` arm.
Floor head reactions retain their own actual reference points. The output is a
reference-restraint demand, not a bolt-group, plate or masonry capacity.

All attachment-component transfers are independently checked against the
existing full uniform-temperature solve; the largest residual is below
`2.1 × 10⁻¹¹ N/Nm` on this source. For each terminal law the governing force
and governing moment patterns are each replayed through the full carrier/pipe
solve, first thermally and then with gravity and pressure. The attained
components, receiver compatibility and full force/moment closure must satisfy
the unchanged `10⁻⁷` numerical limits. Existing uniform movement, fixed-bore
margin, stock, floor/room and geometry controls remain unchanged.

Independent tests reconstruct the core-arm conversion directly from raw anchor
reactions, check every uniform component against its interval, and verify each
loaded attaining state at its own actual reference. A half-temperature edit
halves every thermal bound while gravity/pressure reactions remain unchanged;
zero temperature removes thermal bounds without removing gravity, and negative
excursions reject. The saved section edit also changes the reference anchor
bounds through the same public/compiler path.

This completes the **reference anchor-core copper thermal component
computation** only. The receiver remains the explicitly unadopted occupied RC
reference. Actual attachment stiffness/movement, anchors/collars/welds/plates,
steel temperature, guide friction/seizure, apparatus laws, deformed operating
clearances and loaded release remain unqualified. No material, actual anchor
resistance, house-load, installed or owner acceptance is inferred. The returned
`anchorEnvelopeComputed` is true alongside
`anchorEnvelopeIsReferenceRestraintOnly`; installed and operating acceptance
remain false. HAD-INLET-RESOLUTION remains open.

## G vertical-slide seizure — adverse reference, 2 December 2026

A separate **`had-plant-carrier-choice/2`** adds the explicit law
`referenceGuideLaw: G-Z-seized`. The existing G pipe/collar point couples Z to
the **same finite carrier** as well as X/Y. It is not fixed to space. No member,
plate, anchor position, mass, pipe/valve body or source pressure/temperature is
changed. Version 1 keeps its exact field set and default sliding G law; no
saved document silently gains a seizure. The same complete-choice edit,
ordinary CLI/batch compiler and revision-bound API recompute the adverse case.

| Terminal law | Sliding maximum collar thermal bound, N | G-seized maximum collar thermal bound, N | G-seized reference anchor force bound, N | G-seized reference anchor moment bound, Nm | Uniform G-seized fixed-bore margin, mm |
| --- | ---: | ---: | ---: | ---: | ---: |
| Free | 69.070 | 1243.852 | 1068.239 | 66.518 | +2.044 |
| Translations fixed | 203.459 | 1327.471 | 1106.146 | 70.470 | +2.042 |
| All six fixed | 207.025 | 1332.580 | 1102.139 | 71.424 | +2.110 |

The maximum reference thermal force moves to **wall G, vertical**; the maximum
moment moves to **wall F, X**. These forces and moments have separate attaining
chord-temperature patterns. The retained 38.373869 kg carrier stock and nominal
body/cargo checks are unchanged, while reactions and deformations—including
those under unchanged gravity/pressure **source loads**—correctly recompute for
the different support law. Reusing sliding reactions would erase the defect.

The same full thermal and gravity/pressure-plus-thermal witnesses are replayed
with six-wrench closure and finite carrier compatibility. Their actual source
cut motions recompute each fixed-bore radial reserve. The uniform combined
whole-route translation bounds are 2.174 / 2.510 / 2.761 mm; the three sampled
loaded force-governing witnesses per terminal law retain positive fixed-bore
margins of at least +2.044 / +2.044 / +2.164 mm respectively. Those sampled
margins are **not worst-case independent-temperature displacement envelopes**,
and nominal carrier/body fit is not a deformed operating-clearance pass.

The [adverse receipt](studies/inlet-plant-G-seizure.results.json) is generated
beside the sliding control by the same existing producer. Its explicit choice,
source/method identities and computed 18 guide DOFs distinguish it from the
17-DOF sliding control. Missing/unknown guide laws, adding the new field to
version 1, stale mechanics and a source G guide that no longer slides in Z
reject. Save/load, atomic edit/undo, stale replies and actual public CLI/API
parity preserve the same house and inlet inputs.

This is a **locked-translation adverse reference**, not a measured friction,
slip-force, actual seized component, anchor resistance or failure probability.
The sharp demand increase means the free slide must not be treated as a harmless
modelling convenience: actual guide travel, restraint and seizure consequences
still need resolution before a carrier/receiver is adopted. No capacity,
material, installed or owner acceptance follows. HAD-INLET-RESOLUTION remains
open; steel thermal movement and actual receiver/operating/release duties remain.

## Conditional G through-plate component — 2 December 2026

An explicit **`had-plant-carrier-choice/3`** retains the same version2 seized
finite-carrier reference and drives a separate G wall-component comparison. Its
[complete choice](studies/inlet-plant-G-wall-joint-choice.json),
[drawing](studies/inlet-plant-G-wall-joint.svg) and
[receipt](studies/inlet-plant-G-wall-joint.results.json) develop a construction
candidate; they do not replace the source carrier's rigid receiver reference.
Version1/default and version2 numerical cases remain controls. No saved house
silently enables the new component.

The candidate keeps the actual150×150×8mm opposed G plates and uses four
rear-operated M16 reference bolts at100×100mm centres through20mm wall bores.
Front26×26×18mm captive/tapped-block envelopes avoid a Plant-side socket path
through the jacketed pipe corridor. Actual solid-pier reserves after the source
setting loss are355/455mm; plate-hole edge ligaments after2mm local loss are13mm.
The proposed200mm rear bolt withdrawal leaves13mm length reserve; its backing
access aperture leaves5mm. The source mainboard and other known bodies are
checked, but full opposite-room human/tool approach, head/thread/weld design,
lining-panel removal and temporary capture are not qualified.

A40mm-long split bare-pipe collar has22.5mm outer radius and28.6mm bore, derived
from the retained28.1mm maximum pipe diameter plus0.25mm radial fit target.
An explicit96mm removed jacket/insulation band leaves1mm beyond the stated
setting/manufacturing/5mm end targets;90mm fails by2mm. Nominal field-adjusted
half-collar withdrawal sweeps retain5.5mm conservative clearance at the existing
G clamp toe. Collar screws/lugs, the toe-to-collar connection, actual alignment,
insulation restoration, XY contact and free-Z sliding/grip remain unresolved.
The whole rail's removal is not proved by these local withdrawal checks.

The same existing frame/contact solver derives finite free-tip cantilever
translation laws for the actual168mm reference bolt grip. Four shear springs,
tension-only axial bolt springs and four compression-only wall-contact samples
act between rigid front/rear references. The authored normal foundation
`1 N/mm³` is **an unqualified numerical reference**, not masonry stiffness or
capacity. No shaft bearing or preload friction is credited. Original rear-plate
gravity is relocated to its own rear point once;1.905455kg additional wall
hardware is applied in this component, with0.304500kg collar stock reported
separately. No mass or joint stiffness is silently fed back to the carrier.

For each terminal law, actual simultaneous loaded uniform, collar-force,
anchor-force and anchor-moment witnesses supply12 G core wrenches. The component
reverses the receiver-on-carrier sign and retains the actual reference arm; it
never assembles a fictitious wrench from six independent component maxima.
Whole-wrench closure is below`10⁻⁷ N/Nm`. The hybrid elastic stress reference
uses the [M16 stress area157mm²](https://www.bossard.com/-/media/bossard-group/website/documents/technical-resources/en/f-004-en.pdf)
and an independently authored13mm flexure diameter. Its peak is263.16MPa
against an [A4-70 material proof reference450MPa](https://bssa.org.uk/bssa_articles/stainless-steel-fasteners-2/).
This is neither a guaranteed actual-fastener stress bound nor a design
resistance. [316L plate/collar density8030kg/m³](https://www.atimaterials.com/Products/Pages/ati-316l.aspx)
is a manufacturer material reference, not an accepted supply/certificate.

The component's front-reference translation reaches1.886mm. Consequently the
old carrier's positive bore margins cannot be inherited as a pass for this
hardware. Nonlinear contact-state changes also prevent silently inheriting the
old linear independent-temperature bounds. Full coupled pipe/carrier/joint
motion, steel temperature, actual plates/heads/threads/welds/backing/masonry,
collar contact and operating/release acceptance remain explicit next gates.
The result computes a conditional component only; every physical qualification
and installed-acceptance flag remains false.

The initial draft was lost with its executor. Seven complete source/input/test
files were retained in partial recovery8285a00b; the missing pure validator and
the saved integration tests here were authored anew after recovery. Independent
native controls now check the finite cantilever and distributed-gravity formula,
tension/compression signs, no-foundation mechanism refusal and all12 source
states. Ordinary saved complete-choice/API/CLI/edit/undo/stale tests and adverse
source geometry are required alongside the normal producer and source audit.

## Controls and remaining work

Independent controls close gravity about its original tube/member/plate centroids, vary finite steel stiffness and density, reject absent floor receivers and unbraced-rod lateral credit, and retain the permanent-low-post cargo failure and a displaced carrier/cylinder clash. Stale mechanics/method fingerprints reject. The three-guide study's large free-tail and negative inlet margin remain executable.

Reproduce:

```sh
node --import tsx --test compiler/reference-house/current-design-inlet-plant-carriers.test.ts
node --import tsx project/had/studies/inlet-plant-carriers.ts --check
```

Before adoption, draw/qualify actual collars and insulation interfaces, welds/bolts and plate/anchor groups, finite wall/floor movement, sliding/friction/seizure laws, apparatus port laws and cold release/capture. The independent signed copper-chord collar/terminal force comparison above now uses **this finite carrier**. The reference anchor-core component envelope is now computed above. Complete actual receiver movement/resistance, guide seizure, steel thermal movement and operating combinations; the former three-guide thermal envelope cannot be inherited. Separate local design work from actual procurement/physical admission. Keep all existing water, material, backfeed, hydraulic and whole-room obligations visible.

This remains an unadopted development comparison with source/method fingerprints. It changes no active house action or installed acceptance. The optional saved-stage admission below removes the former local-driver integration debt. Reference design — not released for construction.


## Shared saved-model and public compile — 1 December 2026

The optional **`plantCarrier`** engineering stage now owns a complete, serialisable
`had-plant-carrier-choice/1` beside the same document's explicit
`inletSourceEnvelope` stage. The [choice admission](../../compiler/reference-house/current-design/inlet-plant-carrier-choice.ts)
rejects unknown/derived fields, missing dimensions, unbraced lateral credit,
insufficient collar width and a weakened clearance target. No default house
compile silently executes or adopts these carriers.

The [shared current-source adapter](../../compiler/reference-house/current-design/inlet-plant-carrier.ts)
authenticates the authored support/carrier choices, actual receiver-floor fields,
native methods and current occupied source. It recomputes the **same saved inlet
request** before deriving its current branch, actual valve/pipe/fitting/goods
bodies, receiver wall and reference floor. A generated carrier or branch receipt
is not accepted as a current input. The existing local producer is now a thin
consumer of that same request and solver; it no longer owns a competing method.

Read an explicit review document through the public CLI:

```sh
node --import tsx scripts/compile-current-design.ts --read-georgian-source > /tmp/current-house.json
node --import tsx scripts/compile-current-design.ts --read-plant-carrier /tmp/current-house.json > /tmp/plant-carrier.json
node --import tsx scripts/compile-current-design.ts --bundle /tmp/plant-carrier.json > /tmp/plant-carrier-result.json
```

The ordinary compiler, saved document, batch producer and revision-bound browser
API return the same native result and review SVG. The browser transport adds no
solver or alternative design authority; this package does not add speculative
controls. A stable `HAD/plant-pipe-carriers` atomic replacement operation admits
the complete coupled choice, retains undo and rejects stale revisions/replies.
A saved carrier section edit recomputes its stock, coupled flexibility,
thermal families, geometry and result identity, while the inlet duty, branch,
nominal plans and water event remain unchanged controls. The manifest records
`inletSourceEnvelope` and any saved ground/profile as dependencies. The carrier
cannot be executed as a saved stage without that same inlet stage. Stale
source/method bindings reject before the native solve.

The nominal physical results above are unchanged. The geometry still contains
17 explicitly unqualified local interfaces and the lower carrier still requires
capture/release before cargo transit. A low release-joint perturbation restores
its cylinder/tool conflict; no previous clearance pass transfers. The successful40mm RHS wall3→3.5mm edit changes actual mass and stiffness
while retaining its outer body. A45mm outer-section trial, even with a widened
collar, rejects because it cannot fit the actual wall/valve corridor. No extra
space or relaxed allowance is invented. The native solver and its202-chord
thermal mechanics are unchanged by this migration.

**Receiver boundary:** the returned evidence remains
`unadopted-RC-receiver-comparison`, in **occupied local FFL coordinates** with any
saved ground translation separately identified. The current occupied RC floor
reference is not a steel/precast receiver, an adopted higher-floor geometry,
an anchor rating or an actual floor movement law. The complete engineering
bundle emits `PLANT_CARRIER_RECEIVER_NOT_ADOPTED` and retains installed acceptance
and native house-load adoption as false. Optional structural stages cannot turn
this reference into a selected support merely by sharing one file.

Changed inputs are the optional complete carrier choice and its current source
bindings; changed methods are source admission, orchestration and adapters.
Downstream consumers are the saved engineering manifest, public CLI, browser API,
local receipt and review SVG. Remaining computational work is the actual
wall/floor receiver and movement law, guide
friction/seizure, steel temperature, operating/deformed clearances and loaded
cold-capture sequence. Actual products, material admission, physical trial and
owner acceptance retain their existing separate routes. HAD-INLET-RESOLUTION
remains open.

## Finite G joint feedback across the loaded reference samples

The separate `had-plant-carrier-choice/4` explicitly replaces the version 3
component comparison with a coupled calculation. It accepts the same authored
joint dimensions and unqualified normal-foundation law. Version 1 remains the
default; version 2 remains the rigid seized reference; version 3 retains its
standalone wall-joint component. No saved stage is changed by default.

The current compiler rebuilds the version 2 carrier from the same saved inlet,
solves its reference, then derives the actual G geometry and materials for the
coupled comparison. A failed joint geometry test stops the comparison. Geometry,
physical results and claimed approval are not accepted on the saved input. The
native handoff checks the exact transfer bytes and the complete previously
validated source-method manifest. The old frozen replay fixture is not an input.

The coupled calculation retains 18 carrier guide translations and six G joint
motions, including finite rod and unilateral normal-contact feedback. It applies
known added hardware and collar gravity once, and relocates the existing rear
plate gravity to its actual wall point once. The zero-added-mass rigid-G control
must reproduce all twelve original loaded sample states before the finite replay
is attempted. A failed finite state remains unsupported, never a pass. Body,
force/moment and compatible motion checks are retained for computed samples.

The pipe bore margin changes in the free-terminal uniform sample (approximately
2.0444 mm rigid, 2.0128 mm coupled). These are results at twelve actual sampled
temperature states, not extrema of the finite joint. In a version 4 result the
top-level cases are the explicitly labelled **rigid reference**;
`coupledGReplays` carries the finite samples separately and does not inherit
the rigid model's linear independent-temperature envelope. None of these
results qualifies actual fasteners, fabrication, receiver, pipe grip, full
operating range, cold release or installation. HAD-INLET-RESOLUTION stays open.

To replay the comparison through the saved-document CLI above, take the ordinary
`stages.plantCarrier.choice`, set its schema to `had-plant-carrier-choice/4`,
add `referenceGuideLaw: "G-Z-seized"` and set `wallJoint` to the explicit
[authored joint choice](studies/inlet-plant-G-wall-joint-choice.json). Use that
same complete choice for the atomic editor replacement operation. The regression
suite verifies changed support law, saved/API/CLI parity and undo, plus refusal of
stale or altered handoffs and missing method entries.
