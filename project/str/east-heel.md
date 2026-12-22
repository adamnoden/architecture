# East wing • retained roof heel

[Dimensioned section](studies/east-heel.svg) · [Signed results in mm](studies/east-heel.json) · [STR parent](floor-portal-reconciliation.md)

**Keep the roof. Resolve one finite court seat before allocating any load.** At Z6780 a hypothetical 110 mm normal upper package leaves just 1.034 mm vertical for everything else above the seat. The proposed Y6000–6250 strip also crosses arch projections. Neither observation establishes a usable bearing.

## Which planes control

The current stair reader supplies the retained roof and ceiling with no storage deck. The layout family independently supplies the weather trace, section layers and wall head at the raw underside. At Y6125 the nearest shell edge is east throughout this cut. The 25° slopes rise from Z6800 at X7750 and X12000 to X9875 / Z7790.904. The 200 overhang continues beyond those datums. The drawing stops at the faces.

From each face, 102.5 weather plus 160 cavity precede 140 of core. The section's 15 finish and the occupied study's 27 finish give different overall thicknesses but the same 402.5 to the far core face. The floor receiver catalogue confirms X8082.5 and X11667.5, 3585 apart. Its Y6000 and Y5786.5 stations are distinct from the proposed cut. These axes imply no ground-grid alignment or continuous joint.

Weather Z6955.047 at either axis falls to Z6922.406 at the low core edge. The modeled skin drops **300 vertically**, equivalent to 271.892 normal. It supplies no material thickness specification. Across either core the raw head spans Z6622.406–6687.689. The 125 member and 15 lining occupy Z6550–6690 over the room. A common horizontal plane above this band and below the entire raw profile misses by 67.594. This compares elevations across different footprints. It does not establish a solid clash or authorize a through tie.

## A local replacement within the reserve

Assume a horizontal seat Z with mineral rise m below it wholly inside the reserved band, and heel plus all upper layers h above it. Both are vertical and nonnegative. A real junction would have to return to the sloped head. With independent ±10 vertical seat and ±10 common roof shifts and fixed ceiling, use the larger of high raw +20 and ceiling top +10, and low weather −20.

- Z ≥ 6707.689 + m and Z ≤ 6902.406 − h, so m + h ≤ 194.717.
- The 110 from ceiling top to eaves is a datum difference. A trial 110 layer above the seat is a separate assumption. If vertical it limits Z to 6792.406 rounded. If measured normal between parallel slopes, divide by cos 25° for 121.372 vertical and a Z limit of 6781.034. Any additional heel consumes the remainder.

| Seat Z | Max m | Max h | Left after 110 vertical | Left after 110 normal |
|---:|---:|---:|---:|---:|
| 6780 | 72.311 | 122.406 | +12.406 | +1.034 |
| 6800 | 92.311 | 102.406 | −7.594 | −18.966 |
| 6850 | 142.311 | 52.406 | −57.594 | −68.966 |

Use unrounded limits for decisions. Even Z6792.406 fails the vertical trial. Only the occupied plan and arch data enter the projection checks. Its raised roof recipe and ceiling are excluded.

## Test the strip before assuming a pier

The [floor receiver catalogue](studies/north-portal-receiving-proof.json) gives outer ground jamb Y6273, leaving 23 to Y6250. The occupied register gives a 215 radial trial ring. For half opening b and rise f, radius R = (b² + f²)/(2f). With radial end cuts the extra projection is 215b/R. Outer ground clearance becomes −144.415 and court FIRST clearance −89.706. This is an along-wall projection through the storeys. An arch below a seat could transfer load through its spandrel only with a demonstrated route.

Centring 250 on Y6000 clears the court FIRST radial projection by 35.294 but misses outer ground by 19.415. The common radial gap Y5839.706–6105.585 leaves only 7.940 per side when centred on Y5972.645. Applying the [floor study's](studies/current-house-floor-closure.py) full ring-width FIRST exclusion conservatively to both storeys leaves Y5865–6058, **57 short**. No lateral tolerance is included.

Next draw one finite 140-wide court head in plan and section with the actual skewback, spandrel, mineral contact, anchored heel and waterproofing/insulation returns. Measure the full upper package and end clearances, then prove transfer to the offset receivers. No seat, load, member, assembly, capacity or design change is adopted.

Run from the repository root with `node --import tsx project/str/studies/east-heel-proof.ts --check` and `node --test project/str/studies/east-heel.test.mjs`. Use `--write` only to regenerate both review artifacts.
