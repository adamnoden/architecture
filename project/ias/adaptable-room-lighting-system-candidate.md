# Adaptable room lighting — room system candidate

25 December 2026. **Development comparison only.** No public admission, adoption of a service topology, physical trial, material/electrical qualification or completion of the canonical packet is asserted.

Separate how the inhabited rooms should be lit from what a real electrical renewal operation can prove. This supplements, not replaces, the [existing comparison](adaptable-room-lighting-result.md), [occupied bay hold](study-lighting-occupied-bay-result.md), [sleeve comparison](study-lighting-segment-result.md) and [continuous stock-feed comparison](study-stock-feed.md).

## Design the room before designing a concealed light feed

The preferred **development alternative** is ordinary replaceable portable sources with deliberately positioned, reachable outlets and manual controls. Do not require the rejected high Study crossing for an arrival lamp. Keep a fixed ceiling/task option where a portable lead is inappropriate. Do not infer a new whole-house distribution topology from a portable appliance.

| Room | Arrangement | Why / failure condition |
| --- | --- | --- |
| Study | Desk task lamp plus door-side switched portable floor fill; local use controls, dedicated switched outlet as candidate. | No required fixed high feed at the occupied north wall. Reflective screen, reading shadows, dark arrival and cleaning coverage remain use trials; removal of floor lamp loses arrival role. |
| Kitchen/dining | Portable shaded background in dry southern-wall bay; independent fixed task at central table, separate sink and hob lighting needs. | Do not run a mains flex across work surface, wet/hot territory or crossing routes. The central task earns a fixed-fitting comparison. |

The earlier four Study comparisons remain alternatives and controls. A wall source can help independent arrival, but adds a fixed support, feed and renewal obligation. A simple ceiling point plus lamps remains the ordinary fixed-light fallback; independently support it and review electrical joint/platform access. The wall-led scheme constrains furniture rearrangement. Test failed sources, controls without automation and adverse darker finish; none earns an automatic pass.

## Source and computation boundaries

Main: `cf14d2dd67b2c85202e0e1454680962f29cc65d3`. [IAS #1614](https://github.com/adamnoden/architecture/issues/1614) establishes scope. [#1786](https://github.com/adamnoden/architecture/pull/1786) rejects intact sleeve and high handoff operations; [#1819](https://github.com/adamnoden/architecture/pull/1819) is unmerged and Y3000 roomward release is not adopted; [#1845](https://github.com/adamnoden/architecture/pull/1845) is merged and preserves continuous stock and stationary adjacent socket. None proves complete fitted motion, capture or reinstatement. At X960/Z2925 the high feed remains held; X1000/Z2965 is a different retained socket. No new solution borrows the north handoff or treats bare cable as its fitted moving envelope.

Nominal editable and occupied service geometries differ. Keep their identities separate. An edited nominal room must not inherit an occupied Study/kitchen clearance or historical physical finding. Candidate settings are not owner-adopted fittings. The adapter computes geometric access, roles and applicability, not photometry. Missing references and service mismatch are explicit.

## Lighting and assurance trial

Window apertures show orientation and geometric daylight witnesses, not daylight factors or lux. No site obstruction, sky, spectral or reflectance data is supplied. In the Study test with blinds open and closed, ordinary screen placement, left/right hand and desk moved. A shielded adjustable desk light must illuminate the page without a visible high-luminance source or reflected screen image. Test seated and approach eye positions. A shaded portable floor light should permit finding the switch/door and objects without direct glare. A darker finish can worsen surrounding brightness.

In the kitchen compare independently supported task fittings at table, sink and hob. At both working sides of the table test hand/body shadow, uniform working light, glare at seated and standing eye levels, safe controls and use at dusk. Emitter-to-task distance is only a placement witness. Dry background light does not establish prep illumination. Fixture photometry, diffuser optics, output, driver/dimmer compatibility, heat, colour, supply/protection, earthing and measured illumination remain open.

- IAS/BCR: build the low station and carrier cut, install actual matching outlet/plug/flex with complete supports and enclosure. Verify fitted envelope, grip, staged first rest, ordinary replacement and reinstatement; charge local obstructions and retained decorative face.
- HAD/DEL: resolve and test separately accessible fixed supply boundary, protective conductor, circuit selection/loading, terminations, segregation, fire/acoustic separation, isolation and complete cable renewal.
- MAT: full constituent declaration and any owner-approved exceptions before admitting installed accessories, conduit, cable or lamp; retain safety functions.
- PHY/BCR/DEL: actual use and renewal trials; observe connection, heat, load, support, rattle and mechanical nuisance. No acoustic gain inferred.
- Owner: compare inhabited-room and ordinary accessible-service appearance before selected detail.

Retain Controlled Attachment Plane and selective service access: independent supports and reachable protection are doing the work. Qualify the decorative lining claim: a removable panel does not establish replacement access through a high sleeve. Do not make a new pattern, ceiling-light prohibition, universal cavity depth or construction claim.

## Candidate sources and inspection drawings

- [Room-scheme rationale and actual task/lead positions](room-lighting-scheme-candidate.md).
- [Editable nominal comparison](studies/room-lighting-candidate.json) and [occupied candidate](studies/room-lighting-occupied-candidate.json).
- [Dimensioned occupied Study and kitchen plan](studies/room-lighting-system-plan.svg), [low service section and renewal sequence](studies/room-lighting-system-service.svg), [task elevations](studies/room-lighting-system-tasks.svg).
- [System result](studies/room-lighting-system.results.json), [service result](studies/room-lighting-service.results.json) and [low service authored comparison settings](studies/room-lighting-service-inputs.json).

The selected *candidate for further design*, not the previous high crossing, is the ordinary direct-front station at X800 / Y3075.5 / Z600 in the Study. Keep the old X1145 / Y3102.5 low outlet as a separate tested alternative and the nearby proposed manual switch as a distinct control. The new station eliminates the speculative Study-side fixed bend; the floor lamp remains on its independent bearing through unplug/release/receive, stays supported for a replaceable source and reconnects only after the lead and base have been reinstated. Actual complete fitted moving envelopes, hand support and replacement hardware remain unqualified.

The new 194 mm wall crossing at X800/Z600 has a 214 mm raw-stock presentation/receiver requirement at each face, with an author-required 100 mm transverse screen. The abandoned X700 position misses the 25 mm gap to the existing floor-lamp base (11 mm gap); X800 gives 32.42 mm. The raw-stock/cap radial comparator has +2.7/+1 mm reserves at a nominal Ø14 mm mouth, not a selected sleeve/seal/termination. The direct station gives +75.69 mm modeled reach reserve, 45.5 mm minimum operator gap to chair and 54.32 mm plug-use gap to floor base. Its raw flex centreline is 1050.5 mm plus 200 mm reserve against the 2500 mm reference. Hall receiver has no modeled static obstacle within 952.16 mm, but this is not an escape-route approval. Hall-side working/escape space, actual removable independent trough, fitted tool/cradle/support volumes, new aperture approval, source circuit and all protective boundaries remain held. No cable is selected. The conventional fixed-wire and openable metallic trunking route is a useful alternative if qualified; a different cable cannot silently replace the existing MI requirement. The alternative does not award a pass to the retained continuous 14.892 m high Study feed.

### Reproduction

From the exact project checkout, use the existing source-bound resolver and separate room adapter rather than changing protected shared compile or release paths:

```sh
node --import tsx project/ias/studies/room-lighting-system.ts --write
node --import tsx project/ias/studies/room-lighting-system.ts --check
node --import tsx --test compiler/reference-house/current-design-room-lighting*.test.ts
node --import tsx --test project/ccr/studies/source-consumers.test.mjs
```

The ordinary JSON CLI `scripts/compile-room-lighting.ts` accepts explicit versioned current design and room case data; when supplied, the occupied comparison binds the current HAD and Study sources. Prior nominal comparisons require prior authored inputs, not cached verdicts. The producer loads the native Study once for both the occupied adapter and service comparator; drawings and result regenerate from that single exact input. The new candidate has its own consumer classification and does not alter prior selected-family source identities or claim lifecycle.

One commander, live lease IAS-ROOM-LIGHTING generation 39 / `14f10b06-c336-49ef-9282-cd152bba94ef`, acquired on 25 December at 11:07:44 UTC against canonical released generation 38. Branch `work/giga-ias-room-lighting-20261225`. No parallel structural, pavilion or CI-shadow source scope changed.

The new station's 75 mm roomward projection is a project reservation, not an actual manufacturer's enclosure depth. The prior component witness is a 72 × 72 × 47 mm steel back box with an 86 × 86 mm ordinary socket plate: the gross 28 mm difference against 75 mm is not free terminal, gland, earth or bend space. The manufacturer references do not establish the actual terminal or knockout positions. The next deciding fitted drawing must bind the selected front-open box to the straight cap/stock presentation, a separate positive support, accessible connection and protection, and a hall-side cradle that does not consume the protected escape route. Do that before selecting a new cut; leave the direct station and the conventional surface enclosure as alternatives if a fitted stack cannot be justified. No existing high crossing is removed or reopened by this candidate.

### Replayed evidence at this checkpoint

- Combined result identity: `5b03a9589eb078adaa7b95a9f1d2b2c7a44ac59dff29c9908944297a6ce40234`; generated from the bound occupied geometry plus the separate editable nominal document. Study 8.31405 m² / 3000 mm window-contact width; kitchen 12.11525 m² / 2700 mm. Both occupied-room arrangements are comparison-only. Nominal kitchen has an explicit partial-aperture finding and is not substituted for occupied geometry.
- Native regeneration and byte-for-byte `--check` passed. Ten focused tests passed (including the actual occupied resolution); separate source-consumer inventory test, focused strict TypeScript check, repository-integrity validation, and explicit JSON CLI smoke passed. The initial whole-repository typecheck was killed by resource contention; no full CI or merge proof is claimed.
- A real authored +20 mm nominal window edit recalculates geometry. The explicit bound-occupied +20 mm comparison changes Study aperture width 3000 → 3020 while the kitchen result is identical; moving the Study door to X1200 produces aperture and approach overlap at the proposed outlet. A narrowed occupied Study band loses area, a moved service station withdraws the stale lead finding, and stale source digest is rejected. The old physical evidence never moves with them.
- Independently inspected the three vector drawings and corrected the service section dimension/annotation overlap. Only source-derived geometry and explicit reservations are shown. Photometry, installed support/carry and fitted fixed-wire operation remain required.
