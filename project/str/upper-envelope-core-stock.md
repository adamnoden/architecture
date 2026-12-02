# Upper enclosure core stock

This is an opt-in stock and load-path comparison, not an adopted vertical wall design. The existing seventeen gross internal upper walls remain intact. Eight disjoint outer/courtyard core bands are added separately, using the current bound occupied geometry and the authored 3100 mm height budget. `upperEnvelopeCore: null` preserves the earlier ledger.

The current occupied overlay gives 591.976 kN gross core stock, 441.414700487499 kN after clear profiles, and **427.331400487499 kN** after allocating 14.0833 kN of internal-core intersections to the already counted internal walls. Both plan first moments are retained: [2553.935748075051, 2618.810739238646] kNm. Corners are assigned to disjoint complete bands; subtracting the corner squares again would undercount the rings.

The raw water-replan fixture is an independent control, with 426.829878380038 kN net. The current occupied overlay raises the west rear-window cill by 100 mm and puts two rear-bath ports inside that existing window cassette: +0.308 kN and +0.193522107461 kN respectively. Other window and port relocations change plan moments. The compiler uses the occupied overlay, not the raw fixture.

Source cells split at finite stock, bearing, floor-unit and contact boundaries. Exact clear-profile integrals retain force, centroid and absolute first deviation. Floor reactions and downstream beam end reactions preserve force and plan moments. Beam/product response comparisons add explicit absolute projection-error bounds where a finite load profile is replaced by its resultant. They do not qualify resistance or full-width load distribution. The saved choice, ordinary wall/height edits, editor API and CLI all use this same calculation.

The compact JSON witness hashes the complete reproducible ledger and records quantities, grouped receivers, equilibrium, beam and floor demands. The shared compiler still returns every cell. The A3 plan is a source inspection drawing.

Open boundaries:

- Locate actual wall bases and heads. Plank ends and portal tops differ; this height budget is not a common physical bearing datum.
- Qualify full-core load distribution, bedding, camber, receiver contacts, product prestress/shear, restraint and resistance.
- Carry loads through lower openings, arches/jambs and foundations.
- Add omitted finishes, hardware, roof and other full-house inventory.

Earlier source-budget member/stability comparisons are withheld when this additional core stock is enabled. No whole-house, physical-contact or construction acceptance follows from a balanced ledger.
