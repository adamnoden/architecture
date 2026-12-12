# A source-bound ground-to-first stair comparison

**Disposition: retain a digital comparison, not the selected house.** This implements an opt-in stair-route stage on the nominal Rev 02 basis. It does not adopt a new plan, section, structural arrangement, service route or loft. The separate occupied stair is still a different source, not an alternative in this nominal study.

The existing bounded case preserves the failing walking screen. The preferred trial moves the start 200 mm north, shortens the midlanding to 1,435 mm, explicitly authors a 2,400 × 4,135 mm aperture and re-hands the south courtyard doors outward on their unchanged host. The north end and ground/first floor datums stay fixed. The represented minimum headroom is 2,927.5 mm; upper arrival is 1,320 mm. The declared body and fixed-orientation payload screens are conditional geometric witnesses. Shortening upper arrival to 1,020 mm fails its 1,100 mm screen; moving the stair back in the fixed candidate aperture restores walking failure.

The full ground-to-loft route remains held. A stacked considered stair under the retained roof fails; an added 2,000 mm eaves rise passes only the declared finite geometric comparison, while 1,600 mm still fails at a gallery extremum. These are not roof or loft recommendations. Aperture edge supports, guards, structure, vertical services clearance, physical carrying and professional review remain unearned. No physical, regulatory or owner acceptance follows.

## Separate first-to-loft comparison

**12 December 2026. Retained pre-site evidence, not a selected stair or roof.** This separate trial uses nominal Rev 02 and the NORTH-200 ground-to-first comparison, not the occupied layout. It stacks a west return to a south storage bay. The retained roof fails the represented permanent-access test. The preferred tested alternative uses a 50° roof with eaves 900 mm higher and a ridge 2.44 m above the retained ridge. That is a massing trade-off, not approval to change the roof.

The trial models a bare carton's continuous path and an independent walking return; it does not show a person carrying the carton. Trimmers, bearings, guarding, opening windows, service clearance, loft use and escape, and roof drainage are still unresolved. No occupied layout, installed detail, or carrying operation is accepted.

Read the archived [A1 plan and section PDF](https://github.com/adamnoden/architecture/blob/dab4570a4fcb3f0ee61264817ca733afbabf6642/project/had/studies/loft-route/loft-route.pdf), [SVG](https://github.com/adamnoden/architecture/blob/dab4570a4fcb3f0ee61264817ca733afbabf6642/project/had/studies/loft-route/loft-route.svg) and [comparison record](https://github.com/adamnoden/architecture/blob/dab4570a4fcb3f0ee61264817ca733afbabf6642/project/had/studies/loft-route/README.md). These files and the experimental replay belong to that trial; the ordinary replay below still describes the ground-to-first comparison on main.

## Ordinary replay

The recovered patch was identified by Work handoff SHA-256 `d5c322b42e8c3c636d54c370dbaec1e7165f6ee71a92ff33aa76bb9026ea31e9`. Its 35 recorded payloads and 20 saved case documents were reverified. It was first reproduced on `fd28d0c56b6627352e990ebddee0397fd8c913f3` and then replayed on the compiler tree landed by `303e3adfb3400705c686c6148dfc7ad4789fbe8d`. The saved case uses the same source geometry and nominal plan identity. Rebinding with the ordinary reader changes implementation/applicability identities only.

```sh
node --import tsx --test --test-concurrency=1 \
  compiler/reference-house/current-design-stair-route.test.ts \
  compiler/reference-house/current-design-stair-route-occupation.test.ts \
  project/ccr/studies/source-coverage.test.mjs
# With a saved Stair engineering document from readStairRouteDocument and the declared case:
node --import tsx scripts/compile-current-design.ts --bundle PATH_TO_CASE.json
```

The 20 ordinary compile replays match the entire previous stair-stage results. The existing, preferred and deliberate failure CLI replays also match their previous candidate plan and section exactly. The stage puts candidate views beside a clearly marked nominal baseline and withdraws the preceding nominal plans, water event, occupation and stair correspondence as evidence for that candidate. The original private archive and the earlier issued private folio stay distinct from this repository implementation.

## Cross-consumer proof

- Eight existing engineering documents were refreshed through the ordinary reader, with authored design, stages and defaults unchanged. Old Study, water and plant saved identities were demonstrated to reject on the changed implementation before refresh.
- Water: three ordinary bundles regenerate all three saved result JSONs and six existing SVGs exactly; broader receiving and whole-route admission stay withheld. Plant: three ordinary bundles reproduce all three review JSONs and three returned SVGs exactly; first movement remains held. Their refreshed receipts record input provenance only.
- STR: the normal steel/precast producer changes only binding and case identity fields in seven JSONs, with every geometry/numerical value and SVG unchanged. The strict WC consumer rejects the superseded exact fixture bytes. Rebinding from the actual generated blob changes only the reported source Git blob and all seven adverse guards still pass.
- Study: the two first-lighting receipts change only the saved-document digest; removable-bay checks reproduce the existing results. The drawn Study cut and three SW200 ordinary replays retain their previous geometry and 5/3/−1 mm reserves. The changed plans/distributed-floor manifest result digests resolve to underlying source identities only; the previous 16 mm drawing is still withheld.
- The independent historical folio checker already failed on unmodified `303e3adf` for the old saved-document source anchor. The unchanged folio also refuses the new input; neither its pins nor its previously issued artefact have been reissued or silently promoted. The exact publication PR must still pass the repository's usual hosted checks and fresh canonical preflight.

This packet remains started for bounded review, not closed as selected stair, coordinated house or construction evidence.
