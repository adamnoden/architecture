# Plant branch: three-point support comparison

Use the three-point comparison to develop the Plant branch’s support layout, with the F/G/H core reacting to the **solid east pier of the actual Plant intermediate wall**. The three points alone do not establish a serviceable independently supported route. F fixes translations; G guides horizontally and slides vertically; H guides vertically/laterally and slides along the horizontal store leg. All pipe rotations remain free. Additional tail retention and full deformed-route recovery are required before selecting the complete support detail. This is not an accepted installation or a complete Plant arrangement.

The house decision improved here is whether the connected route has a mechanically coherent support direction without using the removable service infill, catchment pan or suspended floor as an assumed anchor. The comparison establishes stability rather than independent tail serviceability. It also establishes that ordinary one-way gravity seats are insufficient: different endpoint restraints reverse some vertical forces. Use captive collars and a positive F hold-down; develop sliding travel and low-friction metal interfaces explicitly. No collar, bracket, anchor or masonry resistance is qualified by this calculation.

## Source and method

The owning [driver](studies/inlet-plant-supports.ts) recomputes the current public inlet source-envelope case, obtains its current connected Plant branch and reads the same bound occupied wall model. The [authored choice](studies/inlet-plant-support-inputs.json) locates supports by path and axis station, rather than copying resolved XYZ. The [pure request adapter](studies/inlet-plant-support-input.ts) derives actual valve ports, terminal cuts, pipe section, pressure and source stock. It rejects absent/ambiguous stations and receivers within the actual wall opening. Its receiver point is the actual wall/core axis at each pipe station; the current 275 mm arm is derived, not a selected bracket body.

The [pure route kernel](studies/tube_route_condensation.py) integrates every source chord's axial, bending and torsional flexibility with exact straight-chord virtual work. It retains all formed removable-route chords and their distributed mass. Degree-two chains condense into seven members and eight retained nodes; inserting three support stations gives 197 represented chords. The [graph adapter](studies/inlet_plant_supports.py) uses the existing shared FrameModel assembler/solver. No old concrete floor, material fixture, historical pipe reaction or artificial straight-line replacement enters this solve.

Nominal tube stiffness uses 28 × 1.2 mm copper, E = 117,200 MPa, Poisson ratio 0.34 and the existing source expansion coefficient 17 × 10⁻⁶/K. These are comparative laws, with the existing R250 product/certificate qualification still open. Real fixed elbows, tee and valve are ideal rigid joints; fitting compliance, formed-pipe ovality, stress intensification, hoop/Poisson coupling and actual component ratings are excluded. This is a linear small-displacement comparison, not an accepted pipe stress analysis.

The gravity scope is explicit: each source path's adverse straight-stock line density is integrated over its actual represented centreline, plus the known 6 kg reference valve at its reference axis. This represents **39.717499 kg**. The independent existing virtual-corner straight-stock-plus-valve ledger remains **39.865409 kg**; neither is complete installed mass. Fittings, terminal wrapper, brackets, anchors and actual valve centroid remain unresolved. The existing gravity ledger is unchanged.

## Compared forces

The [generated receipt](studies/inlet-plant-supports.results.json) contains gravity, pressure, uniform temperature, prescribed endpoint movements and their combined state separately. The table gives **support on pipe** forces for gravity + 9.2 bar source-pressure comparison + uniform +40 K, with zero prescribed endpoint movement. Positive Z acts upward. Reactions at independently constrained endpoint cuts are retained in the receipt.

| Endpoint law | F: X / Y / Z, N | G: X / Y / Z, N | H: X / Y / Z, N |
|---|---:|---:|---:|
| All three ends free | 60.21 / 259.48 / −181.19 | −60.21 / −259.48 / 0 | 0 / 0 / 570.82 |
| End translations fixed; rotations free | 37.61 / 78.42 / 328.93 | −51.85 / −58.53 / 0 | 0 / −1.78 / −109.19 |
| All six end movements fixed | 22.56 / −6.19 / 256.17 | −23.65 / 21.50 / 0 | 0 / −0.43 / −64.97 |

These endpoint laws are three explicit comparisons, **not proven upper/lower bounds on the installed network**. Actual source, store and cold-tree stiffness/movement must replace them before adopting reactions. The receipt also computes independent signed chord-temperature component bounds. Each bound allows its own adverse temperature pattern; the six maxima are not one simultaneous wrench or a manufactured design combination.

Pipe-on-receiver force reverses the table sign. Receiver moments include the actual pipe-to-core arm exactly once. The free-end H action gives about 157 Nm at the core reference, despite zero rotational restraint at the pipe point. The real bracket geometry, attachment planes, local eccentricities and masonry/load path remain to be designed.

Pressure is represented by current pA = **490.711834 N** at actual chord end/tangent cuts. The receipt distinguishes loaded-model end actions, which subtract all applied equivalents, from nominal tube-wall cuts, which restore the physical endpoint pressure completion. Port moments are transferred from the valve master to its actual ports. Wall cuts cannot replace loaded-model joint equilibrium; neither convention is an accepted component-port load rating. No flow momentum, valve-state transient or full connected pressure network is qualified.

## Displacement development hold

An additional instrumented local replay, before execution-environment loss on29 November2026, exposed about **135.29 mm** maximum retained-node translation under gravity with free terminal cuts; the combined free state reached about **135.89 mm**, including approximately133.08 mm downward tree-end displacement. The store tail also moves substantially. These findings reject treating the three-point core alone as the finished independently supported route. Force equilibrium would have concealed this failure.

The instrumented fixedXYZ/fixed6 combined retained-node maxima were approximately0.983/0.381 mm. Neither is a full-route clearance result: the condensed member interiors are absent, and actual apparatus/end restraints remain unqualified. The free-tail state is a linear adverse comparison, not a qualified large-deflection shape. Recover displacement/rotation at every original chord node and the actual inside-entry cut before selecting supports or claiming clearances.

The committed force receipt does not yet export these instrumented movement fields. The additional local export was small, but its regenerated output was not published before the executor became unavailable. On recovery, expose `raw['displacements']` from each native solve, compute retained-node translation norms, regenerate the owning receipt and rerun the controls; do not hand-edit the result or present the small retained-node maxima as member-interior extrema.

The store drop lies over the actual south arch, outside the solid pier. The tree turn is far from the north core. Additional short south-wall guides cannot be invented there: investigate actual upper-floor hangers or independently supported apparatus-side pipework, with the real floor datum/receiver. No ceiling finish or unqualified factory port is a gravity anchor. Candidate guide stations and an entry-motion conflict screen are retained in the linked merged-integration handoff discussion; they have not been computed as an accepted successor.

## Adverse controls and consequence

The source graph must have exactly the actual source/store/tree leaves. Each distinct real valve port must appear once at a raw path end; direct tube attachment to the valve master, missing ports, extra free stubs and an interior point masquerading as an endpoint reject.

Removing either G or H leaves an unrestrained mode and rejects. Seizing G's vertical slide makes the straight F–G segment reach the independent **EAαΔT** axial-force limit, about **8.05 kN** for +40 K. The detail must therefore provide genuine vertical sliding travel; it cannot quietly turn a guide into a second axial clamp. Actual friction, grip, thermal travel, installation tolerance and seizure consequences still need the drawn assembly.

Moving source/store endpoints leaves the separate gravity/pressure/temperature families and temperature influence bounds unchanged; the combined result equals their sum plus the movement family. The free endpoint law ignores prescribed movements, the XYZ law ignores requested rotations, and the six-DOF law applies all six components; the receipt records those effective movements. Shifting only the receiver reference leaves pipe forces unchanged and changes only the independently calculated arm moment.

Current controls pass nine analytical/domain tests and six native graph/integration tests, plus four TypeScript source/adverse tests. Analytical oracles include cantilever bending/torsion, bent-route compliance, uniform gravity/pressure/thermal equivalents, pressure-cut recovery, route reversal and rigid master offsets. Every solved load/influence state must meet the unchanged 10⁻⁷ N/Nm global-wrench and 10⁻⁷ N/Nmm free-equilibrium limits. Current maximum residuals are approximately 1.55 × 10⁻¹¹ and 1.39 × 10⁻⁹ respectively.

Reproduce from the repository root:

```sh
node --import tsx --test compiler/reference-house/current-design-inlet-plant-supports.test.ts
node --import tsx project/had/studies/inlet-plant-supports.ts --check
```

## Next design and integration boundary

Develop the independently supported tails and recover the full deformed route, then draw the core brackets/collars, actual movement releases and renewal sequence against the existing valve, insulation, wall finish, approach and goods transit. Include bracket dead load, lever geometry, attachments and receiver resistance; compare a conventional independent support frame if the wall detail becomes elaborate. Establish actual endpoint mechanical laws and the pressure/thermal operating combinations before selecting installed actions. Retain the full current branch's separate material, containment, backfeed, hydraulic, infill-weathering and renewal holds.

This is a local engineering exploration. It changes no active inlet reaction, accepted house action, saved stage, public compiler case or packet closure. **Before it becomes an active or recurring house dependency**, admit its source-bound authored case, method fingerprints and recomputation through the shared current model and public CLI. That integration debt is also returned in the receipt; a local generated result cannot discharge it.

Reference design — not released for construction. Assumptions and outstanding verification accompany the proposal; internal checks do not constitute external assurance or certification.
