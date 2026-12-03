# Upper enclosure core stock

This is an opt-in stock and load-path comparison, not an adopted vertical wall design. The existing seventeen gross internal upper walls remain intact. Eight disjoint outer/courtyard core bands are added separately, using the current bound occupied geometry and the authored 3100 mm height budget. `upperEnvelopeCore: null` preserves the earlier ledger.

The current occupied overlay gives 591.976 kN gross core stock, 441.414700487499 kN after clear profiles, and **427.331400487499 kN** after allocating 14.0833 kN of internal-core intersections to the already counted internal walls. Both plan first moments are retained: [2553.935748075051, 2618.810739238646] kNm. Corners are assigned to disjoint complete bands; subtracting the corner squares again would undercount the rings.

The raw water-replan fixture is an independent control, with 426.829878380038 kN net. The current occupied overlay raises the west rear-window cill by 100 mm and puts two rear-bath ports inside that existing window cassette: +0.308 kN and +0.193522107461 kN respectively. Other window and port relocations change plan moments. The compiler uses the occupied overlay, not the raw fixture.

Source cells split at finite stock, bearing, floor-unit and contact boundaries. Exact clear-profile integrals retain force, centroid and absolute first deviation. Floor reactions and downstream beam end reactions preserve force and plan moments. Beam/product response comparisons add explicit absolute projection-error bounds where a finite load profile is replaced by its resultant. They do not qualify resistance or full-width load distribution. The saved choice, ordinary wall/height edits, editor API and CLI all use this same calculation.

The compact JSON witness hashes the complete reproducible ledger and records quantities, grouped receivers, equilibrium, beam and floor demands. The shared compiler still returns every cell. The A3 plan is a source inspection drawing.

## Which lower opening to resolve first

The compiled opening-action schedule divides the existing flagged terminal cuts by source wall and the actual along-wall aperture interval. It retains characteristic permanent and variable forces and both global plan first moments. Loads entering through the floor support and through directly stacked core stock are shown separately, even when they reach the same aperture. The schedule keeps shared wall junctions and incomplete or ambiguous spans in a separate unresolved group instead of guessing load sharing. The partition is checked against the original flagged cuts; its rows are numerical cuts, not a count of openings or failures. It does not detect new physical crossings where a projected load was not already flagged upstream.

In the current envelope comparison, the largest assigned opening action is the rear-east inner wall aperture at X10450–11350 mm on Y8290 mm: **28.51 kN permanent and 4.65 kN variable**. This is the former pantry-door interval carried in the structural wall geometry; it is not an operating doorway in the bound occupied water comparison, which [removes the pantry and door](../had/studies/water-replan.mjs) but leaves this structural cut. Reconcile the [pantry and service-passage revisions](../ccr/convergence-owner-review.md#the-pantry-and-service-passage-conflict) before choosing an opening receiver or crediting solid infill. This is also distinct from the separate rear-wet beam/post comparison. The largest assigned southern opening is the outer-south aperture at X9400–10400 mm: **25.29 kN permanent and 6.18 kN variable** from two separately accounted routes. The finite receiver study must retain the plan first moments; the schedule does not supply an arch or lintel, jamb/foundation path, vertical contact, head self-weight or eccentric couples.

### Optional rear-east vertical transfer comparison

The adjacent GROUND/rear-east opening at X8250–9150 mm retains the source preference for a genuine open arch. This pilot does **not** model that arch. With an explicit 200 mm trial bearing on each side, both rectangles lie wholly on the source's 215 mm-wide core; their nominal resultants lie at X8150 and 9250 mm on Y8290 mm. The four existing opening cuts carry G24.1982/Q3.0600 kN. Balancing each vertical action and its longitudinal first moment gives west/east G12.0955/12.1027 kN and Q1.5300/1.5300 kN. Shifting those actions to the wall axis leaves **G0.4593/Q0.1760 kNm unresolved transverse first moments**. They are not silently resisted or added to the original terminal ledger. The former pantry aperture is unchanged.

The versioned `rearEastOpeningVerticalTrial` choice is optional, has no default bearings, and runs through the same bound steel stage in the saved document, editor API and CLI. Its plan screen uses the named occupied opening and rejects either trial bearing if it reaches a neighboring hole or extends past solid wall. There is no selected head or ring geometry, head self-weight, horizontal thrust, pressure distribution, joint or masonry resistance, foundation transfer, complete signed load envelope, or design acceptance. This numerical split is a transfer budget for the next actual arch/jamb study, not installed reactions.

Open boundaries:

- Locate actual wall bases and heads. Plank ends and portal tops differ; this height budget is not a common physical bearing datum.
- Qualify full-core load distribution, bedding, camber, receiver contacts, product prestress/shear, restraint and resistance.
- Carry loads through lower openings, arches/jambs and foundations.
- Add omitted finishes, hardware, roof and other full-house inventory.

Earlier source-budget member/stability comparisons are withheld when this additional core stock is enabled. No whole-house, physical-contact or construction acceptance follows from a balanced ledger.
