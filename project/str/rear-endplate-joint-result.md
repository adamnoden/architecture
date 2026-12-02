# Rear paired endplate development — 1 December 2026

## Decision and boundary

Carry a **paired fabricated endplate candidate** for the rear stair-to-wet-beam junction. It removes the coincident rolled-steel stock without widening the 140 mm rear wall or changing the precast floor bodies. This is a finite geometry and known-gravity development, not an adopted joint or completion of STR-FLOOR-PORTAL. The earlier two independent masonry seats remain an explicit adverse control with `REAR_COMMON_STEEL_STOCK_CLASH`.

The existing rear-wet UC receives the shortened north stair UB through two proposed plates. The UC's actual masonry seat becomes 120 mm long, retaining 95 mm after the authored 25 mm longitudinal position-loss challenge. The rear joint has its own authored 75 mm remaining-seat comparator, independent of the precast-on-steel bearing setting; this is not a qualified resistance minimum. Its reaction axis moves 10 mm north. The UB no longer has a fictitious second masonry seat.

| Physical item | Source-derived candidate |
|---|---|
| UB stock end | Y8782.5 mm |
| Child plate | Y8782.5–8792.5 mm; 260 × 259.6 × 10 mm |
| Parent plate | Y8792.5–8802.5 mm; 320 × 259.6 × 10 mm |
| UC stock start / seat | Y8802.5 mm / 120 mm |
| UC reaction axis | Y8862.5 mm |
| Plate east edge / nearest door jamb | X3072.5 / X3100 mm |
| Holes | Four per plate; diameter 22 mm; X2852.5 and X2992.5 mm |

The common top is derived from the saved floor section. The long-NS comparison gives Z3460 mm; hole rows are authored 80 and 180 mm below that top. The minimum reserve beyond the proposed 20 mm tool radius is 5.7 mm beside the UC web/fillet envelope and 19.9 mm vertically. These are nominal exclusion-envelope checks, not a demonstrated insertion path, spanner swing or manufactured tolerance.

## Actual loads, stock and transfer

The shared known-gravity kernel partitions the original stair-edge floor receipts at the actual UB end and UC start. The 20 mm intervening strip is represented only within the common material width of both plate top edges. Beyond that strip, receipts enter actual UC stock. Removing stock does not delete floor, wall or imposed actions.

The shortened UB's independently reproduced terminal force is G **3.1415802581 kN**, Q **1.0682658390 kN**, or **5.8435321070 kN** at the authored factors. The 20 mm stock-end separation contributes **0.1168706421 kNm**, and the 40 mm member-axis offset contributes **0.2337412843 kNm** at that force. The bolt-group centroid is also 20 mm west of the UB axis, retaining a separately identified eccentric shear duty. The interface plane and both stock ends are distinct.

The gravity ledger routes the child before its parent and counts each physical root once. Two gross plate-stock roots add **11.819588 kg** before hole deductions; the removed UB and UC stock totals **7.482 kg**, giving a deliberately gross **4.337588 kg** increment before bolts and welds. Holes are not deducted from the conservative authored stock budget. Plate roots stay at their own actual centroids; eccentricity is not erased by placing them on a beam axis.

Every origin retains force and both horizontal first moments through explicit offset-couple obligations. **Those exported couples are not applied as a qualified bending/torsion envelope to the parent beam.** Its re-solved vertical force and relative-bending results are labelled force-only and incomplete. Joint stiffness, support movement and local moment resistance remain absent. The former component member, buckling and bearing comparisons are invalidated for the joint candidate; they cannot substitute for this new boundary.

The two gross upper-wall tails and all earlier excluded exterior/roof/lower-wall inventory remain unresolved. The original floor, wall and non-steel origins are unchanged. A balanced boundary containing unresolved duties does not establish the assembled load path.

## Executable source and consumers

- Authored fabrication choice: [`rear-endplate-inputs.json`](studies/rear-endplate-inputs.json).
- Pure finite geometry: [`rear-endplate-kernel.ts`](../../compiler/reference-house/current-design/rear-endplate-kernel.ts).
- Shared force/offset ledger: [`whole-floor-gravity-kernel.ts`](../../compiler/reference-house/current-design/whole-floor-gravity-kernel.ts).
- Producer: [`steel-precast-comparison.ts`](studies/steel-precast-comparison.ts); canonical `test:str` regenerates/verifies the candidate with the original controls.
- Current results: [candidate data](studies/steel-precast-rear-endplate.json), [joint sheet](studies/steel-precast-rear-endplate.svg), [unchanged-floor unit view](studies/steel-precast-rear-endplate-units.svg).

The same existing steel stage accepts settings version 9 with an explicit `rearEndPlate` choice or null. Version 8 retains its exact prior field set and behaviour; it cannot silently acquire a joint. The saved engineering document, public `--bundle` compiler and browser API use the same method. A null choice restores the original clash. Source/method bindings change with this implementation; former engineering documents require deliberate binding refresh while preserving their authored stages.

The browser now displays all top-level structural design diagnostics, including the existing stock clash, separately from its longer gravity-obligation ledger. Source edits, reversal and delayed stale replies are tested against the actual HTTP/compiler path. No second UI solver is added.

## Adversarial checks and residuals

Recovery review on 2 December found that the opening screen and nearest-gap report inspected only the child plate. The wider parent could therefore overlap an opening while reporting a clear joint. Both finite plate envelopes now contribute to the opening verdict and signed nearest gap. An isolated source opening at X2700–2760 mm leaves the child and receiving flange clear but intersects the parent by 7.5 mm; it must fail. Exact boundary contact reports zero gap under the existing nominal overlap convention, without implying installed tolerance. The unchanged candidate retains its 27.5 mm nearest opening gap and no structural acceptance is added.

Regression checks retain the original clash and unchanged floor/wall controls, account independently for stock and plate mass, reproduce the UB reaction, verify per-origin force/moments, round-trip the saved choice and restore the null control. Missing source walls, stale source identities, absent/duplicate joint members, narrow plate-top contact, inadequate seat, stair intrusion, overlapping holes, excessive hole/tool diameter and simultaneous wall/joint edits must reject or expose their actual diagnostics. Independent invalidation families accumulate.

The geometry method checks hole radius as well as tool radius, pairwise clear hole spacing, both actual plate widths, full beam flange coverage and the source doorway. Its authored edge/spacing/tool requirements are comparison inputs; this is **not** a Eurocode detailing or bolt-capacity pass.

Primary guidance: [SCI/BCSA simple connections](https://steelconstruction.info/topics/design/simple-connections/) (accessed 1 December 2026), particularly joint classification, end rotation, component load paths and eccentric forces. This eccentric end-to-end paired-plate proposal is not claimed to be a standard P358 detail. The nominal pin used in the global comparison must eventually be supported by the actual joint's rotation, restraint and resistance behaviour.

Remaining STR duties are the actual bolt/weld/plate/local-flange/web resistance and deformations; plate-top floor bearing and bedding; erection/temporary restraint; dimensional accommodation and tool insertion; rotation/torsion/fire assembly; pad depth, mass and receiver resistance; lower masonry/arch/ground path; exterior and roof inventory; the two gross-wall/enclosure terminations; and coordination of the higher floor with the occupied house. Owner aesthetic acceptance and installed/product evidence remain separate. No physical, professional or construction acceptance is invented here.

Validation and integration identities are recorded in the associated PR. The numerical claims above are independently checked against the source-bound candidate rather than inferred from a rendered drawing.
