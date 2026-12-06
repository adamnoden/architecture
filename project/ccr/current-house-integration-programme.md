# Current-house executable model and editor-readiness programme

**Owner direction:** 15 November 2026, [#1539](https://github.com/adamnoden/architecture/issues/1539) and [#1542](https://github.com/adamnoden/architecture/issues/1542). **Contract:** [executable design and editor boundary](../../docs/computational/executable-design-contract.md). Execution authority remains `project/control/nodes/`; no parallel status register is created here.

## Problem and acceptance target

The retained full-system compiler still has a historical Reference House fixture, while the evolved occupied house and many engineering calculations live in specialised generators. Shared drawing/roof primitives, source identities, the current-house compositor and deterministic studies are useful foundations. They are not yet one editable current-house compile path.

Eliminate that split for **all active current-house consumers**. Do not delete historical evidence, rewrite old fixtures, force every algorithm into one language, or require a speculative universal BIM/physics engine. The future browser editor must consume the same versioned design document, semantic edit operations, compiler results and diagnostics as the CLI. The headless contract is required for delivery. The bounded browser application follows the change proof as a separate ADE packet.

A final design-dependent claim still requires actual compatible architecture. Early source/adaptor implementation can represent candidate and unresolved choices without selecting them. This separates useful early integration from the post-TRIAD technical-acceptance gate.

## Delivery sequence and packet contracts

The two owner directions describe overlapping implementation. The eight CCR packets below retain the separate engineering lanes and the final audit against actual selected outputs. ADE owns the browser delivery.

| Delivery scope in #1542 | Canonical packet |
| --- | --- |
| ADE-DESIGN-INPUT | CCR-CURRENT-SOURCE |
| ADE-CURRENT-COMPILE | CCR-CURRENT-COMPILE |
| ADE-PARAMETRIC-SYSTEMS | CCR-STRUCTURE-INTEGRATION, CCR-SERVICES-INTEGRATION and CCR-ASSEMBLY-INTEGRATION |
| ADE-CHANGE-PROPAGATION | CCR-EDIT-CONTRACT and CCR-CHANGE-PROOF |
| ADE-EDIT-REGRESSION | CCR-CHANGE-PROOF, followed by CCR-CURRENT-RELEASE on the final selected source |
| ADE-BROWSER-EDITOR | ADE-BROWSER-EDITOR |

### CCR-CURRENT-SOURCE — early, independent of design convergence

Inventory every active source and consumer, starting with `compiler/reference-house/fixture.ts`, `system-compile.ts`, output contexts, Georgian publication adapters, `project/had/studies/current-house.mjs`, the structural sources and IAS/OAS generators. Classify source authority, variant identity, unit/datum, mutable copies, derived receipts, supported domain and current/historical purpose. An inventory is part of implementation, not its only deliverable.

Implement a versioned serialisable design-document/snapshot resolver over existing authoritative records, with runtime validation, stable component/host IDs and explicit selected/candidate/unresolved states. It may compose discipline modules; it must not invent a competing house. Expose a read-only current snapshot that callers can pass explicitly. Preserve source ownership and immutable historical fixtures. Prove current/legacy distinction, deterministic save/load, duplicate/missing references and unresolved alternatives. Exercise the current house and a non-default orthogonal specimen so fixture constants cannot satisfy the contract. Output `project/ccr/current-source-result.md` with implemented modules, tests and the consumer inventory location.

### CCR-CURRENT-COMPILE — one explicit current entry point

After the source contract exists, implement a current-house compile/orchestration entry point using it. Separate Node filesystem/CLI I/O from core and specialist-runner inputs. Reuse the existing plan, topology, calculation, drawing and evidence methods only within their real supported domains. Recompute generated intermediates in dependency order or reject stale inputs. Do not silently substitute the historical fixture for an unsupported current subsystem.

Return source/method identities, domain results and typed object-linked diagnostics. Preserve historical compilation as an explicit named path. Demonstrate active CLI, drawing, publication, schedule and calculation callers' source identities. Verify that the current and historical fixtures remain independently reproducible, current commands cannot fall back and a changed supported input controls the output. This creates the integration path, not a claim that every domain is migrated. Output `project/ccr/current-compile-result.md`.

### CCR-STRUCTURE-INTEGRATION — structural adapter and reusable methods

Integrate active selected/candidate STR computations through explicit snapshot/load/material inputs. Parameterise geometry, coordinate transforms, supports, load combinations, joints and clearance checks at their justified ownership boundaries. Keep rejected connection trials as labelled regression/history; do not port every superseded experiment into production. Reuse Python solvers through versioned contracts where appropriate. Source/path changes must recompute supported reactions/geometry or explicitly invalidate the dependent result, never retain a pass from another candidate.

Coordinate any edits to live STR-owned source with its lease holder. Read-only adapters and isolated tests may progress independently. Prove a span/support/location perturbation, a domain/failure case and current-source identity through the integrated entry point. Output `project/ccr/structure-integration-result.md`.

### CCR-SERVICES-INTEGRATION — water and service adapter

Integrate the active occupied-house services, selected roof/water duties and inlet/routing calculations. Use explicit ports, paths, levels, pipe/material envelopes and occupied-operation parameters rather than copied house coordinates inside generic logic. Distinguish designed geometry from survey/product inputs and retain their absence as explicit diagnostics. Shared calculations such as path distance, clearances, falls and bounded flow belong in reusable methods; source-owned trial coordinates remain data.

Preserve the authoritative HAD/RWT/MRA decisions and coordinate live source edits. Prove a route/port/level change propagates to relevant drawing, calculation and evidence, plus a blocked/out-of-domain case. Output `project/ccr/services-integration-result.md`.

### CCR-ASSEMBLY-INTEGRATION — room and component families

Integrate the active IAS/OAS floor panels, panelling, skirting, grates, renewable opening assemblies and their supported manipulation checks. Reuse ADE-MODEL's stable bay/component views; extend only where whole-house occurrences require it. Derive room fields, module counts, masses, sections, component schedules and declared access envelopes from the same parameters. Distinguish configuration from algorithm and keep fixed product dimensions fixed.

Prove floor pitch, material or panel-depth and window-size changes across actual views/quantities/clearance checks. Qualify or invalidate unmodeled physical handling and performance. No owner selection is inferred from a configured trial. Output `project/ccr/assembly-integration-result.md`.

### CCR-EDIT-CONTRACT — headless editor boundary

Implement a small validated transaction API over the shared design document: move/resize an opening, move a supported wall and edit an assembly/floor parameter. Use explicit IDs, units and base revisions; reject unsupported topology or schema changes without silently patching adjacent geometry. Preserve physically infeasible but well-formed candidates with diagnostics.

Prove atomic application/rejection, serialisation, undo/redo or equivalent reversal, current/candidate separation, and revision-correlated asynchronous compile results. Expose lightweight geometry checks separately from heavy analysis orchestration. Keep DOM, filesystem and React out of the semantic model; heavy Python/server computation is legitimate. Supply a minimal headless-client test, not a speculative web application, database or collaboration platform. Output `project/ccr/editor-contract-result.md`.

### CCR-CHANGE-PROOF — end-to-end mutation and invalidation

Use the real current entry point and the integrated domains, not fixture-only helpers. Exercise the contract's window, floor/panel, roof and structural/service edits through source -> computation -> drawing/schedule -> evidence diagnostics. Include non-finite inputs, missing IDs, historical substitution, unrelated presentation changes, changed method/product evidence and stale asynchronous completions. Check save, reload and reversible edits on the non-default specimen as well as the current house. Where a solver is expensive, retain a smaller independently justified test with at least one real full-path check; do not fake the adapter result.

Audit manually synchronised facts and active consumers. Every outstanding computational gap has an explicit owner and rejection/implementation route; repeated active outputs cannot be treated as historical simply to pass. Wire the suite into the canonical repository health entry point. Output `project/ccr/change-propagation-result.md`.

### CCR-CURRENT-GALLERY — early current consumer cutover

Use one admitted current design in the public gallery for the two nominal floor plans and three source-bound occupied-service drawings. Preserve view identities, content-addressed links and historical artwork. Label the occupied-service evidence as conditional and the two standalone Georgian service overlays as reservation studies. Prove the production loader, exact compiler bytes, rejection of stale or candidate inputs and unaffected historical links. Keep roof and section reconciliation with the owning disciplines.

Issue [#1570](https://github.com/adamnoden/architecture/issues/1570) records the registry-only `PCO-CURRENT-GALLERY` bootstrap. The separate self-service packet owns implementation and `project/ccr/current-gallery-result.md`. The final release still requires selected-house and technical-bay evidence.

### CCR-PRESITE-HANDOFF — bounded pre-site compiler deliverable

Provide an explicitly invoked, versioned, deterministic native compiler handoff for the admitted current architectural reference. Return its exact source identities and geometry, and distinguish a separate occupied service comparison or other held engineering evidence rather than composing them over different datums. Refuse historical, edited-candidate or mixed sources as the edition reference. Prove native output parity, repetition and negative provenance controls. This packet does not change the default current compiler, the saved engineering-document contract or the final current-release admission below.

### ADE-PRESITE-EDITOR — replacement intent and saved draft continuity

Exercise the real native editor with independent saved/open actions and a later edit. A superseded action must not replace a newer admitted draft, erase history or report an obsolete error as current. Preserve the same authenticated compiler and document-identity requirements. Close with actual browser evidence, not a design approval or a broader client rewrite.

Both feed the [bounded pre-site edition](../pco/pre-site-edition-registration.md), without replacing the existing architecture and acceptance gates.

### CCR-CURRENT-RELEASE — final elimination of the split

After HRS-SYNTHESIS and the actual ADE detail/schedule/evidence outputs, repeat the consumer audit against the final selected source, not the earlier candidate. Verify every active CLI/publication/drawing/schedule/engineering consumer is routed to the same declared current snapshot and relevant supported checks. Migrate or retire stale active paths; retain deliberately labelled historic artifacts only as history. Prove source changes cannot silently reuse their claims.

Close only when the default current path, domain migrations, editor contract and end-to-end mutation suite work on the selected house, all declared output dependencies are reconciled, and no duplicate authoritative geometry remains. Honest unavailable physical/site evidence may remain bounded; unimplemented change propagation or an active old-fixture fallback may not. Output `project/ccr/current-release-result.md`. PLT-FINAL-PREP depends on this result; no final book freeze may mask incomplete computational integration.

### ADE-BROWSER-EDITOR — bounded browser delivery

The 21 November continuation adds browser roof-pitch authoring of the same saved engineering document used by the current CLI, with the actual native section/stock output, imported stage/binding preservation and revision-correlated replies. The [ADE result](../ade/browser-editor-result.md#joined-engineering-document-continuation--21-november-2026) records its bounded proof and preserves the earlier schematic plan increment. Browser controls for the other engineering stages and final selected-house coordination remain separate from this delivered increment. No new work packet or final acceptance dependency is introduced.

Use the same document, semantic commands and headless compiler to move a partition, resize an opening and change a floor or assembly parameter. Surface linked diagnostics and affected views. Demonstrate keyboard and pointer editing, undo/redo, save/reload and revision comparison with late-response rejection. Keep unsupported shapes explicit. The evidence is a working browser client with exercised edit paths in `project/ade/browser-editor-result.md`. This packet belongs to ADE and sits outside the publication and architectural approval dependencies.

## Re-sequencing existing work

- `ADE-MODEL` now depends on the early current-source implementation and its completed delivery audit, not on HRS-TECHNICAL. It can implement stable read-only geometry/assembly interfaces for provisional candidates without asserting their engineering acceptance.
- `ADE-DETAILS`, `ADE-SCHEDULES` and `ADE-EVIDENCE` retain or gain an explicit HRS-TECHNICAL prerequisite for the final selected bay. Their original design/evidence boundaries stay intact.
- `HRS-TECHNICAL` remains after TRIAD: it accepts/re-proves selected technical applicability, rather than being the first occasion on which reusable model contracts are built. If final geometry differs, it updates the already integrated adapters and records that reconciliation.
- Existing STR-FLOOR-PORTAL and HAD-INLET-RESOLUTION investigations are not made dependent on the new software chain. Their workers must follow the per-packet contract from now on and coordinate integration of accepted results. Do not stop physical problem-solving for a platform rewrite.
- `CCR-CURRENT-RELEASE` follows HRS and the technical bay; final PLT preparation follows both HRS and this release. No cycle through owner design acceptance is introduced. Owner choices remain real manual gates; no EPR/site sign-off is added as a generic book dependency.

## Rules for every contributing engineering packet

In the PR and closeout, name the changed authoritative inputs and methods, live consumers that recalculate, evidence whose applicability changes, executed mutation/adverse and unchanged-control cases, and remaining computational debt. Investigative drivers may remain narrow while exploratory, but active accepted results require callable source-bound integration. Explain any truly uncomputable/externally supplied evidence and its dependency boundary. No blanket 'unsupported' escape for an existing deterministic calculation, no duplicated current dimensions, no silent fixture fallback and no renderer-owned physical choices.

Preserve historical results at their original scope, stable solver behaviour and source-authority boundaries. Migration is incremental through tested adapters; a rename or directory move is not completion. Use separate files for parallel adapters and integrate shared contracts serially under canonical leases. Existing issue #1008 remains the ADE delivery discussion; #1539 and #1542 track the owner direction. The typed graph owns execution.

## Current integration frontier

The accepted Georgian document supplies the common nominal house identity. Its discipline bindings attach only to that exact document. The specialist cases below use this basis and carry their own conditional geometry. In particular, the southern Utility window has a separate structural rewind and the Study has an occupied opening offset. Releasing either into a selected layout requires reconciling those choices with the authored house.

| Consumer | Current route | Next migration |
| --- | --- | --- |
| Saved engineering cases | `--read-engineering` emits a versioned design, source bindings and stage parameters. `--bundle` replays the collector, source-origin DPC/global-contact audit, west foul route, fixed-entry inlet candidate and Study kit from that saved document, with plans, schedule, water event and output identities. The rejected loaded-carrier stages require the explicit retained-comparison route. | Move further active specialist cases into the same document as their interfaces become supported. Adopted geometry and coupled physical behaviour still require their owning decisions. |
| Compatible floor subsystem | `--read-distributed-floor` / `--distributed-floor` and saved `distributedFloor` settings couple the actual perforated field, authored clear bands and four finite wall/contact paths to the real 52 heads. Source-conforming geometry, aperture edits, the 96 signed floor-pressure programmes and the computed inspection drawing share one method. The older two-corner stage remains a named bounded replay. | Add the 28 actual intermediate receiving laws, vertical slab/full upstands, actual gravity and successor roof. Prove joint/contact, reinforcement and moisture applicability. Zero-gap-only contact and ideal head restraints remain explicit. |
| Separate masonry and straight RC frame | `--read-masonry-frame` / `--masonry-frame` and saved `masonryFrame` consume the sole `distributedFloor`, replace the rejected curved RC assembly, recover actual plate moments and reinforcement screens, and add exact disjoint cap/grid weight and an explicit formed court node to one 52-head solve. Opening edits change physical mass, head actions and the floor drawing through saved/public CLI replay and reversal. Nested results identify the actual replacement case rather than the old vertical-floor receipt. | Complete actual wall-body and roof participation, signed programmes, arch compatibility, edge/post/cap reinforcement and the water/thermal boundary. The source-ground-zero comparison does not adopt the raised house; its negative head demands remain visible. The two earlier curved-frame stages are explicit predecessor comparisons, not active alternative cages. |
| Editable actual floor section | Saved `floorSection:{thicknessMm:200..250}` consumes the sole saved floor/frame/upper-seat controls; public `--read-floor-section` / `--floor-section` and semantic millimetre edits rebuild vertical and membrane operators, work maps, quantities, upper-body starts, floor drawing and52heads. Exact undo and nominal-plan controls remain explicit. | Resolve the finite corner/design-strip demand and actual missing wet beam before section selection. A250mm trial leaves only30mm below the retained FFL; finish, stairs, services, room-kit and weather evidence is withheld. No automatic FFL/roof adoption. See [the bounded result](../str/floor-section-result.md). |
| Separated dry ground section | `--read-ground-section` / `--ground-section` and saved `groundSection` settings recompute the actual full component-footprint reservation, new slab/plinth/beam quantities, levels, approaches and section. Preferred +530/nominal-grade and special-site +350/deep-exterior cases remain unselected. | Resolve the shared court-corner transfer, lower stair contact, mineral and node resistance, complete weather/thermal boundaries and actual changed-height house. Nominal service/roof/foundation evidence is not transferred. Owner raised-house acceptance remains genuine. |
| Net retained components | `--read-retained-components` / `--retained-components` and the optional saved `retainedComponents` stage replace the two old floor/core gravity families with net geometry, source material bounds and explicit unqualified retention paths. Actual service holes, non-RC reservations, unknown wet territory and four adverse wall-loss placements feed the native 96-case cut comparison and its drawing. | Prove the actual diaphragm, wall and roof retention paths, local bearing/shear, complete dry-side ground section and compatible whole-house response. The conditional global pass does not supply those proofs or adopt the inherited roof. |
| Vertical RC floor gravity | The saved `verticalRcFloor` stage derives the same sole `distributedFloor` geometry into an actual RC200 bending/gravity model with finite clear-core compression-only bearings, physical slab-band mass and all52heads. `--read-vertical-rc-floor` / `--vertical-rc-floor` use the same source-bound adapter. Aperture enlargement changes mass, bending, head actions and drawing through save/load, CLI and reversal. | Source-ground-zero control only. Close the SW ground patch, complete wet-floor inventory, actual receiving laws/resistance, wall/roof gravity and reinforcement. The earlier curved receiver remains a rejected-detail mechanical control; its response cannot qualify replacementA. |
| Whole-house vertical profile | The saved `houseVerticalProfile:{}` stage requires and replays the sole authored `groundSection` case; its public CLI derives first-floor RC/finish, attic, approach and core-height consequences. A250→270service-zone edit drives715→735FFL through the actual bundle and section. | Fixed cold grid and ground receivers do not move. Roof weather height remains explicitnull until actual support/stack reconciliation; no wind, thermal, moisture or raised-house adoption is inferred. |
| North collector and north-west service port | `--read-north-collector` / `--north-collector` recomputes clearances, bore alignment, the DPC footprint and reversible bearing demands. Explicit yaw and dead-load probes reuse the current 52-head foundation method. The saved default also recomputes DPC source-origin accounting and the necessary global compression envelope from native loads; it grants no floor-mass credit or joint acceptance. The linked west foul route conditionally removes the NW opening only after route and receiving-envelope checks. | Join the collector and route to the wall/chord, DPC load transfer, roof drainage and coupled signed analysis before structural selection. Reconcile roof and site openings before accepting the terminal. |
| South Utility inlet | `--inlet-sill-insert` retains the stable opening and wind subtraction/reapplication. `--inlet-fault` recomputes the actual reliefs. `--fixed-inlet` and the default saved `fixedInlet` stage use those exact authored cases for joint-free sloping tubes, whole-valve closed hoods, independent wet returns and light-module renewal. The rejected carrier remains an explicit adverse replay. | Complete the actual independent receiver, operating-tool and thermal/restraint paths; qualify the hood/funnel joints and constituent disposition, then the actual installed pressure, wetting and handling duties. No ordinary inside valve access is credited during a live contained rupture. |
| Roof field and stock comparison | The default saved `roofPitch` stage replays the existing source-bound MAT roof method. A 25→27° edit changes field ridge, slate rows and section through `--bundle`, with reversible save/load. The manifest withholds the unchanged reference water event for that edited roof. | Reconcile the actual roof/water geometry, weather/support datums, structure, covering and non-plan house views before selection. No pitched-field comparison adopts a whole roof or overwrites nominal elevations. |
| Crafted Study room | `--study-room-kit` now derives all eight wall faces, timber/tiled masses, individual release pockets, protected returns and source-bound local trim dependencies with the floor and MAT depth check. Explicit wall-hung G1 and source-frame notch candidates share that case; `--study-draft-room-kit` projects supported opening edits through the room and nominal front elevation. | The editable ordinary plan now recomputes all 144 shaped floor transfer, board-placement and approach operations through one generic validator. Bind owner-selected support, materials, protective-layer and loaded release evidence through IAS; MAT still resolves the retained course-depth conflict. |
| Current Georgian non-plan views | The book now routes the front elevation and principal section through the admitted current-design gallery, alongside the two current plans. Real source, scale and geometry changes are tested; a frozen renderer prevents fallback during composition. | These nominal views retain their provisional assemblies. Reconcile the actual roof weather/support datums and raised floor proposal before claiming selected engineering. |
| Occupied service schedule, drawings and MRA | `--occupied-services` and `--occupied-service-drawings` use the same bound HAD compositor as the native drawing check and the current MRA leak study. | Audit all consumers again on the final selected source, including any changed water or room geometry and its affected evidence. |
| Specialist development studies | Several HAD, IAS and OAS drivers still call the raw native compositor for their declared comparisons. Their native inputs and results carry the scopes recorded in the source inventories. | Move adopted current consumers to the bound entry point and preserve historical and adverse study reproduction under their original input identities. |
| Working Edition house and room views | Full preparation compiles two nominal current plans, the front elevation and principal section, and reproduces the three conditional black-only Study plates. Historical predecessor illustrations remain outside the active edition. | Current architectural plates are not an adopted structural/roof package. Final owner acceptance, coordinated technical views and the complete selected-source release audit remain open. |
| Historical outputs | `outputs:*` and their manifest/dataplate assessment retain the RH-C fixture. Historical drawings and proof registers remain reproducible outside the active edition. The east-ground current compile has its own explicit case. | Preserve bounded history and recheck every final active consumer against the selected current source and final bay evidence. |

At 25°, the nominal Georgian front elevation places its eaves at Z6800 mm and ridge at Z7790.9 mm. The MAT slate comparison places the wall weather line at Z7418.4 mm, field ridge at Z8409.3 mm and capped crown at Z8645.3 mm. The roof and rainwater gate must reconcile the weather and support levels, overhang and courtyard geometry before those views share a vertical source. See the [nominal elevation method](../../compiler/reference-house/georgian/layout-family.ts) and [MAT roof comparison](../mat/ring-roof-family.md).

Use the same versioned request for CLI or server-side analysis. For example, from the repository root, the first command emits the current design document, the second emits the source-bound candidate request, and the third replays that request.

```sh
node --import tsx scripts/compile-current-design.ts --read-georgian-source |
  node --import tsx scripts/compile-current-design.ts --read-north-collector - |
  node --import tsx scripts/compile-current-design.ts --north-collector -
```

The inlet source/room stage now also consumes the actual saved ground-section result when present: changing service depth recomputes outlet envelopes, the room plan/section and source-to-room delivery head. It records a real ground dependency, rejects forged ground results and retains the failed65mm floor-zone case. No second inlet floor datum, selected raised house or new engineering stage is introduced. [Finite inlet convergence result](../had/inlet-whole-room-convergence.md).

## What completion does and does not mean

The implemented result will be a coherent, editable and change-aware model for the supported Reference House and its declared variant families. It does not promise an arbitrary-building generator, automatic architectural judgement, complete physical validation, a shipped browser UI, real-time execution of every analysis or construction permission. Those limits do not excuse leaving current model data fragmented.


### CCR-MUTATION-AUDIT — document-bound edits after implementation

The owner-directed audit in [#1672](https://github.com/adamnoden/architecture/issues/1672) checks the admitted document/compiler boundary after edits, using public fixtures outside live design fronts. Establish expected output impacts before replay, preserve stable IDs and unaffected geometry, and test existing, plausible and rejected/out-of-domain alternatives through the ordinary compile path. Save/reload/inverse operations must reproduce the corresponding input and output, and source A's saved result must never become current for source B when caller labels recur.

Fix the owning shared rule when falsified. Preserve unsupported room/section/engineering capabilities as explicit refusals or withheld results; never renew physical evidence or owner judgement through a geometric replay. The [mutation-audit result](mutation-audit-result.md) records the implemented source-bound ticket and shared nominal-clearance checks. This is ordinary internally executable regression work, not a manual owner approval or a new release prerequisite.
