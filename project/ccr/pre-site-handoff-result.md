# Pre-site Reference House compiler handoff

`CCR-PRESITE-HANDOFF` adds one explicit export of the admitted current plan and its separately sourced comparison evidence. It is not an integrated technical house, proof of construction readiness or a replacement for the saved engineering document. It does not change the default current compiler, the legacy raw schedule/event routes or final release admission.

## Run and verify

From the repository root:

```sh
node --import tsx scripts/compile-current-design.ts --read-georgian-source |
  node --import tsx scripts/compile-pre-site-handoff.ts - > pre-site-handoff.json
node --import tsx scripts/compile-pre-site-handoff.ts --verify-current pre-site-handoff.json
```

The export requires one explicit current design JSON, from a path or standard input. It refuses historical or saved engineering documents as the design basis. The verifier recomputes the handoff against the current native source. It is not a signature for older files: it will not verify one whose source or evidence has changed. Checking the full artifact catches omitted warnings and falsely joined comparisons. A geometry fragment extracted from it is not itself a verified handoff.

## Evidence and limits

| Item | Current result |
| --- | --- |
| Nominal floor plans | `RH-LAYOUT-REVISION-02`, plan digest `073ac3949a842baee9f81c2b0118df3a1872429013d800d9318477931c24488e`; native ground and first-floor scenes with 381 and 276 primitives. They reproduce the exact native geometry, not an adopted technical drawing set. |
| Occupied reference geometry | Separate `HAD-SERVICES-02` source; all 17 consumed input receipts authenticated. Ground and first floor retain 22 and 17 walls, 24 and 25 envelope openings. It preserves the occupied geometry and its native levels without overlaying it onto the nominal plan. |
| Source correspondence | The occupied stair footprint is 600 mm north of the nominal one. Both use the same ground and first-floor levels. The nominal and occupied geometry items and the HAD and RWT comparison envelopes carry the native `STAIR_PLAN_SOURCE_SPLIT` warning; neither stair is selected or moved by this handoff. |
| Retained specialist evidence | The handoff records the separate source, method, binding and applicability of the HAD schedule and selected RWT event. It does not include the raw ledgers or qualify a route, fit, physical performance or integration. |
| Outside this handoff | Roof, structure, services, installed assemblies, actual site and independent external review. The artifact and its verification receipt explicitly deny both construction release and a coordinated technical house. |

The production command emits versioned `pre-site-reference-handoff/1` JSON. For the named inputs above, file and standard-input exports are byte-identical (SHA-256 `40c35f72d0f2ff1d13dd526b0990e1c57aa4166a75cf723219d495089660ed3f`). The executable regression compares both native plan scenes, occupied geometry, authenticated receipts and evidence, then verifies the full artifact and rejects real copies with stripped warnings or falsely joined water evidence. It also fails closed on historical, malformed, edited accepted-identity and genuinely distinct candidate documents.

```sh
node --import tsx --test compiler/reference-house/current-design-pre-site-handoff.test.ts
node --import tsx project/ccr/studies/source-coverage.ts
```
