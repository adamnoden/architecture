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

## Controls and remaining work

Independent controls close gravity about its original tube/member/plate centroids, vary finite steel stiffness and density, reject absent floor receivers and unbraced-rod lateral credit, and retain the permanent-low-post cargo failure and a displaced carrier/cylinder clash. Stale mechanics/method fingerprints reject. The three-guide study's large free-tail and negative inlet margin remain executable.

Reproduce:

```sh
node --import tsx --test compiler/reference-house/current-design-inlet-plant-carriers.test.ts
node --import tsx project/had/studies/inlet-plant-carriers.ts --check
```

Before adoption, draw/qualify actual collars and insulation interfaces, welds/bolts and plate/anchor groups, finite wall/floor movement, sliding/friction/seizure laws, apparatus port laws and cold release/capture. Compute independent chord-temperature and other operating combinations for **this finite carrier**; the former three-guide thermal envelope cannot be inherited. Separate local design work from actual procurement/physical admission. Keep all existing water, material, backfeed, hydraulic and whole-room obligations visible.

This is a separate local development case with source/method fingerprints. It changes no active house action, saved stage or public compiler case. Before recurring house use, integrate the authored case and full recomputation into the shared saved model/public CLI. Reference design — not released for construction.
