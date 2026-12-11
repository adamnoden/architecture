# West stair and south loft bay

For permanent access to the storage loft, recommend the 50° roof raised 900 mm at the eaves, with the stacked west return and south storage bay. This is the pre-site candidate on nominal Rev 02. It uses the separate NORTH-200 ground-to-first trial, including its outward-open south court doors. The retained source has no authored first-floor-to-loft route. Keep the occupied layout, roof, loft use and owner decision open.

Inspect the matched plans and sections at A1, 1:50 in the [printable plate](loft-route.pdf) or [vector drawing](loft-route.svg). The plate shows the lower route, the first-floor handoff, the loft deck and a separate deposited-carton inset.

## Route

The first-floor route moves south from the lower stair, crosses the bridge at Y3272.5 and returns north over the west flight. The first-floor landing has 1320 mm to the face of Bedroom 2. The upper return rises from +3450 to +6712 mm in 20 equal risers of 163.1 mm. Each 1100 mm flight has nine 300 mm goings. A 1435 mm midlanding spans the flights and their 200 mm well. The two 2400 × 4135 mm cuts have the same origin at X417.5, Y4032.5. A provisional 250 mm underside band leaves 3012 mm of represented pitch-to-soffit clearance over the lower stair.

The upper arrival faces south. Its 1100 mm clear landing leads over a tongue to a 3200 × 1300 mm storage bay. Seven explicitly authored guard reserves lie outside the clear deck perimeter and leave the stair throat open. This comparison uses a 90 mm rail projection on the flights and 1100 mm guard height at the loft edges. It holds the first-floor room paths, avoids the court and entrance void, and requires the launch, cuts, route bodies and arrival to clear their represented boundaries. The 1150 mm alternate widens both flights by 50 mm, narrows the well to 100 mm, shifts the upper gallery axis 25 mm and widens the deck tongue 50 mm. Its walking and carton screens still pass. The lower stair result remains byte-for-byte equivalent at its headroom and opening fields.

## Roof comparisons

At the retained eaves and pitch, the ridge gives 778.9 mm above the storage datum. A 2000 mm height at that point would require a deck at or below +5490.9 mm, inside the retained first floor. For the raised and steeper trials, preserve the same 271.9 mm slope-normal band derived from the retained 300 mm vertical roof band. The eaves area covers the 48 m external perimeter and 14 m courtyard perimeter. [Roof assembly and support](../../../rof/rof-04-assembly-and-support.md)

| Roof | Eaves | Ridge | Minimum walking height | Upright carton overhead reserve | Added wall |
| --- | ---: | ---: | ---: | ---: | ---: |
| Retain 25° | 6800 mm | 7790.9 mm | 456.0 mm | −1796.1 mm | 0 m² |
| Raise at 25° | 8750 mm | 9740.9 mm | 2406.0 mm | +153.9 mm | 120.9 m² |
| **50° trial** | **7700 mm** | **10232.5 mm** | **2272.2 mm** | **+172.5 mm** | **55.8 m²** |
| Steeper 58° | 7100 mm | 10500.7 mm | 2167.4 mm | +153.5 mm | 18.6 m² |

Reject the retained roof for permanent loft access. The 25° lift keeps the lowest revised ridge at the cost of almost another storey of wall. The 58° case keeps a lower cornice and has the highest ridge and deepest vertical roof band. The recommended 50° case saves 65.1 m² of raised wall against the 25° lift and stays 268.2 mm below the steeper ridge. Its ridge still rises 2441.6 mm above the retained roof. The comparison leaves final facade, roof and storage adoption with the owner and preserves the construction and physical evidence holds below.

## A bare carton to the bay

The example is package 1 of the IKEA MALM Standard King ottoman bed, article 104.048.21, at 2050 × 770 × 100 mm and 27.70 kg. In the model its 2050 mm dimension stands vertical, its 770 mm dimension runs across the flights, and its base travels 300 mm above the affine pitch at the centre of the carton. Its conservative reserve over the discrete treads is 272.8 mm. Two continuous 90° yaws fit inside the midlanding's declared rail envelope with a bounding radius of 388.2 mm. Roof, ceiling and finite body checks cover the swept path including the intermediate turns. [IKEA package measurements](https://www.ikea.com/gb/en/p/malm-ottoman-bed-black-brown-10404821/)

The laid-down footprint is 2050 × 770 mm at X2515–4565, Y1765–2535. The destination yaw, translation, roll and lowering leave at least 255.0 mm of represented roof reserve. A separately modelled 600 mm walking envelope returns beside the carton with 105 mm to the carton and 92.5 mm to the west inside guard face at the controlling aisle. This is a bare-box motion and independent walking trace. Grip, handlers, lifting feasibility and physical access remain open.

## Replay and failure witnesses

The versioned engineering documents derive from the ordinary nominal reader, then author the two independent stairs, their openings, the roof comparison, deck, guards and carton. The compiler splits the represented opening and pitched roof at their branch lines. It checks continuous swept rectangular or conservative rotational bounds, records the controlling body or underside, and returns the same loft plan and section in the ordinary candidate views. The plate consumes these results. The nominal projections retain their own identity and are marked withheld for the candidate.

```sh
node --import tsx --test compiler/reference-house/current-design-loft-route.test.ts
node --import tsx project/had/studies/loft-route/replay.ts --check
node --import tsx project/had/studies/loft-route/replay.ts --case south50Degree |
  node --import tsx scripts/compile-current-design.ts --bundle -
```

The A1 PDF comes from the same SVG, exported with Inkscape 1.4. For repeatable bytes, clear the creation date and save with PyMuPDF 1.26.6 using `no_new_id=True, garbage=4, deflate=True`. Print at 100% for 1:50.

The unchanged nominal, primary comparison, widened plan and clipped opening replay through the bundle CLI. A 100 mm east ceiling lip reduces represented clearance to −162 mm at the cut. A smaller lower opening collides with the new stair's underside at the first-floor package. A 100 mm deck gap breaks continuous support. A finite guard catches the carton only inside the first yaw. A 50° roof raised 700 mm passes walking at 2072.2 mm and fails the carton by 27.5 mm. An absent deck guard leaves the edge check unestablished.

A separate adversarial replay checked the 20 nosings, lower and upper slab lips, the deck seam, missing guard segments, intermediate yaw and roll obstructions, and the deposited return. A local return obstruction 93 mm into the aisle fails where 92.5 mm touches its declared envelope. These probes assess the declared digital geometry.

The first hosted validation identified engineering documents and receipts that still bind the prior compiler implementation. Refresh those documents through their owning readers and compare regenerated payloads before reuse. [Dependent receipt handoff](https://github.com/adamnoden/architecture/pull/1748#issuecomment-7637490681)

The nominal west wall `FIRST/outer-west` hosts `west-window-1` at Y4100–5100 alongside the ascent and `west-window-2` at Y6900–7900 beside the +5081 mm midlanding. Their sashes, reveals and cleaning envelopes have no represented vertical geometry in this comparison. The stair rail reserves overlap their plan frontage. Resolve independent guard support, opened sash clearance and glazing access before selecting the cut.

Coordinate both openings, trimmers, stair bearings, deck reactions and guard connections with the structural work. Resolve the roof, eaves, court daylight, raised-wall loading and water collection together. The source service reservations have incomplete vertical data. The open loft needs an explicit use and fire decision before any enclosure, escape or occupancy claim. The authored door states and provisional rail/guard reserves support digital comparisons while installed movement, physical carrying and acceptance remain open.

The construction-resolution route should test the installed stairs, actual carton and handlers once the geometry is selected. Check thresholds, grip, mass and balance, sightlines, forward or backward stepping, the transfer, set-down and return at real tolerances. [Occupied carrying obligations](../../../bcr/construction-resolution-matrix.md) · [physical evidence responsibilities](../../../phy/physical-validation-programme.md#design-and-evidence-ownership)
